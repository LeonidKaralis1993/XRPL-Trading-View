require('dotenv').config();
const express = require('express');
const cors = require('cors');
const xrpl = require('xrpl');
const WebSocket = require('ws');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to XRPL Testnet
const XRPL_SERVER = process.env.XRPL_SERVER || 'wss://s.altnet.rippletest.net:51233';
let client = null;

// Store for recent transactions
let recentTransactions = [];
const MAX_TRANSACTIONS = 1000;

// Helper function to parse XRPL transaction
function parseXRPLTransaction(tx) {
  try {
    // Handle both formats: direct and wrapped in tx_json
    const txData = tx.tx_json || tx;
    const meta = tx.meta || {};
    
    if (!txData || !txData.Account) {
      return null;
    }
    
    // XRPL transaction format
    const txType = txData.TransactionType || 'Unknown';
    
    let value = 0;
    let to = null;
    let from = txData.Account;
    
    // Parse based on transaction type
    if (txType === 'Payment') {
      // In XRPL, Amount or DeliverMax contains the payment amount
      const amount = txData.Amount || txData.DeliverMax;
      if (amount) {
        if (typeof amount === 'string') {
          value = parseFloat(xrpl.dropsToXrp(amount));
        } else if (amount.value) {
          value = parseFloat(amount.value);
        }
      }
      to = txData.Destination;
    } else if (txType === 'OfferCreate') {
      // For offers, show the amount being offered
      const takerPays = txData.TakerPays;
      if (takerPays && typeof takerPays === 'string') {
        value = parseFloat(xrpl.dropsToXrp(takerPays));
      }
    }
    
    // Get timestamp
    let timestamp = Date.now();
    if (tx.date) {
      timestamp = (tx.date + 946684800) * 1000; // XRPL epoch to Unix
    } else if (tx.close_time_iso) {
      timestamp = new Date(tx.close_time_iso).getTime();
    }
    
    return {
      hash: tx.hash || txData.hash || 'pending',
      from: from,
      to: to || (txData.Destination || 'N/A'),
      value: value,
      timestamp: timestamp,
      ledgerIndex: tx.ledger_index || txData.ledger_index || tx.inLedger,
      fee: txData.Fee ? parseFloat(xrpl.dropsToXrp(txData.Fee)) : 0,
      type: txType.toLowerCase(),
      status: meta.TransactionResult === 'tesSUCCESS' ? 'success' : (meta.TransactionResult ? 'failed' : 'unknown'),
      sequence: txData.Sequence
    };
  } catch (error) {
    console.error('Error parsing XRPL transaction:', error.message);
    return null;
  }
}

