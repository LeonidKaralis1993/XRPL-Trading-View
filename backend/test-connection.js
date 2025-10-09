require('dotenv').config();
const { ethers } = require('ethers');

console.log('🔍 Testing XRP Testnet Connection...\n');

const RPC_URL = process.env.RPC_URL || 'https://ethereum-sepolia.publicnode.com';
console.log('⚠️  Note: Using default Sepolia testnet. Update RPC_URL in .env for XRP testnet.\n');

async function testConnection() {
  try {
    console.log(`📡 Connecting to: ${RPC_URL}`);
    const provider = new ethers.JsonRpcProvider(RPC_URL);

    // Test 1: Get network info
    console.log('\n📊 Test 1: Network Information');
    const network = await provider.getNetwork();
    console.log(`  ✅ Chain ID: ${network.chainId.toString()}`);
    console.log(`  ✅ Network Name: ${network.name}`);

    // Test 2: Get latest block
    console.log('\n📦 Test 2: Latest Block');
    const blockNumber = await provider.getBlockNumber();
    console.log(`  ✅ Current Block: ${blockNumber}`);

    // Test 3: Get block details
    console.log('\n🔍 Test 3: Block Details');
    const block = await provider.getBlock(blockNumber);
    console.log(`  ✅ Block Hash: ${block.hash}`);
    console.log(`  ✅ Timestamp: ${new Date(block.timestamp * 1000).toISOString()}`);
    console.log(`  ✅ Transactions: ${block.transactions.length}`);

    // Test 4: Get gas price
    console.log('\n⛽ Test 4: Gas Price');
    const feeData = await provider.getFeeData();
    console.log(`  ✅ Gas Price: ${ethers.formatUnits(feeData.gasPrice, 'gwei')} Gwei`);

    // Test 5: Get recent blocks with transactions
    console.log('\n🔎 Test 5: Scanning Recent Blocks for Transactions');
    let txCount = 0;
    let blocksScanned = 0;
    
    for (let i = 0; i < 10; i++) {
      const bn = blockNumber - i;
      const b = await provider.getBlock(bn, true);
      blocksScanned++;
      
      if (b && b.transactions) {
        const valueTxs = b.transactions.filter(tx => 
          typeof tx === 'object' && tx.value && ethers.getBigInt(tx.value) > 0
        );
        txCount += valueTxs.length;
        
        if (valueTxs.length > 0) {
          console.log(`  📍 Block ${bn}: ${valueTxs.length} transactions with value`);
          valueTxs.slice(0, 2).forEach(tx => {
            console.log(`     💰 ${ethers.formatEther(tx.value)} XRP from ${tx.from.slice(0, 8)}...`);
          });
        }
      }
    }
    
    console.log(`  ✅ Scanned ${blocksScanned} blocks, found ${txCount} transactions with value`);

    console.log('\n✅ All tests passed! Backend is ready to connect.\n');
    console.log('🚀 You can now start the backend server with: npm start\n');

  } catch (error) {
    console.error('\n❌ Connection test failed!');
    console.error('Error:', error.message);
    console.error('\nPossible solutions:');
    console.error('  1. Check your internet connection');
    console.error('  2. Verify the RPC_URL in .env file');
    console.error('  3. Try a different RPC endpoint from chainlist.org');
    console.error('  4. The testnet might be temporarily unavailable\n');
    process.exit(1);
  }
}

testConnection();

