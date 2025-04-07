import axios from 'axios';
import { auth } from './firebaseConfig'; // Import Firebase auth

let authToken: string | null = null;

export const setAuthToken = (token: string) => {
  authToken = token;
  console.log('Auth token set:', authToken);
};

const getAuthToken = async () => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User not authenticated');
  }
  return authToken || await user.getIdToken();
};

// Function to ensure all workouts have an order field - with fallback
export const migrateWorkoutOrders = async () => {
  try {
    const token = await getAuthToken();
    console.log('Running workout order migration...');
    
    try {
      // First try the dedicated endpoint
      const response = await axios.post(
        'https://lify-app-production.up.railway.app/api/workouts/migrate/add-order-fields',
        {},
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      console.log('Migration API response:', response.data);
      return response.data;
    } catch (apiError) {
      console.log('Migration API failed, using manual approach');
      
      // If the API fails, perform the migration manually
      const workoutsResponse = await axios.get(
        'https://lify-app-production.up.railway.app/api/workouts',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      const workouts = workoutsResponse.data;
      console.log(`Found ${workouts.length} workouts to check for order`);
      
      // Update each workout that doesn't have an order
      for (let i = 0; i < workouts.length; i++) {
        const workout = workouts[i];
        if (workout.order === undefined) {
          console.log(`Setting order ${i} for workout ${workout.id}`);
          try {
            await updateWorkoutOrder(workout.id, i);
          } catch (updateError) {
            console.log(`Failed to update order for workout ${workout.id}`, updateError);
          }
        }
      }
      
      return { message: 'Manual migration complete' };
    }
  } catch (error) {
    console.error('All migration approaches failed:', error);
    // Continue even if migration fails
    return { error: 'Migration failed', message: String(error) };
  }
};

// Enhanced getWorkouts function that logs order fields
export const getWorkouts = async () => {
  try {
    const token = await getAuthToken();
    console.log('Fetching workouts with token:', token);
    
    const response = await axios.get('https://lify-app-production.up.railway.app/api/workouts', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Debug log to check if workouts have order fields
    const workouts = response.data;
    console.log('Received workouts with order information:');
    workouts.forEach((w: any) => {
      console.log(`Workout '${w.name}': order=${w.order}, created=${w.createdAt}`);
    });

    return workouts;
  } catch (error) {
    console.error('Error fetching workouts:', error);
    throw error;
  }
};

export const getExercises = async () => {
  try {
    const token = await getAuthToken();
    console.log('Fetching exercises with token:', token);
    const response = await axios.get('https://lify-app-production.up.railway.app/api/exercises', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching exercises:', error);
    throw error;
  }
};

export const searchExercises = async (query: string, muscleGroup?: string) => {
  try {
    const token = await getAuthToken();
    console.log('Searching exercises with token:', token);

    const params = new URLSearchParams({ query });
    if (muscleGroup) {
      params.append('muscleGroup', muscleGroup);
    }

    const response = await axios.get(`https://lify-app-production.up.railway.app/api/exercises/search?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data;
  } catch (error) {
    console.error('Error searching exercises:', error);
    throw error;
  }
};

export const createWorkout = async (workout: { name: string; exercises: { id: string; name: string }[] }) => {
  try {
    const token = await getAuthToken();
    console.log('Creating workout with token:', token);
    console.log('Request payload:', workout);
    const response = await axios.post('https://lify-app-production.up.railway.app/api/workouts', workout, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    console.log('Response:', response.data);
    return response.data;
  } catch (error) {
    const axiosError = error as any;
    if (axiosError.response) {
      console.error('Error response data:', axiosError.response.data);
      console.error('Error response status:', axiosError.response.status);
      console.error('Error response headers:', axiosError.response.headers);
    } else {
      console.error('Error message:', axiosError.message);
    }
    throw error;
  }
};

export const deleteWorkout = async (workoutId: string) => {
  try {
    const token = await getAuthToken();
    console.log('Deleting workout with token:', token);
    await axios.delete(`https://lify-app-production.up.railway.app/api/workouts/${workoutId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    console.error('Error deleting workout:', error);
    throw error;
  }
};

export const getWorkout = async (workoutId: string) => {
  try {
    const token = await getAuthToken();
    console.log('Fetching workout details with token:', token);
    
    // First get the workout document
    const response = await axios.get(`https://lify-app-production.up.railway.app/api/workouts/${workoutId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    const workoutData = response.data;
    
    // If exercises array is empty, try to get the exercise preview data
    if (!workoutData.exercises || workoutData.exercises.length === 0) {
      console.log('No exercises found in workout data, checking workout list for preview data');
      
      // Get all workouts to find this one's preview data
      const allWorkoutsResponse = await axios.get(`https://lify-app-production.up.railway.app/api/workouts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      const workouts = allWorkoutsResponse.data;
      const thisWorkout = workouts.find((w: { id: string; exercisePreview?: { id: string; name: string }[] }) => w.id === workoutId);
      
      if (thisWorkout && thisWorkout.exercisePreview && thisWorkout.exercisePreview.length > 0) {
        console.log('Found exercise preview data:', thisWorkout.exercisePreview);
        
        // Use the preview data to populate the exercises array
        workoutData.exercises = thisWorkout.exercisePreview.map((ex: { id: string; name: string }) => ({
          id: ex.id,
          name: ex.name,
          sets: 3,  // Default values
          reps: 10,
          weight: 0
        }));
        
        console.log('Populated workout with exercises from preview:', workoutData.exercises);
      }
    }
    
    return workoutData;
  } catch (error) {
    console.error('Error fetching workout details:', error);
    throw error;
  }
};

export const getReps = async (exerciseId: string) => {
  try {
    const token = await getAuthToken();
    console.log('Fetching reps for exercise with ID:', exerciseId);
    const response = await axios.get(`https://lify-app-production.up.railway.app/api/exercises/${exerciseId}/reps`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data; // Return reps data from the backend
  } catch (error) {
    console.error('Error fetching reps:', error);
    throw error;
  }
};

export const getSets = async (exerciseId: string) => {
  try {
    const token = await getAuthToken();
    console.log('Fetching sets for exercise with ID:', exerciseId);
    const response = await axios.get(`https://lify-app-production.up.railway.app/api/exercises/${exerciseId}/sets`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return response.data; // Return sets data from the backend
  } catch (error) {
    console.error('Error fetching sets:', error);
    throw error;
  }
};

export const getWorkoutDetail = async (workoutId: string) => {
  try {
    const response = await fetch(`https://your-api-endpoint/workouts/${workoutId}`); // Replace with your actual API endpoint
    if (!response.ok) {
      throw new Error('Failed to fetch workout detail');
    }
    const data = await response.json();
    return data; // Ensure the response includes exercises in the correct order
  } catch (error) {
    console.error('Error fetching workout detail:', error);
    throw error;
  }
};

export const createWorkoutSession = async (workoutId: string) => {
  try {
    const token = await getAuthToken();
    const response = await axios.post(
      `https://lify-app-production.up.railway.app/api/workout-sessions/${workoutId}/session`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error creating workout session:', error);
    throw error;
  }
};

export const endWorkoutSession = async (sessionId: string, status: 'completed' | 'discarded') => {
  try {
    const token = await getAuthToken();
    await axios.put(
      `https://lify-app-production.up.railway.app/api/workout-sessions/session/${sessionId}/end`,
      { status },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  } catch (error) {
    console.error('Error ending workout session:', error);
    throw error;
  }
};

export const duplicateWorkout = async (workoutId: string) => {
  try {
    const token = await getAuthToken();
    console.log('Duplicating workout with ID:', workoutId);
    const response = await axios.post(
      `https://lify-app-production.up.railway.app/api/workouts/${workoutId}/duplicate`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    console.log('Duplicated workout response:', response.data);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      console.error('Error response from server:', error.response.data);
    } else {
      console.error('Error duplicating workout:', error instanceof Error ? error.message : String(error));
    }
    throw error;
  }
};

export const updateWorkoutSession = async (sessionId: string, progressData: any) => {
  try {
    const token = await getAuthToken();
    const baseUrl = 'https://lify-app-production.up.railway.app';
    const url = `${baseUrl}/api/workout-sessions/session/${sessionId}`; // Updated path to match backend
    
    const response = await axios.put(
      url,
      progressData,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status !== 200) {
      throw new Error(`Failed to update workout session: ${response.statusText}`);
    }

    return response.data;
  } catch (error) {
    console.error('Error updating workout session:', error);
    throw error;
  }
};

// Complete a workout session and save final data
export const completeWorkoutSession = async (sessionId: string, sessionData: any) => {
  try {
    const token = await getAuthToken();
    const baseUrl = 'https://lify-app-production.up.railway.app';
    const url = `${baseUrl}/api/workout-sessions/session/${sessionId}/end`;
    
    // Don't need to add completedAt, use endTime already in sessionData
    const response = await axios.put(
      url,
      { ...sessionData, status: 'completed' },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status !== 200) {
      throw new Error(`Failed to complete workout session: ${response.statusText}`);
    }

    return response.data;
  } catch (error) {
    console.error('Error completing workout session:', error);
    throw error;
  }
};

// Get workout session history
export const getWorkoutSessionHistory = async () => {
  try {
    const baseUrl = 'https://lify-app-production.up.railway.app';
    const url = `${baseUrl}/api/workout-sessions/history`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await auth.currentUser?.getIdToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get workout session history: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting workout session history:', error);
    throw error;
  }
};

// Get the last completed workout session for a specific workout
export const getLastCompletedSession = async (workoutId: string) => {
  try {
    const token = await getAuthToken();
    const baseUrl = 'https://lify-app-production.up.railway.app';
    const url = `${baseUrl}/api/workout-sessions/last-completed/${workoutId}`;
    
    console.log(`Calling last-completed API for workout: ${workoutId}`);
    
    // Remove the diagnostic endpoint call since it's not needed anymore
    
    const response = await axios.get(url, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      validateStatus: function (status) {
        return status < 500; // Resolve only if status code is less than 500
      },
      timeout: 10000 // 10 second timeout
    });

    // Handle non-200 responses
    if (response.status !== 200) {
      console.log(`Non-200 response: ${response.status}`, response.data);
      if (response.status === 404) {
        console.log('No previous session found for this workout');
        return null;
      }
      throw new Error(`API returned status ${response.status}: ${JSON.stringify(response.data)}`);
    }

    console.log('Successfully retrieved last session data');
    return response.data;
  } catch (error) {
    console.error('Error fetching last completed session:', error);
    // Additional debugging info for network errors
    if (axios.isAxiosError(error)) {
      console.error('Request details:', {
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
        data: error.response?.data
      });
    }
    return null;
  }
};

// Improved function for updating workout order
export const updateWorkoutOrder = async (workoutId: string, newPosition: number) => {
  try {
    const token = await getAuthToken();
    console.log('Updating workout order:', { workoutId, position: newPosition });
    
    try {
      // First try the new dedicated reorder endpoint
      const orderResponse = await axios.put(
        `https://lify-app-production.up.railway.app/api/workouts/${workoutId}/reorder`,
        { newPosition },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      console.log('Order update successful using reorder endpoint:', orderResponse.data);
      return orderResponse.data;
    } catch (reorderError) {
      console.log('Reorder endpoint failed, trying order endpoint');
      
      try {
        // Then try the order endpoint
        const orderResponse = await axios.put(
          `https://lify-app-production.up.railway.app/api/workouts/${workoutId}/order`,
          { order: newPosition },
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );
        
        console.log('Order update successful using order endpoint:', orderResponse.data);
        return orderResponse.data;
      } catch (orderError) {
        console.log('Order endpoint failed, falling back to complete approach');
        
        // If both fail, fall back to the complete approach
        const workoutResponse = await axios.get(
          `https://lify-app-production.up.railway.app/api/workouts/${workoutId}`,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );
        
        const workoutData = workoutResponse.data;
        const { name, exercises = [] } = workoutData;
        
        // Now update with all required fields, including position
        const response = await axios.put(
          `https://lify-app-production.up.railway.app/api/workouts/${workoutId}/complete`,
          { 
            name,
            exercises,
            order: newPosition,
            position: newPosition // Include both for compatibility
          },
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );
        
        console.log('Workout order update using complete update:', response.data);
        return response.data;
      }
    }
  } catch (error) {
    console.error('All workout order update methods failed:', error);
    throw error;
  }
};

// Fallback function with improved handling for missing exercises
export const updateWorkoutSimple = async (workoutId: string, data: any) => {
  try {
    const token = await getAuthToken();
    console.log('Simple workout update:', { workoutId, data });
    
    // First fetch current data
    const workoutResponse = await axios.get(
      `https://lify-app-production.up.railway.app/api/workouts/${workoutId}`,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );
    
    const workoutData = workoutResponse.data;
    console.log('Received workout data:', JSON.stringify(workoutData, null, 2));
    
    let { exercises } = workoutData;
    
    // If exercises is missing or empty, check for exercise previews
    if (!exercises || !Array.isArray(exercises) || exercises.length === 0) {
      console.log('Workout has no exercises, checking previews');
      
      // Get all workouts
      const allWorkoutsResponse = await axios.get(
        `https://lify-app-production.up.railway.app/api/workouts`,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      const workouts = allWorkoutsResponse.data;
      const thisWorkout = workouts.find((w: any) => w.id === workoutId);
      
      if (thisWorkout && thisWorkout.exercisePreview && thisWorkout.exercisePreview.length > 0) {
        exercises = thisWorkout.exercisePreview.map((ex: any) => ({
          id: ex.id,
          name: ex.name,
          position: 10, // Default position
          sets: 3,      // Default values
          reps: 10,
          weight: 0
        }));
        console.log('Using exercise previews as exercises:', exercises);
      } else {
        exercises = [];
        console.log('No exercises or previews found, using empty array');
      }
    }
    
    // Ensure we have a name
    const name = data.name || workoutData.name;
    if (!name) {
      throw new Error('Workout name is required but not found');
    }
    
    const updateData = {
      name,
      exercises,
      updatedAt: new Date().toISOString()
    };
    
    console.log('Sending complete workout update with:', updateData);
    
    const response = await axios.put(
      `https://lify-app-production.up.railway.app/api/workouts/${workoutId}/complete`,
      updateData,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('Error with simple workout update:', error);
    // If we get here, we've tried everything
    if (axios.isAxiosError(error)) {
      console.error('Final error details:', {
        status: error.response?.status,
        data: error.response?.data
      });
    }
    throw error;
  }
};

export { axios };
