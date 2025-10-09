import React from 'react';
import './NetworkInfo.css';

const NetworkInfo = ({ networkInfo }) => {
  if (!networkInfo) return null;

  return (
    <div className="network-info">
      <div className="info-card">
        <div className="info-icon">🔗</div>
        <div className="info-content">
          <div className="info-label">Network</div>
          <div className="info-value">{networkInfo.chainId || networkInfo.network || 'XRPL'}</div>
        </div>
      </div>
      
      <div className="info-card">
        <div className="info-icon">📦</div>
        <div className="info-content">
          <div className="info-label">{networkInfo.ledgerIndex ? 'Latest Ledger' : 'Latest Block'}</div>
          <div className="info-value">
            {(networkInfo.ledgerIndex || networkInfo.blockNumber)?.toLocaleString()}
          </div>
        </div>
      </div>
      
      <div className="info-card">
        <div className="info-icon">⛽</div>
        <div className="info-content">
          <div className="info-label">{networkInfo.baseFee ? 'Base Fee' : 'Gas Price'}</div>
          <div className="info-value">
            {networkInfo.baseFee 
              ? `${networkInfo.baseFee} XRP`
              : `${parseFloat(networkInfo.gasPrice || 0).toFixed(2)} Gwei`}
          </div>
        </div>
      </div>
      
      <div className="info-card">
        <div className="info-icon">🌐</div>
        <div className="info-content">
          <div className="info-label">Network</div>
          <div className="info-value">{networkInfo.network || networkInfo.name || 'XRPL Testnet'}</div>
        </div>
      </div>
    </div>
  );
};

export default NetworkInfo;