// Fetch recent ledgers and transactions
async function fetchRecentTransactions(ledgerCount = 10, silent = false) {
  if (!silent) {
    console.log(`Fetching last ${ledgerCount} ledgers from XRPL...\n`);
  }
  
  try {
    if (!client || !client.isConnected()) {
      await connectToXRPL();
    }
    
    // Get current ledger index with timeout
    const ledgerInfo = await requestWithTimeout(client, {
      command: 'ledger',
      ledger_index: 'validated'
    }, 5000);
    
    const currentLedger = ledgerInfo.result.ledger_index;
    if (!silent) {
      console.log(`Current ledger: ${currentLedger}`);
    }
    
    const transactions = [];
    let totalTxCount = 0;
    let newTxCount = 0;
    
    // Get existing transaction hashes for duplicate check
    const existingHashes = new Set(recentTransactions.map(t => t.hash));
    
    for (let i = 0; i < ledgerCount; i++) {
      const ledgerIndex = currentLedger - i;
      
      try {
        // Get ledger with expanded transactions
        const ledger = await requestWithTimeout(client, {
          command: 'ledger',
          ledger_index: ledgerIndex,
          transactions: true,
          expand: true
        }, 5000);
        
        if (ledger.result && ledger.result.ledger && ledger.result.ledger.transactions) {
          const txs = ledger.result.ledger.transactions;
          totalTxCount += txs.length;
          
          if (!silent) {
            console.log(`  Ledger ${ledgerIndex}: ${txs.length} transactions`);
          }
          
          // Process each transaction
          for (const tx of txs) {
            try {
              // Add metadata from the ledger
              const enrichedTx = {
                ...tx,
                ledger_index: ledgerIndex,
                date: ledger.result.ledger.close_time,
                validated: true
              };
              
              const parsed = parseXRPLTransaction(enrichedTx);
              if (parsed) {
                transactions.push(parsed);
                
                // Check if this is a new transaction
                if (!existingHashes.has(parsed.hash)) {
                  newTxCount++;
                  existingHashes.add(parsed.hash);
                }
                
                // Log interesting transactions
                if (!silent) {
                  if (parsed.type === 'payment' && parsed.value > 0) {
                    console.log(`    💰 Payment: ${parsed.value.toFixed(4)} XRP from ${parsed.from.slice(0, 10)}...`);
                  } else if (parsed.type === 'offercreate') {
                    console.log(`    📊 Offer: ${parsed.value.toFixed(4)} XRP`);
                  }
                }
              }
            } catch (txError) {
              if (!silent) {
                console.error(`    Error parsing tx:`, txError.message);
              }
            }
          }
        }
      } catch (ledgerError) {
        if (!silent) {
          console.error(`  Error fetching ledger ${ledgerIndex}:`, ledgerError.message);
        }
      }
    }
    
    // Merge new transactions with existing ones, avoiding duplicates
    const mergedTransactions = [...transactions];
    recentTransactions.forEach(existingTx => {
      if (!transactions.some(t => t.hash === existingTx.hash)) {
        mergedTransactions.push(existingTx);
      }
    });
    
    // Keep only the most recent MAX_TRANSACTIONS
    recentTransactions = mergedTransactions
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, MAX_TRANSACTIONS);
    
    if (!silent) {
      console.log(`\n✅ Fetched ${transactions.length} transactions from ${ledgerCount} ledgers (${totalTxCount} total, ${newTxCount} new)`);
      
      // Log transaction type breakdown
      const typeCount = {};
      recentTransactions.forEach(t => {
        typeCount[t.type] = (typeCount[t.type] || 0) + 1;
      });
      
      console.log('Transaction types:');
      Object.entries(typeCount).forEach(([type, count]) => {
        console.log(`  - ${type}: ${count}`);
      });
      console.log('');
    } else {
      console.log(`🔄 Refreshed: ${newTxCount} new transactions, ${recentTransactions.length} total`);
    }
    
    // Broadcast updated transaction list to WebSocket clients if there are new ones
    if (newTxCount > 0) {
      wss.clients.forEach(wsClient => {
        if (wsClient.readyState === WebSocket.OPEN) {
          wsClient.send(JSON.stringify({
            type: 'initialData',
            data: recentTransactions.slice(0, 100)
          }));
        }
      });
    }
    
    return recentTransactions;
  } catch (error) {
    console.error('Error fetching recent transactions:', error.message);
    return [];
  }
}

// Connect to XRPL
async function connectToXRPL() {
  try {
    // Close existing connection if any
    if (client && client.isConnected()) {
      console.log('Closing existing connection...');
      await client.disconnect();
    }
    
    console.log(`Connecting to XRPL: ${XRPL_SERVER}`);
    client = new xrpl.Client(XRPL_SERVER);
    
    // Add connection event handlers
    client.on('connected', () => {
      console.log('✅ XRPL client connected');
    });
    
    client.on('disconnected', (code) => {
      console.log(`⚠️ XRPL client disconnected (code: ${code})`);
    });
    
    client.on('error', (errorCode, errorMessage) => {
      console.error(`❌ XRPL client error: ${errorCode} - ${errorMessage}`);
    });
    
    await client.connect();
    console.log('✅ Connected to XRPL\n');
    return client;
  } catch (error) {
    console.error('❌ Error connecting to XRPL:', error.message);
    throw error;
  }
}

