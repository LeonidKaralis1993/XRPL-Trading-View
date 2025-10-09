require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');
const WebSocket = require('ws');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to XRP EVM Testnet
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

// Store for recent trades/transactions
let recentTrades = [];
const MAX_TRADES = 1000;

// Track price data for candlestick generation
let priceData = [];
let currentCandle = null;

// Helper function to extract trade data from transaction
function parseTransaction(tx, receipt, block) {
  try {
    if (!tx || !tx.hash || !block) {
      console.log('Missing data:', { hasTx: !!tx, hasHash: !!(tx && tx.hash), hasBlock: !!block });
      return null;
    }
    
    const value = parseFloat(ethers.formatEther(tx.value || 0));
    const txType = tx.to === null ? 'contract_creation' : (value > 0 ? 'transfer' : 'contract_call');
    
    return {
      hash: tx.hash,
      from: tx.from,
      to: tx.to || 'Contract Creation',
      value: value,
      timestamp: block.timestamp * 1000,
      blockNumber: block.number,
      gasPrice: ethers.formatUnits(tx.gasPrice || tx.maxFeePerGas || 0, 'gwei'),
      gasUsed: receipt ? receipt.gasUsed.toString() : 'N/A',
      type: txType,
      status: receipt ? (receipt.status === 1 ? 'success' : 'failed') : 'unknown'
    };
  } catch (error) {
    console.error('Error in parseTransaction:', error.message, { txHash: tx?.hash });
    return null;
  }
}

// Generate candlestick data from trades
function generateCandles(trades, interval = 60000) { // Default 1 minute
  if (trades.length === 0) return [];
  
  const candles = [];
  const sortedTrades = [...trades].sort((a, b) => a.timestamp - b.timestamp);
  
  let currentTime = Math.floor(sortedTrades[0].timestamp / interval) * interval;
  let open = sortedTrades[0].value;
  let high = sortedTrades[0].value;
  let low = sortedTrades[0].value;
  let close = sortedTrades[0].value;
  let volume = 0;
  
  sortedTrades.forEach(trade => {
    const tradeTime = Math.floor(trade.timestamp / interval) * interval;
    
    if (tradeTime > currentTime) {
      // Save current candle
      candles.push({
        time: currentTime / 1000, // TradingView expects seconds
        open,
        high,
        low,
        close,
        volume
      });
      
      // Start new candle
      currentTime = tradeTime;
      open = trade.value;
      high = trade.value;
      low = trade.value;
      close = trade.value;
      volume = trade.value;
    } else {
      // Update current candle
      high = Math.max(high, trade.value);
      low = Math.min(low, trade.value);
      close = trade.value;
      volume += trade.value;
    }
  });
  
  // Add the last candle
  candles.push({
    time: currentTime / 1000,
    open,
    high,
    low,
    close,
    volume
  });
  
  return candles;
}

// Fetch recent blocks and transactions
async function fetchRecentTransactions(blockCount = 5) {
  console.log(`Fetching last ${blockCount} blocks...`);
  
  try {
    const latestBlock = await provider.getBlockNumber();
    console.log(`Latest block: ${latestBlock}`);
    
    const trades = [];
    
    for (let i = 0; i < blockCount; i++) {
      const blockNumber = latestBlock - i;
      if (blockNumber < 0) break;
      
      try {
        // Get block with transaction hashes only (faster)
        const block = await provider.getBlock(blockNumber, false);
        
        if (block && block.transactions && block.transactions.length > 0) {
          console.log(`  Block ${blockNumber}: ${block.transactions.length} txs`);
          
          // Fetch only first few transactions to avoid timeout
          const txHashesToFetch = block.transactions.slice(0, 20);
          
          for (const txHash of txHashesToFetch) {
            try {
              // Transactions come as strings (hashes), so we fetch the full tx
              const tx = await provider.getTransaction(txHash);
              if (tx) {
                const trade = parseTransaction(tx, null, block);
                if (trade) {
                  trades.push(trade);
                }
              }
            } catch (txError) {
              // Skip failed transactions
            }
          }
        }
      } catch (blockError) {
        console.error(`  Error with block ${blockNumber}:`, blockError.message);
      }
    }
    
    recentTrades = trades.slice(0, MAX_TRADES);
    console.log(`\n✅ Fetched ${recentTrades.length} transactions from ${blockCount} blocks`);
    if (recentTrades.length > 0) {
      console.log(`  - Transfers (value > 0): ${recentTrades.filter(t => t.value > 0).length}`);
      console.log(`  - Contract calls: ${recentTrades.filter(t => t.type === 'contract_call').length}`);
    }
    
    return recentTrades;
  } catch (error) {
    console.error('Error:', error.message);
    return [];
  }
}

