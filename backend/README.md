# XRP Trading View Backend

Backend server for monitoring XRP EVM Testnet and providing trading data.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

3. Start the server:
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

## API Endpoints

- `GET /api/network` - Get network information
- `GET /api/trades?limit=100` - Get recent trades
- `GET /api/candles?interval=60000` - Get candlestick data (interval in ms)
- `GET /api/block/latest` - Get latest block
- `GET /api/block/:number` - Get specific block
- `GET /api/transaction/:hash` - Get transaction details
- `GET /health` - Health check

## WebSocket

Connect to `ws://localhost:3001` for real-time trade updates.

Messages:
- `initialData` - Initial trades data on connection
- `newTrade` - New trade detected