// Monitor new ledgers
async function monitorLedgers() {
  console.log('Starting ledger monitor...\n');
  
  if (!client || !client.isConnected()) {
    await connectToXRPL();
  }
  
  // Subscribe to ledger stream
  await client.request({
    command: 'subscribe',
    streams: ['ledger', 'transactions']
  });
  
  // Listen for new validated transactions
  client.on('transaction', (data) => {
    try {
      // The transaction event provides full transaction data
      if (!data || data.validated !== true) {
        // Only process validated transactions
        return;
      }
      
      const tx = data.transaction;
      if (!tx || !tx.TransactionType) {
        return;
      }
      
      console.log(`✨ New transaction: ${tx.TransactionType} (${data.transaction.hash || 'pending'})`);
      
      // Enrich the transaction with event metadata
      const enrichedTx = {
        ...data, // includes meta, validated, etc
        ledger_index: data.ledger_index,
        close_time_iso: data.close_time_iso,
        hash: data.transaction.hash
      };
      
      const parsed = parseXRPLTransaction(enrichedTx);
      if (parsed) {
        // Check if already exists (avoid duplicates)
        const exists = recentTransactions.some(t => t.hash === parsed.hash);
        if (!exists) {
          recentTransactions.unshift(parsed);
          if (recentTransactions.length > MAX_TRANSACTIONS) {
            recentTransactions = recentTransactions.slice(0, MAX_TRANSACTIONS);
          }
          
          // Broadcast to all connected WebSocket clients
          console.log(`📡 Broadcasting to ${wss.clients.size} clients`);
          wss.clients.forEach(wsClient => {
            if (wsClient.readyState === WebSocket.OPEN) {
              wsClient.send(JSON.stringify({
                type: 'newTransaction',
                data: parsed
              }));
            }
          });
          
          if (parsed.type === 'payment' && parsed.value > 0) {
            console.log(`  💰 Payment: ${parsed.value.toFixed(4)} XRP from ${parsed.from.slice(0, 10)}...`);
          }
        }
      }
    } catch (error) {
      console.error('Error processing transaction event:', error.message);
    }
  });
  
  client.on('ledgerClosed', (ledger) => {
    console.log(`New ledger: ${ledger.ledger_index}`);
  });
}

// API Routes

// Cache for network info
let cachedNetworkInfo = null;
let lastNetworkInfoUpdate = 0;
const NETWORK_INFO_CACHE_MS = 3000; // Cache for 3 seconds

// Helper function to make XRPL request with timeout
async function requestWithTimeout(client, request, timeoutMs = 5000) {
  return Promise.race([
    client.request(request),
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
    )
  ]);
}

// Get network info
app.get('/api/network', async (req, res) => {
  try {
    // Return cached data if fresh enough
    const now = Date.now();
    if (cachedNetworkInfo && (now - lastNetworkInfoUpdate) < NETWORK_INFO_CACHE_MS) {
      return res.json(cachedNetworkInfo);
    }
    
    // Check connection
    if (!client || !client.isConnected()) {
      console.log('⚠️ XRPL client not connected, attempting to reconnect...');
      await connectToXRPL();
    }
    
    // Make requests with timeout
    const [serverInfo, ledgerInfo] = await Promise.all([
      requestWithTimeout(client, { command: 'server_info' }, 5000),
      requestWithTimeout(client, { command: 'ledger', ledger_index: 'validated' }, 5000)
    ]);
    
    const networkInfo = {
      chainId: 'XRPL Testnet',
      network: 'XRPL Testnet',
      ledgerIndex: ledgerInfo.result.ledger_index,
      ledgerHash: ledgerInfo.result.ledger_hash,
      closedAt: ledgerInfo.result.ledger.close_time_human,
      baseFee: serverInfo.result.info.validated_ledger?.base_fee_xrp || '0.00001',
      totalTxCount: recentTransactions.length,
      timestamp: now
    };
    
    // Update cache
    cachedNetworkInfo = networkInfo;
    lastNetworkInfoUpdate = now;
    
    res.json(networkInfo);
  } catch (error) {
    console.error('❌ Error fetching network info:', error.message);
    
    // Return cached data if available, even if stale
    if (cachedNetworkInfo) {
      console.log('⚠️ Returning cached network info due to error');
      return res.json({
        ...cachedNetworkInfo,
        stale: true,
        error: 'Using cached data'
      });
    }
    
    // Return minimal fallback data
    res.json({
      chainId: 'XRPL Testnet',
      network: 'XRPL Testnet',
      ledgerIndex: 0,
      ledgerHash: 'N/A',
      closedAt: 'N/A',
      baseFee: '0.00001',
      totalTxCount: recentTransactions.length,
      error: error.message
    });
  }
});

