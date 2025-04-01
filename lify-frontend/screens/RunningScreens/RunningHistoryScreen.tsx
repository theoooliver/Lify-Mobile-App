import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { ParamListBase } from '@react-navigation/native';
import { format } from 'date-fns';
import axios from 'axios';
import { auth } from '../../firebaseConfig';
import Icon from 'react-native-vector-icons/FontAwesome5';

// Define types
type RunningHistoryScreenProps = {
  navigation: StackNavigationProp<ParamListBase>;
};

type RunActivity = {
  id: string;
  distance: number;
  duration: number; // in seconds
  averagePace: number; // in min/km
  calories: number;
  startTime: string;
  endTime: string;
};

const RunningHistoryScreen = ({ navigation }: RunningHistoryScreenProps) => {
  // State
  const [activities, setActivities] = useState<RunActivity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Fetch activities when component mounts
  useEffect(() => {
    fetchRunningActivities();
  }, []);

  // Function to fetch running activities from the backend
  const fetchRunningActivities = async () => {
    try {
      setRefreshing(true);
      const token = await auth.currentUser?.getIdToken();
      
      if (!token) {
        Alert.alert('Authentication Error', 'Please sign in again');
        return;
      }
      
      // Use full URL instead of relative path
      const response = await axios.get(
        'https://lify-app-production.up.railway.app/api/running/activities',
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      
      // Sort activities by date (newest first)
      const sortedActivities = response.data.sort((a: RunActivity, b: RunActivity) => 
        new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
      );
      
      setActivities(sortedActivities);
    } catch (error) {
      console.error('Error fetching running activities:', error);
      Alert.alert('Error', 'Failed to load running history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
  
  // Format duration (seconds to MM:SS)
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Format date (ISO to readable format)
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'MMM d, yyyy • h:mm a');
  };
  
  // Render individual run activity item
  const renderItem = ({ item }: { item: RunActivity }) => (
    <TouchableOpacity 
      style={styles.activityCard}
      // Detail screen to be added later - to be able to check the insights of a run. 
      onPress={() => navigation.navigate('RunningDetailScreen', { activityId: item.id })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.dateText}>{formatDate(item.startTime)}</Text>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Icon name="road" size={16} color="#3D8E33" />
          <Text style={styles.statValue}>{item.distance.toFixed(2)} km</Text>
          <Text style={styles.statLabel}>Distance</Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="clock" size={16} color="#3D8E33" />
          <Text style={styles.statValue}>{formatDuration(item.duration)}</Text>
          <Text style={styles.statLabel}>Duration</Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="tachometer-alt" size={16} color="#3D8E33" />
          <Text style={styles.statValue}>
            {item.averagePace ? `${item.averagePace.toFixed(2)} min/km` : "-"}
          </Text>
          <Text style={styles.statLabel}>Pace</Text>
        </View>
        
        <View style={styles.statItem}>
          <Icon name="fire" size={16} color="#3D8E33" />
          <Text style={styles.statValue}>{Math.round(item.calories)}</Text>
          <Text style={styles.statLabel}>Calories</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
  
  // Main render
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Running History</Text>
        <View style={styles.headerRight} />
      </View>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3D8E33" />
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshing={refreshing}
          onRefresh={fetchRunningActivities}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="running" size={50} color="#ccc" />
              <Text style={styles.emptyText}>No running activities yet</Text>
              <TouchableOpacity
                style={styles.startRunButton}
                onPress={() => navigation.navigate('RunningSessionScreen')}
              >
                <Text style={styles.startRunText}>Start your first run</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerRight: {
    width: 40, // Same width as backButton for balance
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  activityCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    marginBottom: 12,
  },
  dateText: {
    fontSize: 14,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    width: '25%',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
  },
  emptyContainer: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
  startRunButton: {
    marginTop: 24,
    backgroundColor: '#3D8E33',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  startRunText: {
    color: 'white',
    fontWeight: 'bold',
  }
});

export default RunningHistoryScreen;