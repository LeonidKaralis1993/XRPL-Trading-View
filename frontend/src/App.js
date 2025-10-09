import React, { useState, useEffect } from 'react';
import './App.css';
import TradingViewWidget from './components/TradingViewWidget';
import TradesList from './components/TradesList';
import NetworkInfo from './components/NetworkInfo';
import { connectWebSocket, disconnectWebSocket } from './services/websocket';
import { getNetworkInfo, getTrades } from './services/api';

function App() {
  const [trades, setTrades] = useState([]);
  const [networkInfo, setNetworkInfo] = useState(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newTxCount, setNewTxCount] = useState(0);

  useEffect(() => {
    // Fetch initial data
    const fetchInitialData = async () => {
      try {
        const [networkData, tradesData] = await Promise.all([
          getNetworkInfo(),
          getTrades(100)
        ]);
        
        setNetworkInfo(networkData);
        setTrades(tradesData);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching initial data:', error);
        setLoading(false);
      }
    };

    fetchInitialData();

    // Connect WebSocket for real-time updates
    const handleInitialData = (initialTrades) => {
      console.log('Setting initial trades from WebSocket:', initialTrades.length);
      setTrades(initialTrades);
    };

    const handleNewTrade = (trade) => {
      console.log('New transaction received:', trade);
      setTrades(prevTrades => {
        // Check if transaction already exists
        const exists = prevTrades.some(t => t.hash === trade.hash);
        if (exists) {
          console.log('Transaction already exists, skipping');
          return prevTrades;
        }
        // Add to beginning and keep max 100 trades
        console.log('Adding new transaction to list');
        setNewTxCount(prev => prev + 1);
        setTimeout(() => setNewTxCount(prev => Math.max(0, prev - 1)), 3000);
        return [trade, ...prevTrades.slice(0, 99)];
      });
    };

    const handleConnect = () => {
      setConnected(true);
      console.log('WebSocket connected');
    };

    const handleDisconnect = () => {
      setConnected(false);
      console.log('WebSocket disconnected');
    };

    connectWebSocket({
      onInitialData: handleInitialData,
      onNewTrade: handleNewTrade,
      onConnect: handleConnect,
      onDisconnect: handleDisconnect
    });

    // Refresh network info periodically (not trades - WebSocket handles those)
    const refreshInterval = setInterval(async () => {
      try {
        const networkData = await getNetworkInfo();
        setNetworkInfo(networkData);
      } catch (error) {
        console.error('Error refreshing network info:', error);
      }
    }, 5000); // Refresh network info every 5 seconds

    return () => {
      disconnectWebSocket();
      clearInterval(refreshInterval);
    };
  }, []);

  if (loading) {
    return (
      <div className="App">
        <div className="loading">
          <h2>Loading XRP Testnet Data...</h2>
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <div className="header-content">
          <h1>🔗 XRP Testnet Trading View</h1>
          <div className="connection-status">
            <span className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></span>
            <span>{connected ? 'Live' : 'Disconnected'}</span>
          </div>
        </div>
      </header>

      <main className="App-main">
        <NetworkInfo networkInfo={networkInfo} />
        
        <div className="content-grid">
          <div className="chart-section">
            <h2>XRP Price Chart (Reference)</h2>
            <TradingViewWidget />
          </div>
          
          <div className="trades-section">
            <div className="trades-header">
              <h2>
                Testnet Transactions 
                {trades.length > 0 && (
                  <span className="trade-count"> ({trades.length})</span>
                )}
              </h2>
              {newTxCount > 0 && (
                <div className="new-tx-badge">
                  <span className="pulse-dot"></span>
                  {newTxCount} new
                </div>
              )}
            </div>
            <TradesList trades={trades} />
          </div>
        </div>
      </main>

      <footer className="App-footer">
        <p>Connected to XRPL (XRP Ledger) Testnet</p>
        <p>Real-time ledger monitoring • TradingView charts • Powered by xrpl.js</p>
      </footer>
    </div>
  );
}

export default App;
