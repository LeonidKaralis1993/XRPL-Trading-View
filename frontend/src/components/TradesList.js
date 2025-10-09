import React, { useState, useEffect } from 'react';
import './TradesList.css';

const TradesList = ({ trades }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000); // Update every second for relative time
    return () => clearInterval(interval);
  }, []);

  const formatTime = (timestamp) => {
    const seconds = Math.floor((now - timestamp) / 1000);
    
    if (seconds < 10) return 'Just now';
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const formatAddress = (address) => {
    if (!address) return 'N/A';
    if (address === 'Contract Creation') return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatValue = (value) => {
    return parseFloat(value).toFixed(6);
  };

  const getTypeColor = (type) => {
    switch(type ? type.toLowerCase() : '') {
      case 'payment':
      case 'transfer': return '#00ff88';
      case 'offercreate':
      case 'offercancel': return '#ff9500';
      case 'trustset': return '#00d4ff';
      case 'accountset': return '#9945ff';
      case 'contract_call': return '#00d4ff';
      case 'contract_creation': return '#ff9500';
      default: return '#888';
    }
  };

  const getTypeLabel = (type) => {
    switch(type ? type.toLowerCase() : '') {
      case 'payment': return '💰 Payment';
      case 'transfer': return '💰 Transfer';
      case 'offercreate': return '📊 Offer Create';
      case 'offercancel': return '❌ Offer Cancel';
      case 'trustset': return '🤝 Trust Set';
      case 'accountset': return '⚙️ Account Set';
      case 'contract_call': return '📞 Call';
      case 'contract_creation': return '📝 Create';
      default: return type || 'Unknown';
    }
  };

  return (
    <div className="trades-list">
      {trades.length === 0 ? (
        <div className="no-trades">
          <p>Waiting for transactions...</p>
          <p className="subtitle">New transactions will appear here in real-time</p>
        </div>
      ) : (
        <div className="trades-scroll">
          {trades.map((trade, index) => (
            <div 
              key={trade.hash || index} 
              className={`trade-item ${index === 0 ? 'new-item' : ''}`}
              style={{animationDelay: `${index * 0.05}s`}}
            >
              <div className="trade-header">
                <span className="trade-time">{formatTime(trade.timestamp)}</span>
                <span className="trade-type" style={{color: getTypeColor(trade.type)}}>
                  {getTypeLabel(trade.type)}
                </span>
                {trade.value > 0 && (
                  <span className="trade-value">{formatValue(trade.value)} XRP</span>
                )}
              </div>
              <div className="trade-details">
                <div className="trade-detail">
                  <span className="detail-label">From:</span>
                  <span className="detail-value address">{formatAddress(trade.from)}</span>
                </div>
                <div className="trade-arrow">→</div>
                <div className="trade-detail">
                  <span className="detail-label">To:</span>
                  <span className="detail-value address">{formatAddress(trade.to)}</span>
                </div>
              </div>
              <div className="trade-meta">
                <span className="meta-item">
                  {trade.ledgerIndex ? `Ledger: ${trade.ledgerIndex}` : `Block: ${trade.blockNumber}`}
                </span>
                <span className="meta-item">
                  {trade.fee !== undefined 
                    ? `Fee: ${parseFloat(trade.fee).toFixed(6)} XRP`
                    : `Gas: ${parseFloat(trade.gasPrice || 0).toFixed(2)} Gwei`}
                </span>
                {trade.status && (
                  <span className={`meta-item status ${trade.status}`}>
                    {trade.status === 'success' ? '✓' : '✗'}
                  </span>
                )}
              </div>
              <div className="trade-hash">
                <span className="hash-label">Tx:</span>
                <span className="hash-value">{trade.hash ? `${trade.hash.slice(0, 10)}...${trade.hash.slice(-8)}` : 'N/A'}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TradesList;

