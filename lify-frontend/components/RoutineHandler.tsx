import { Alert } from 'react-native';
import { deleteWorkout, createWorkoutSession, duplicateWorkout } from '../apiService';
import { auth } from '../firebaseConfig';

/**
 * RoutineHandler - Centralizes all operations related to workout routines
 * This utility helps keep the WorkoutMain component cleaner by extracting
 * routine-specific operations.
 */

interface Workout {
  id: string;
  name: string;
  exercises: string[];
  exercisePreview?: { name: string }[];
  createdAt: string;
}

interface RoutineHandlerProps {
  navigation: any;
  setWorkouts: React.Dispatch<React.SetStateAction<Workout[]>>;
  setExercisePreviews: React.Dispatch<React.SetStateAction<{ [key: string]: string }>>;
}

class RoutineHandler {
  private navigation: any;
  private setWorkouts: React.Dispatch<React.SetStateAction<Workout[]>>;
  private setExercisePreviews: React.Dispatch<React.SetStateAction<{ [key: string]: string }>>;

  constructor({ navigation, setWorkouts, setExercisePreviews }: RoutineHandlerProps) {
    this.navigation = navigation;
    this.setWorkouts = setWorkouts;
    this.setExercisePreviews = setExercisePreviews;
  }

  /**
   * Navigate to workout details
   */
  handleWorkoutPress = (workoutId: string, orderedExerciseIds: string[]) => {
    this.navigation.navigate('WorkoutDetail', { workoutId, orderedExerciseIds });
  };

  /**
   * Delete a workout
   */
  handleDeleteWorkout = async (workoutId: string) => {
    try {
      await deleteWorkout(workoutId);
      this.setWorkouts((prevWorkouts) => 
        prevWorkouts.filter((workout) => workout.id !== workoutId)
      );
    } catch (error) {
      console.error('Error deleting workout:', error);
      Alert.alert('Error', 'Failed to delete the workout. Please try again.');
    }
  };

  /**
   * Start a workout routine session
   */
  handleStartRoutine = async (workoutId: string) => {
    try {
      const response = await createWorkoutSession(workoutId);
      this.navigation.navigate('WorkoutDetail', { 
        workoutId, 
        startRoutine: true, 
        sessionId: response.sessionId 
      });
    } catch (error) {
      console.error('Error starting workout session:', error);
      Alert.alert('Error', 'Failed to start the workout session. Please try again.');
    }
  };

  /**
   * Duplicate a workout
   */
  handleDuplicateWorkout = async (workoutId: string) => {
    try {
      console.log('Duplicating workout with ID:', workoutId);

      const baseUrl = 'https://lify-app-production.up.railway.app';
      const url = `${baseUrl}/api/workouts/${workoutId}/duplicate`;
      console.log('Sending duplicate request to:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await auth.currentUser?.getIdToken()}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response from server:', errorText);
        throw new Error(`Failed to duplicate workout: ${response.statusText}`);
      }

      const duplicatedWorkout = await response.json();
      console.log('Duplicated workout:', duplicatedWorkout);

      // Extract exercise preview directly from duplication response
      const initialExerciseNames = (duplicatedWorkout.exercisePreview ?? [])
        .map((exercise: any) => exercise.name)
        .join(', ');
      
      const initialPreview = 
        initialExerciseNames.length > 50
          ? `${initialExerciseNames.slice(0, 47)}...`
          : initialExerciseNames || 'No exercises available';
      
      // Add the duplicated workout to the state
      this.setWorkouts((prevWorkouts) => [duplicatedWorkout, ...prevWorkouts]);
      
      // Set the preview immediately from the duplication response
      this.setExercisePreviews((prev) => ({ 
        ...prev, 
        [duplicatedWorkout.id]: initialPreview 
      }));
      
      console.log(`Set preview for ${duplicatedWorkout.id} to: ${initialPreview}`);
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error duplicating workout:', error.message);
      } else {
        console.error('Error duplicating workout:', error);
      }
      Alert.alert('Error', 'Failed to duplicate the workout. Please check your network connection and try again.');
    }
  };
}

export default RoutineHandler;
