import React, { useEffect, useState, useRef } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWorkouts, updateWorkoutOrder, updateWorkoutSimple, migrateWorkoutOrders } from '../../apiService';
import { auth } from '../../firebaseConfig';
import WorkoutCard from '../../components/WorkoutCard';
import RoutineHandler from '../../components/RoutineHandler';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

interface Workout {
  id: string;
  name: string;
  createdAt: string;
  exercises: string[];
  exercisePreview?: { name: string }[];
  order?: number;
}

interface Exercise {
  id: string;
  name: string;
}

const WorkoutMain = ({ navigation }: { navigation: any }) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [exercisePreviews, setExercisePreviews] = useState<{ [key: string]: string }>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredWorkouts, setFilteredWorkouts] = useState<Workout[]>([]);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [optionsModalVisible, setOptionsModalVisible] = useState(false);
  const [isReorderMode, setIsReorderMode] = useState(false);

  const routineHandlerRef = useRef(
    new RoutineHandler({
      navigation,
      setWorkouts,
      setExercisePreviews
    })
  );

  const fetchWorkouts = async (shouldRunMigration = false) => {
    try {
      // First run migration if requested
      if (shouldRunMigration) {
        console.log('Running workout order migration...');
        try {
          const migrationResult = await migrateWorkoutOrders();
          console.log('Migration completed:', migrationResult);
        } catch (migrationError) {
          console.error('Migration error but continuing:', migrationError);
        }
      }

      const data = await getWorkouts();
      console.log('Fetched workouts:', data);

      // Log each workout's order value
      data.forEach((workout: Workout) => {
        console.log(`Workout ${workout.name}: order=${workout.order}, id=${workout.id}`);
      });

      // Sort workouts by order property if available
      const sortedWorkouts = [...data].sort((a, b) => {
        if (a.order !== undefined && b.order !== undefined) {
          return a.order - b.order;
        } else if (a.order !== undefined) {
          return -1; // Put workouts with order first
        } else if (b.order !== undefined) {
          return 1;
        }
        // Fall back to sorting by creation date if no order
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      console.log('Sorted workouts order:', sortedWorkouts.map(w => w.name));
      setWorkouts(sortedWorkouts);
    } catch (error) {
      console.error('Error fetching workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExercisePreviews = async () => {
    try {
      const previews: { [key: string]: string } = {};
      workouts.forEach((workout) => {
        const exerciseNames = (workout.exercisePreview ?? [])
          .map((exercise: any) => exercise.name)
          .join(', ');
        previews[workout.id] =
          exerciseNames.length > 50 ? `${exerciseNames.slice(0, 47)}...` : exerciseNames || 'No exercises available';
      });

      console.log('Exercise previews:', previews);
      setExercisePreviews(previews);
    } catch (error) {
      console.error('Error loading exercise previews:', error);
    }
  };

  useEffect(() => {
    if (workouts.length > 0) {
      loadExercisePreviews();
    }
  }, [workouts]);

  useFocusEffect(
    React.useCallback(() => {
      // Run migration when screen is first focused
      fetchWorkouts(true);
    }, [])
  );

  useEffect(() => {
    const checkAuth = async () => {
      const user = auth.currentUser;
      if (!user) {
        navigation.replace('Login');
      } else {
        fetchWorkouts();
      }
    };

    checkAuth();
  }, [navigation]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim() === '') {
      setFilteredWorkouts(workouts);
    } else {
      const filtered = workouts.filter((workout) =>
        workout.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredWorkouts(filtered);
    }
  };

  const toggleSearch = () => {
    setIsSearchVisible((prev) => !prev);
    if (isSearchVisible) {
      setSearchQuery('');
    }
  };

  const refreshWorkouts = async () => {
    try {
      setLoading(true);
      await fetchWorkouts();
      setIsReorderMode(false);
    } catch (error) {
      console.error('Error refreshing workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleReorderMode = () => {
    if (isReorderMode) {
      refreshWorkouts();
    } else {
      setIsReorderMode(true);
    }
  };

  const moveWorkout = async (id: string, direction: 'up' | 'down') => {
    const currentIndex = filteredWorkouts.findIndex(w => w.id === id);
    if (
      (direction === 'up' && currentIndex <= 0) || 
      (direction === 'down' && currentIndex >= filteredWorkouts.length - 1)
    ) {
      return;
    }

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const updatedWorkouts = [...filteredWorkouts];
    const [movedItem] = updatedWorkouts.splice(currentIndex, 1);
    updatedWorkouts.splice(newIndex, 0, movedItem);

    setFilteredWorkouts(updatedWorkouts);

    setWorkouts(currentWorkouts => {
      const updatedOriginal = [...currentWorkouts];
      updatedWorkouts.forEach((workout, index) => {
        const originalIndex = updatedOriginal.findIndex(w => w.id === workout.id);
        if (originalIndex >= 0) {
          updatedOriginal[originalIndex] = { ...updatedOriginal[originalIndex], order: index };
        }
      }); 
      return updatedOriginal;
    });

    try {
      // Start with loading state
      setLoading(true);

      // Calculate new order value based on current position in filtered workouts
      const allIds = filteredWorkouts.map(w => w.id);
      const newPositions: { [key: string]: number } = {};

      // Assign new positions to all workouts to maintain consistent ordering
      allIds.forEach((workoutId, index) => {
        newPositions[workoutId] = index;
      });

      console.log('New workout positions:', newPositions);

      // Update the moved workout first
      try {
        await updateWorkoutOrder(id, newPositions[id]);
        console.log(`Successfully updated workout ${id} to position ${newPositions[id]}`);
      } catch (orderError) {
        console.log('Order update failed, trying fallback method');
        const movedItem = filteredWorkouts.find(w => w.id === id);
        if (movedItem) {
          await updateWorkoutSimple(id, { 
            name: movedItem.name,
            order: newPositions[id]
          });
        }
      }

      // Refresh all workouts
      await fetchWorkouts();
    } catch (error) {
      console.error('All update methods failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const sortedWorkouts = [...workouts].sort((a, b) => {
      if (a.order !== undefined && b.order !== undefined) {
        return a.order - b.order;
      }
      return 0;
    });

    setFilteredWorkouts(sortedWorkouts);
  }, [workouts]);

  const renderItem = ({ item }: { item: Workout }) => {
    return (
      <View>
        {isReorderMode && (
          <View style={styles.reorderControls}>
            <TouchableOpacity 
              onPress={() => moveWorkout(item.id, 'up')}
              style={styles.reorderButton}
              disabled={filteredWorkouts.indexOf(item) === 0}
            >
              <MaterialCommunityIcons 
                name="chevron-up" 
                size={24} 
                color={filteredWorkouts.indexOf(item) === 0 ? COLORS.text.tertiary : COLORS.text.secondary} 
              />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => moveWorkout(item.id, 'down')}
              style={styles.reorderButton}
              disabled={filteredWorkouts.indexOf(item) === filteredWorkouts.length - 1}
            >
              <MaterialCommunityIcons 
                name="chevron-down" 
                size={24} 
                color={filteredWorkouts.indexOf(item) === filteredWorkouts.length - 1 ? COLORS.text.tertiary : COLORS.text.secondary} 
              />
            </TouchableOpacity>
          </View>
        )}
        <WorkoutCard
          name={item.name}
          preview={exercisePreviews[item.id] || 'Loading...'}
          onPress={() => routineHandler.handleWorkoutPress(item.id, item.exercises)}
          onDelete={() => routineHandler.handleDeleteWorkout(item.id)}
          onStartRoutine={() => routineHandler.handleStartRoutine(item.id)}
          onDuplicate={() => routineHandler.handleDuplicateWorkout(item.id)}
          onEdit={() => routineHandler.handleEditWorkout(item.id)}
        />
      </View>
    );
  };

  const routineHandler = routineHandlerRef.current;

  const closeOptionsModal = () => {
    console.log('Closing options modal...');
    setOptionsModalVisible(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.navigate('Main')}
          >
            <Icon name="arrow-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Workouts</Text>
          <View style={styles.headerPlaceholder} />
        </View>
      </View>
      <View style={styles.container}>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('WorkoutCreation')}
          >
            <MaterialCommunityIcons name="clipboard-text-outline" size={20} color={COLORS.text.onPrimary} style={styles.icon} />
            <Text style={styles.buttonText}>New Routine</Text>
          </TouchableOpacity>
          
          {filteredWorkouts.length > 1 ? (
            <TouchableOpacity 
              style={[styles.exploreButton, isReorderMode && styles.activeButton]} 
              onPress={toggleReorderMode}
            >
              <MaterialCommunityIcons name="order-alphabetical-ascending" size={20} color={COLORS.text.onPrimary} style={styles.icon} />
              <Text style={styles.buttonText}>{isReorderMode ? 'Done' : 'Reorder'}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.exploreButton} onPress={toggleSearch}>
              <FontAwesome name="search" size={20} color={COLORS.text.onPrimary} style={styles.icon} />
              <Text style={styles.buttonText}>Explore</Text>
            </TouchableOpacity>
         )}
        </View>
        
        {isSearchVisible && !isReorderMode && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search workouts..."
              placeholderTextColor={COLORS.text.secondary}
              value={searchQuery}
              onChangeText={handleSearch}
            />
          </View>
        )}
        
        {isReorderMode && (
          <View style={styles.reorderInstructionsContainer}>
            <Text style={styles.reorderInstructions}>
              Use the arrows to reorder workouts
            </Text>
          </View>
        )}
        <View style={styles.workoutListContainer}>
          {filteredWorkouts.length > 0 ? (
            <FlatList
              data={filteredWorkouts}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ 
                paddingBottom: 50, 
                flexGrow: 1,
              }}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            <View style={styles.emptyStateContainer}>
              <MaterialCommunityIcons name="dumbbell" size={60} color={COLORS.text.secondary} />
              <Text style={styles.noWorkoutsText}>No workouts found</Text>
              <Text style={styles.noWorkoutsSubtext}>Create your first workout routine</Text>
            </View>
          )}
        </View>
      </View>
      
      {optionsModalVisible && (
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Options</Text>
            <TouchableOpacity onPress={closeOptionsModal}>
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerContainer: {
    backgroundColor: COLORS.primary,
    paddingTop: 60,
    paddingBottom: SPACING.m,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.l,
  },
  headerTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text.onPrimary,
    textAlign: 'center',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  backButton: {
    padding: SPACING.s,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerPlaceholder: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  container: {
    flex: 1,
    padding: SPACING.l,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.l,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.m,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  buttonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.xs,
    fontWeight: 'bold',
  },
  icon: {
    marginRight: SPACING.xs,
  },
  searchContainer: {
    marginBottom: SPACING.l,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    padding: SPACING.xs,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  searchInput: {
    width: '100%',
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
  },
  workoutListContainer: {
    flex: 1,
    marginTop: SPACING.s,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  noWorkoutsText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.secondary,
    marginTop: SPACING.l,
    marginBottom: SPACING.s,
    textAlign: 'center',
  },
  noWorkoutsSubtext: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: SPACING.l,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.l,
  },
  modalButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.accent || '#FF6B6B',
  },
  activeButton: {
    backgroundColor: COLORS.accent || '#FF6B6B',
  },
  reorderControls: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: -10,
    zIndex: 10,
    marginRight: 10,
  },
  reorderButton: {
    padding: 8,
    marginHorizontal: 4,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  reorderInstructionsContainer: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: SPACING.m,
    borderRadius: 8,
    marginBottom: SPACING.m,
    alignItems: 'center',
  },
  reorderInstructions: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    fontStyle: 'italic',
  },
});

export default WorkoutMain;