// Monitor new blocks
async function monitorBlocks() {
  console.log('Starting block monitor...');
  
  provider.on('block', async (blockNumber) => {
    console.log(`New block: ${blockNumber}`);
    
    try {
      const block = await provider.getBlock(blockNumber, true);
      
      if (block && block.transactions && block.transactions.length > 0) {
        console.log(`  Block has ${block.transactions.length} transactions`);
        
        // Transactions come as hashes, fetch the full transaction objects
        for (const txHash of block.transactions) {
          try {
            const tx = await provider.getTransaction(txHash);
            if (tx) {
              const trade = parseTransaction(tx, null, block);
              
              if (trade) {
                recentTrades.unshift(trade);
                if (recentTrades.length > MAX_TRADES) {
                  recentTrades = recentTrades.slice(0, MAX_TRADES);
                }
                
                // Broadcast to WebSocket clients
                wss.clients.forEach(client => {
                  if (client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify({
                      type: 'newTrade',
                      data: trade
                    }));
                  }
                });
                
                // Log significant transactions
                if (trade.value > 0) {
                  console.log(`  💰 Transfer: ${trade.value.toFixed(4)} XRP`);
                }
              }
            }
          } catch (txError) {
            // Skip failed transactions
          }
        }
      }
    } catch (error) {
      console.error('Error monitoring block:', error.message);
    }
  });
}

// API Routes

// Get network info
app.get('/api/network', async (req, res) => {
  try {
    const network = await provider.getNetwork();
    const blockNumber = await provider.getBlockNumber();
    const gasPrice = await provider.getFeeData();
    
    res.json({
      chainId: network.chainId.toString(),
      name: network.name,
      blockNumber,
      gasPrice: ethers.formatUnits(gasPrice.gasPrice, 'gwei')
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recent trades
app.get('/api/trades', (req, res) => {
  const limit = parseInt(req.query.limit) || 100;
  res.json(recentTrades.slice(0, limit));
});

// Get candlestick data
app.get('/api/candles', (req, res) => {
  const interval = parseInt(req.query.interval) || 60000; // Default 1 minute
  const candles = generateCandles(recentTrades, interval);
  res.json(candles);
});

// Get latest block
app.get('/api/block/latest', async (req, res) => {
  try {
    const blockNumber = await provider.getBlockNumber();
    const block = await provider.getBlock(blockNumber);
    res.json(block);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get specific block
app.get('/api/block/:number', async (req, res) => {
  try {
    const block = await provider.getBlock(parseInt(req.params.number), true);
    res.json(block);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get transaction by hash
app.get('/api/transaction/:hash', async (req, res) => {
  try {
    const tx = await provider.getTransaction(req.params.hash);
    const receipt = await provider.getTransactionReceipt(req.params.hash);
    res.json({ transaction: tx, receipt });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', trades: recentTrades.length });
});

// Debug endpoint - manually fetch a block
app.get('/api/debug/block/:number', async (req, res) => {
  try {
    const blockNumber = parseInt(req.params.number) || await provider.getBlockNumber();
    const block = await provider.getBlock(blockNumber, true);
    
    if (!block) {
      return res.json({ error: 'Block not found' });
    }
    
    const trades = [];
    const firstTx = block.transactions && block.transactions[0];
    
    if (block.transactions) {
      for (const tx of block.transactions.slice(0, 5)) {
        if (typeof tx === 'object' && tx.hash) {
          const trade = parseTransaction(tx, null, block);
          if (trade) trades.push(trade);
        }
      }
    }
    
    res.json({
      blockNumber: block.number,
      timestamp: block.timestamp,
      totalTransactions: block.transactions ? block.transactions.length : 0,
      parsedTrades: trades.length,
      sampleTrades: trades,
      rawFirstTx: firstTx ? {
        type: typeof firstTx,
        isString: typeof firstTx === 'string',
        isObject: typeof firstTx === 'object',
        hasHash: !!(firstTx && firstTx.hash),
        value: firstTx
      } : null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// WebSocket Server
const server = app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Connecting to XRP EVM Testnet: ${process.env.RPC_URL}\n`);
  
  // Fetch initial data (don't await to avoid blocking)
  fetchRecentTransactions(5).then(() => {
    console.log('✅ Initial data loaded\n');
  }).catch(err => {
    console.error('❌ Error loading initial data:', err.message);
  });
  
  // Start monitoring blocks
  monitorBlocks();
});

const wss = new WebSocket.Server({ server });

wss.on('connection', (ws) => {
  console.log('New WebSocket client connected');
  
  // Send initial data
  ws.send(JSON.stringify({
    type: 'initialData',
    data: recentTrades.slice(0, 100)
  }));
  
  ws.on('message', (message) => {
    console.log('Received:', message);
  });
  
  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

console.log('WebSocket server started');

