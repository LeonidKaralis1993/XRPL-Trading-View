import React, { useEffect, useRef } from 'react';
import { createChart } from 'lightweight-charts';
import './TradingChart.css';

const TradingChart = ({ candles, trades }) => {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const candlestickSeriesRef = useRef(null);
  const volumeSeriesRef = useRef(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    try {
      // Create chart with proper configuration
      const chart = createChart(chartContainerRef.current, {
        layout: {
          backgroundColor: '#0a0e27',
          textColor: '#d1d4dc',
        },
        grid: {
          vertLines: { color: 'rgba(42, 46, 57, 0.5)' },
          horzLines: { color: 'rgba(42, 46, 57, 0.5)' },
        },
        width: chartContainerRef.current.clientWidth,
        height: 500,
        timeScale: {
          timeVisible: true,
          secondsVisible: true,
          borderColor: 'rgba(197, 203, 206, 0.4)',
        },
        rightPriceScale: {
          borderColor: 'rgba(197, 203, 206, 0.4)',
        },
        crosshair: {
          mode: 1,
        },
      });

      // Create candlestick series
      const candlestickSeries = chart.addCandlestickSeries({
        upColor: '#00ff88',
        downColor: '#ff4444',
        borderVisible: false,
        wickUpColor: '#00ff88',
        wickDownColor: '#ff4444',
      });

      // Create volume series
      const volumeSeries = chart.addHistogramSeries({
        color: '#26a69a',
        priceFormat: {
          type: 'volume',
        },
        priceScaleId: '',
        scaleMargins: {
          top: 0.8,
          bottom: 0,
        },
      });

      chartRef.current = chart;
      candlestickSeriesRef.current = candlestickSeries;
      volumeSeriesRef.current = volumeSeries;

      // Handle window resize
      const handleResize = () => {
        if (chartContainerRef.current && chart) {
          chart.applyOptions({
            width: chartContainerRef.current.clientWidth,
          });
        }
      };

      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        if (chart) {
          chart.remove();
        }
      };
    } catch (error) {
      console.error('Error creating chart:', error);
    }
  }, []);

  // Update chart data when candles change
  useEffect(() => {
    if (candlestickSeriesRef.current && volumeSeriesRef.current && candles.length > 0) {
      candlestickSeriesRef.current.setData(candles);
      
      // Create volume data from candles
      const volumeData = candles.map(candle => ({
        time: candle.time,
        value: candle.volume,
        color: candle.close >= candle.open ? 'rgba(0, 255, 136, 0.5)' : 'rgba(255, 68, 68, 0.5)'
      }));
      
      volumeSeriesRef.current.setData(volumeData);

      // Fit content
      chartRef.current.timeScale().fitContent();
    }
  }, [candles]);

  // Add markers for new trades
  useEffect(() => {
    if (candlestickSeriesRef.current && trades.length > 0) {
      // Create markers for recent trades using actual timestamp
      const newMarkers = trades.slice(0, 10)
        .filter(trade => trade.timestamp && trade.value)
        .map(trade => ({
          time: parseInt(trade.timestamp / 1000), // Convert ms to seconds for TradingView
          position: 'aboveBar',
          color: '#00d4ff',
          shape: 'circle',
          text: `${trade.value.toFixed(4)} XRP`,
        }));

      if (newMarkers.length > 0) {
        candlestickSeriesRef.current.setMarkers(newMarkers);
      }
    }
  }, [trades]);

  return (
    <div className="trading-chart-container">
      <div ref={chartContainerRef} className="chart" />
      <div className="chart-info">
        <div className="info-item">
          <span className="label">Candles:</span>
          <span className="value">{candles.length}</span>
        </div>
        <div className="info-item">
          <span className="label">Latest Price:</span>
          <span className="value">
            {candles.length > 0 ? `${candles[candles.length - 1].close.toFixed(6)} XRP` : 'N/A'}
          </span>
        </div>
        <div className="info-item">
          <span className="label">24h Volume:</span>
          <span className="value">
            {candles.length > 0 
              ? `${candles.reduce((sum, c) => sum + c.volume, 0).toFixed(2)} XRP`
              : 'N/A'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TradingChart;

