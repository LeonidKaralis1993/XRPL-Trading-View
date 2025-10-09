import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export const getNetworkInfo = async () => {
  try {
    const response = await axios.get(`${API_URL}/network`);
    return response.data;
  } catch (error) {
    console.error('Error fetching network info:', error);
    throw error;
  }
};

export const getTrades = async (limit = 100) => {
  try {
    const response = await axios.get(`${API_URL}/trades?limit=${limit}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching trades:', error);
    throw error;
  }
};

export const getCandles = async (interval = 60000) => {
  try {
    const response = await axios.get(`${API_URL}/candles?interval=${interval}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching candles:', error);
    throw error;
  }
};

export const getLatestBlock = async () => {
  try {
    const response = await axios.get(`${API_URL}/block/latest`);
    return response.data;
  } catch (error) {
    console.error('Error fetching latest block:', error);
    throw error;
  }
};

export const getBlock = async (blockNumber) => {
  try {
    const response = await axios.get(`${API_URL}/block/${blockNumber}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching block:', error);
    throw error;
  }
};

export const getTransaction = async (hash) => {
  try {
    const response = await axios.get(`${API_URL}/transaction/${hash}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching transaction:', error);
    throw error;
  }
};

