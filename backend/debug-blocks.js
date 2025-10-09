require('dotenv').config();
const { ethers } = require('ethers');

const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

async function debugBlocks() {
  try {
    console.log('Fetching latest block...\n');
    const latestBlock = await provider.getBlockNumber();
    console.log(`Latest block: ${latestBlock}\n`);
    
    // Fetch a recent block with transactions
    const block = await provider.getBlock(latestBlock, true);
    
    console.log(`Block ${block.number}:`);
    console.log(`  Timestamp: ${block.timestamp}`);
    console.log(`  Transactions: ${block.transactions.length}`);
    console.log(`  Hash: ${block.hash}\n`);
    
    if (block.transactions.length > 0) {
      console.log('First 3 transactions:');
      for (let i = 0; i < Math.min(3, block.transactions.length); i++) {
        const tx = block.transactions[i];
        console.log(`\n  Transaction ${i + 1}:`);
        console.log(`    Hash: ${tx.hash}`);
        console.log(`    From: ${tx.from}`);
        console.log(`    To: ${tx.to}`);
        console.log(`    Value: ${ethers.formatEther(tx.value || 0)} XRP`);
        console.log(`    Type: ${typeof tx}`);
        console.log(`    Has blockNumber: ${tx.blockNumber ? 'yes' : 'no'}`);
        
        // Try to get receipt
        try {
          const receipt = await provider.getTransactionReceipt(tx.hash);
          console.log(`    Receipt status: ${receipt.status === 1 ? 'success' : 'failed'}`);
          console.log(`    Gas used: ${receipt.gasUsed.toString()}`);
        } catch (e) {
          console.log(`    Receipt error: ${e.message}`);
        }
        
        // Try to parse it
        try {
          const value = parseFloat(ethers.formatEther(tx.value || 0));
          const txType = tx.to === null ? 'contract_creation' : (value > 0 ? 'transfer' : 'contract_call');
          console.log(`    Parsed type: ${txType}`);
          console.log(`    Parsed value: ${value}`);
        } catch (e) {
          console.log(`    Parse error: ${e.message}`);
        }
      }
    } else {
      console.log('No transactions in this block, trying previous blocks...\n');
      
      for (let i = 1; i <= 10; i++) {
        const prevBlock = await provider.getBlock(latestBlock - i, true);
        if (prevBlock.transactions.length > 0) {
          console.log(`Block ${prevBlock.number} has ${prevBlock.transactions.length} transactions`);
          const tx = prevBlock.transactions[0];
          console.log(`  First tx: ${tx.hash}`);
          console.log(`  Value: ${ethers.formatEther(tx.value || 0)} XRP`);
          break;
        }
      }
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

debugBlocks();

