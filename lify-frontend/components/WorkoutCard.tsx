import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface WorkoutCardProps {
  name: string;
  onPress: () => void;
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ name, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <Text style={styles.cardText}>{name}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#3D8E33',
    borderRadius: 10,
    padding: 20,
    marginVertical: 10,
    alignItems: 'center',
  },
  cardText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default WorkoutCard;
