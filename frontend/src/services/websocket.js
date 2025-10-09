let ws = null;
let reconnectTimer = null;
let callbacks = {};

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:3001';

export const connectWebSocket = ({ onNewTrade, onInitialData, onConnect, onDisconnect }) => {
  callbacks = { onNewTrade, onInitialData, onConnect, onDisconnect };

  const connect = () => {
    try {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        console.log('WebSocket connected');
        if (callbacks.onConnect) callbacks.onConnect();
        
        // Clear reconnect timer if connection successful
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if ((message.type === 'newTrade' || message.type === 'newTransaction') && callbacks.onNewTrade) {
            console.log('New transaction received:', message.data);
            callbacks.onNewTrade(message.data);
          } else if (message.type === 'initialData') {
            console.log('Received initial data:', message.data.length, 'transactions');
            if (callbacks.onInitialData && message.data.length > 0) {
              callbacks.onInitialData(message.data);
            }
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        if (callbacks.onDisconnect) callbacks.onDisconnect();
        
        // Attempt to reconnect after 5 seconds
        reconnectTimer = setTimeout(() => {
          console.log('Attempting to reconnect...');
          connect();
        }, 5000);
      };
    } catch (error) {
      console.error('Error connecting WebSocket:', error);
      
      // Attempt to reconnect after 5 seconds
      reconnectTimer = setTimeout(() => {
        console.log('Attempting to reconnect...');
        connect();
      }, 5000);
    }
  };

  connect();
};

export const disconnectWebSocket = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  
  if (ws) {
    ws.close();
    ws = null;
  }
};

export const sendMessage = (message) => {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  } else {
    console.warn('WebSocket is not connected');
  }
};

