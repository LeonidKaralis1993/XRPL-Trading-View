# XRP Testnet Trading View

A full-stack application for monitoring and visualizing trading activity on the XRP EVM Testnet. Features real-time transaction monitoring, TradingView-style charts, and live trade feeds.

![XRP Trading View](https://img.shields.io/badge/XRP-Testnet-blue)
![Node.js](https://img.shields.io/badge/Node.js-Express-green)
![React](https://img.shields.io/badge/React-Frontend-blue)
![TradingView](https://img.shields.io/badge/TradingView-Charts-yellow)

## Features

- 📊 **Real-time Trading Charts** - TradingView-style candlestick charts with volume indicators
- 🔴 **Live Trade Feed** - WebSocket-powered real-time transaction monitoring
- 📈 **Price Visualization** - Candlestick patterns and price movements
- 🌐 **XRP EVM Testnet** - Connected to XRP EVM Sidechain Devnet
- ⚡ **Fast & Responsive** - Real-time updates with WebSocket technology
- 🎨 **Beautiful UI** - Modern, dark-themed interface

## Architecture

```
xrp-trading-view/
├── backend/          # Node.js/Express API server
│   ├── server.js     # Main server file with blockchain monitoring
│   └── package.json  # Backend dependencies
└── frontend/         # React application
    ├── src/
    │   ├── components/   # React components
    │   ├── services/     # API and WebSocket services
    │   └── App.js        # Main application
    └── package.json      # Frontend dependencies
```

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **ethers.js** - Ethereum/EVM blockchain interaction
- **WebSocket (ws)** - Real-time communication
- **dotenv** - Environment configuration

### Frontend
- **React** - UI framework
- **lightweight-charts** - TradingView charting library
- **Axios** - HTTP client
- **WebSocket API** - Real-time updates

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Internet connection to access XRP testnet

### Installation

1. **Clone the repository**
```bash
cd xrp-trading-view
```

2. **Set up the Backend**
```bash
cd backend
npm install

# Create .env file
cat > .env << EOL
PORT=3001
RPC_URL=https://rpc-evm-sidechain.xrpl.org
CHAIN_ID=1440002
WSS_URL=wss://rpc-evm-sidechain.xrpl.org
EOL

# Start the backend server
npm start
```

3. **Set up the Frontend** (in a new terminal)
```bash
cd frontend
npm install

# Create .env file (optional, uses defaults)
cat > .env << EOL
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_WS_URL=ws://localhost:3001
EOL

# Start the React app
npm start
```

4. **Access the Application**

Open your browser and navigate to:
```
http://localhost:3000
```

The backend API will be running on:
```
http://localhost:3001
```

## Configuration

### Backend (.env)
```env
PORT=3001                                    # Backend server port
RPC_URL=https://rpc-evm-sidechain.xrpl.org  # XRP testnet RPC endpoint
CHAIN_ID=1440002                             # Chain ID for XRP EVM Devnet
WSS_URL=wss://rpc-evm-sidechain.xrpl.org    # WebSocket RPC (optional)
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:3001/api  # Backend API URL
REACT_APP_WS_URL=ws://localhost:3001         # WebSocket URL
```

## API Endpoints

### GET /api/network
Get network information (chain ID, block number, gas price)

### GET /api/trades?limit=100
Get recent trades with optional limit parameter

### GET /api/candles?interval=60000
Get candlestick data with interval in milliseconds

### GET /api/block/latest
Get the latest block information

### GET /api/block/:number
Get specific block by number

### GET /api/transaction/:hash
Get transaction details by hash

### GET /health
Health check endpoint

## WebSocket Events

### Client → Server
Connect to `ws://localhost:3001` to receive real-time updates

### Server → Client
- **initialData** - Sent on connection with initial trades
- **newTrade** - Sent when a new trade is detected

Example message:
```json
{
  "type": "newTrade",
  "data": {
    "hash": "0x...",
    "from": "0x...",
    "to": "0x...",
    "value": 1.5,
    "timestamp": 1696800000000,
    "blockNumber": 12345,
    "gasPrice": "20.5",
    "type": "transfer"
  }
}
```

## How It Works

1. **Backend** connects to XRP EVM Testnet RPC endpoint
2. **Block Monitor** listens for new blocks in real-time
3. **Transaction Parser** extracts and formats trade data
4. **WebSocket Server** broadcasts new trades to connected clients
5. **REST API** provides historical data and network info
6. **Frontend** displays data using TradingView charts
7. **Real-time Updates** via WebSocket connection

## XRP Testnet Information

**Network**: XRP EVM Sidechain Devnet  
**Chain ID**: 1440002 (0x15f902)  
**Currency**: XRP  
**RPC URL**: https://rpc-evm-sidechain.xrpl.org  
**Explorer**: https://evm-sidechain.xrpl.org  

### Alternative XRP Testnets

You can also use these testnets by updating the RPC_URL:

1. **XRPL EVM Sidechain Testnet**
   - Chain ID: 1449000 (0x161c28)
   - RPC: Check chainlist.org

2. **XRPL EVM**
   - Chain ID: 1440000 (0x15f900)
   - RPC: Check chainlist.org

## Development

### Backend Development
```bash
cd backend
npm run dev  # Uses nodemon for auto-reload
```

### Frontend Development
```bash
cd frontend
npm start    # Hot reload enabled by default
```

## Troubleshooting

### No trades appearing?
- The testnet might have low activity. Wait a few minutes for transactions.
- Check if the backend is successfully connected to the RPC endpoint.
- Verify the RPC URL is accessible and correct.

### WebSocket not connecting?
- Ensure the backend server is running.
- Check that port 3001 is not blocked by a firewall.
- Verify the WebSocket URL in frontend `.env`.

### Charts not displaying?
- Ensure there is transaction data available.
- Check browser console for any errors.
- Try refreshing the page.

## Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Acknowledgments

- [XRP Ledger](https://xrpl.org/) - For the EVM-compatible testnet
- [TradingView](https://www.tradingview.com/) - For the lightweight-charts library
- [ethers.js](https://docs.ethers.org/) - For blockchain interaction
- [ChainList](https://chainlist.org/) - For testnet RPC endpoints

## Support

For issues or questions:
- Open an issue on GitHub
- Check the documentation
- Review the code comments

---

Built with ❤️ for the XRP and blockchain community

