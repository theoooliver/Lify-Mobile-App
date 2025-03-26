import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Entypo from 'react-native-vector-icons/Entypo';

interface WorkoutCardProps {
  name: string;
  preview: string | undefined;
  onPress: () => void;
  onDelete: () => void;
  onStartRoutine?: () => Promise<void>; 
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ name, preview, onPress, onDelete, onStartRoutine }) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{name}</Text>
        <TouchableOpacity onPress={onDelete}>
          <Entypo name="dots-three-vertical" size={20} color="#555" />
        </TouchableOpacity>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardPreview} numberOfLines={1} ellipsizeMode="tail">
          {preview ? String(preview) : 'No preview available'}
        </Text>
        <TouchableOpacity
          style={styles.startButton}
          onPress={onStartRoutine} // Use the onStartRoutine prop for the button
        >
          <Text style={styles.startButtonText}>Start Routine</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardContent: {
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  cardPreview: {
    fontSize: 14,
    color: '#555',
    marginBottom: 10,
  },
  startButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  deleteButton: {
    alignSelf: 'flex-end',
    padding: 10,
  },
  deleteButtonText: {
    color: '#FF0000',
    fontSize: 14,
  },
});

export default WorkoutCard;
