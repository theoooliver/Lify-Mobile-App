import axios from 'axios';
import { auth } from './firebaseConfig'; // Import Firebase auth

let authToken: string | null = null;

export const setAuthToken = (token: string) => {
  authToken = token;
  console.log('Auth token set:', authToken);
};

export const getWorkouts = async () => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const token = authToken || await user.getIdToken();
    console.log('Fetching workouts with token:', token);
    const response = await axios.get('https://lify-app-production.up.railway.app/api/workouts', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching workouts:', error);
    throw error;
  }
};
