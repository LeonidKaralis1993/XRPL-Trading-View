import React, { useEffect, useRef, memo } from 'react';
import './TradingViewWidget.css';

function TradingViewWidget() {
  const containerRef = useRef();

  useEffect(() => {
    // Clear any existing script
    if (containerRef.current) {
      containerRef.current.innerHTML = '<div class="tradingview-widget-container__widget"></div>';
    }

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      "autosize": true,
      "symbol": "BINANCE:XRPUSDT", // XRP trading pair for reference
      "interval": "15",
      "timezone": "Etc/UTC",
      "theme": "dark",
      "style": "1",
      "locale": "en",
      "allow_symbol_change": true,
      "calendar": false,
      "hide_top_toolbar": false,
      "hide_side_toolbar": false,
      "support_host": "https://www.tradingview.com",
      "backgroundColor": "rgba(10, 14, 39, 1)",
      "gridColor": "rgba(42, 46, 57, 0.5)",
      "hide_legend": false,
      "save_image": true,
      "hide_volume": false,
      "studies": []
    });
    
    if (containerRef.current) {
      containerRef.current.appendChild(script);
    }

    return () => {
      // Cleanup
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []);

  return (
    <div className="tradingview-widget-wrapper">
      <div 
        className="tradingview-widget-container" 
        ref={containerRef}
        style={{ height: "100%", width: "100%" }}
      >
        <div 
          className="tradingview-widget-container__widget"
          style={{ height: "calc(100% - 32px)", width: "100%" }}
        ></div>
      </div>
      <div className="tradingview-note">
        <p>📊 Reference: XRP/USDT Live Chart from TradingView</p>
        <p className="note-subtitle">Testnet transactions shown in "Recent Trades" panel →</p>
      </div>
    </div>
  );
}

export default memo(TradingViewWidget);

