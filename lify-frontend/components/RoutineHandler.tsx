import { Alert } from 'react-native';
import { deleteWorkout, createWorkoutSession, duplicateWorkout, getWorkout, updateWorkoutSimple } from '../apiService';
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
  setIsReorderMode?: (value: boolean) => void; // Add new prop
}

class RoutineHandler {
  private navigation: any;
  private setWorkouts: React.Dispatch<React.SetStateAction<Workout[]>>;
  private setExercisePreviews: React.Dispatch<React.SetStateAction<{ [key: string]: string }>>;
  private setIsReorderMode?: (value: boolean) => void;

  constructor({ navigation, setWorkouts, setExercisePreviews, setIsReorderMode }: RoutineHandlerProps) {
    this.navigation = navigation;
    this.setWorkouts = setWorkouts;
    this.setExercisePreviews = setExercisePreviews;
    this.setIsReorderMode = setIsReorderMode;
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

  /**
   * Edit a workout - navigate to edit screen
   */
  handleEditWorkout = (workoutId: string) => {
    try {
      console.log('Navigating to WorkoutEdit with ID:', workoutId);
      
      // Validate the workoutId
      if (!workoutId) {
        console.error('Invalid workoutId in handleEditWorkout:', workoutId);
        Alert.alert('Error', 'Cannot edit workout: Invalid workout ID');
        return;
      }
      
      // Make sure navigation exists
      if (!this.navigation || !this.navigation.navigate) {
        console.error('Navigation object is undefined or missing navigate method');
        return;
      }
      
      // Navigate with explicit params
      this.navigation.navigate('WorkoutEdit', { 
        workoutId: workoutId,
        screen: 'WorkoutEdit' 
      });
    } catch (error) {
      console.error('Error navigating to edit screen:', error);
      Alert.alert('Error', 'Could not open edit screen. Please try again.');
    }
  };

  /**
   * Save edited workout
   */
  handleSaveEditedWorkout = async (workoutId: string, updatedWorkout: {
    name: string;
    exercises: Array<{
      id: string;
      name: string;
      sets?: number;
      reps?: number;
      weight?: number;
      position?: number;
      setsDetail?: Array<{ reps: number; weight: number }>;
    }>;
  }) => {
    try {
      // Validate input data
      if (!updatedWorkout.exercises || !Array.isArray(updatedWorkout.exercises)) {
        console.error('Invalid exercises data:', updatedWorkout.exercises);
        Alert.alert('Error', 'Invalid exercise data format');
        return false;
      }
      
      // Log the workout data being sent
      console.log('Sending workout update:', JSON.stringify({
        workoutId,
        name: updatedWorkout.name,
        exerciseCount: updatedWorkout.exercises.length
      }, null, 2));
      
      // Call API to update the workout - use the complete update endpoint
      const baseUrl = 'https://lify-app-production.up.railway.app';
      const url = `${baseUrl}/api/workouts/${workoutId}/complete`;
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await auth.currentUser?.getIdToken()}`,
        },
        body: JSON.stringify(updatedWorkout)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response from server:', errorText);
        throw new Error(`Failed to update workout: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('Update workout result:', JSON.stringify(result, null, 2));
      
      if (!result) {
        throw new Error('Failed to update workout: Empty response');
      }
      
      // Update local state after successful update
      this.setWorkouts(prevWorkouts => {
        // Find and update the specific workout
        const updatedWorkouts = prevWorkouts.map(workout => 
          workout.id === workoutId ? { 
            ...workout, 
            name: result.name || updatedWorkout.name,
            // Copy other properties that might have changed
            exercises: result.exercises || updatedWorkout.exercises,
            exercisePreview: result.exercisePreview || []
          } : workout
        );
        
        console.log(`Updated ${workoutId} in local state`);
        return updatedWorkouts;
      });
      
      // Update exercise previews using the result from API
      if (result.exercisePreview && Array.isArray(result.exercisePreview)) {
        const exerciseNames = result.exercisePreview
          .map((exercise: any) => exercise.name)
          .join(', ');
        
        const preview = exerciseNames.length > 50
          ? `${exerciseNames.slice(0, 47)}...`
          : exerciseNames || 'No exercises available';
          
        console.log(`Setting preview for ${workoutId}: ${preview}`);
        
        this.setExercisePreviews(prev => ({
          ...prev,
          [workoutId]: preview
        }));
      }
      
      return true;
    } catch (error) {
      console.error('Error updating workout:', error instanceof Error ? error.message : error);
      Alert.alert('Error', 'Failed to save workout changes. Please try again.');
      return false;
    }
  };

  /**
   * Toggle reorder mode on the main screen
   */
  handleToggleReorderMode = () => {
    if (this.setIsReorderMode) {
      this.setIsReorderMode(true);
    } else {
      console.warn('setIsReorderMode not provided to RoutineHandler');
    }
  };
}

export default RoutineHandler;