// Get recent transactions
app.get('/api/transactions', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  res.json(recentTransactions.slice(0, limit));
});

// Get recent trades (alias for transactions)
app.get('/api/trades', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  res.json(recentTransactions.slice(0, limit));
});

// Get ledger info
app.get('/api/ledger/:index', async (req, res) => {
  try {
    if (!client || !client.isConnected()) {
      await connectToXRPL();
    }
    
    const ledgerIndex = req.params.index === 'latest' ? 'validated' : parseInt(req.params.index);
    
    const ledger = await client.request({
      command: 'ledger',
      ledger_index: ledgerIndex,
      transactions: true,
      expand: false
    });
    
    res.json(ledger.result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get transaction by hash
app.get('/api/transaction/:hash', async (req, res) => {
  try {
    if (!client || !client.isConnected()) {
      await connectToXRPL();
    }
    
    const tx = await client.request({
      command: 'tx',
      transaction: req.params.hash
    });
    
    res.json(tx.result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    transactions: recentTransactions.length,
    connected: client && client.isConnected()
  });
});

// Debug endpoint - get raw ledger data
app.get('/api/debug/ledger', async (req, res) => {
  try {
    if (!client || !client.isConnected()) {
      await connectToXRPL();
    }
    
    const ledgerInfo = await client.request({
      command: 'ledger',
      ledger_index: 'validated',
      transactions: true,
      expand: true
    });
    
    const txs = ledgerInfo.result.ledger.transactions || [];
    const firstTx = txs[0];
    
    res.json({
      ledgerIndex: ledgerInfo.result.ledger_index,
      transactionCount: txs.length,
      firstTransaction: firstTx,
      firstTransactionParsed: firstTx ? parseXRPLTransaction({
        ...firstTx,
        ledger_index: ledgerInfo.result.ledger_index,
        date: ledgerInfo.result.ledger.close_time,
        validated: true
      }) : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

// WebSocket Server
const server = app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Connecting to XRPL Testnet\n`);
  
  try {
    // Connect to XRPL
    await connectToXRPL();
    
    // Fetch initial data (verbose logging)
    await fetchRecentTransactions(10, false);
    
    // Start monitoring
    await monitorLedgers();
    
    // Periodically refresh transactions and check connection health
    setInterval(async () => {
      try {
        if (!client || !client.isConnected()) {
          console.log('⚠️ Connection lost, attempting to reconnect...');
          await connectToXRPL();
          await monitorLedgers();
          console.log('✅ Reconnected successfully');
        } else {
          // Fetch latest transactions to keep data fresh
          console.log('🔄 Refreshing transaction data...');
          await fetchRecentTransactions(5, true); // Fetch last 5 ledgers (silent mode)
        }
      } catch (error) {
        console.error('❌ Refresh failed:', error.message);
      }
    }, 15000); // Refresh every 15 seconds
    
  } catch (error) {
    console.error('Error during initialization:', error.message);
  }
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('New WebSocket client connected');
  
  // Send initial data
  ws.send(JSON.stringify({
    type: 'initialData',
    data: recentTransactions.slice(0, 100)
  }));
  
  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

console.log('WebSocket server started');

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down...');
  if (client && client.isConnected()) {
    await client.disconnect();
  }
  process.exit(0);
});

