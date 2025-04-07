// apiService.js
import axios from 'axios';

// You can use environment variables or a config file for this URL.
const API_BASE_URL = 'https://lify-app-production.up.railway.app/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Function to set the Authorization header with the token.
export const setAuthToken = (token) => {
  if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common['Authorization'];
  }
};

// Example API call to retrieve workouts
export const getWorkouts = async () => {
  try {
    const response = await apiClient.get('/workouts');
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Function to update a workout
export const updateWorkout = async (id, data) => {
  try {
    const response = await apiClient.put(`/workouts/${id}`, data);
    return response.data;
  } catch (error) {
    console.error('Error updating workout:', error);
    throw error;
  }
};