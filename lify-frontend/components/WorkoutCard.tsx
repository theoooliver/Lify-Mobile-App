import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Alert } from 'react-native';
import Entypo from 'react-native-vector-icons/Entypo';
import Ionicons from 'react-native-vector-icons/Ionicons'; // Import Ionicons
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'; // Import MaterialCommunityIcons

interface WorkoutCardProps {
  name: string;
  preview: string | undefined;
  onPress: () => void;
  onDelete: () => void;
  onStartRoutine?: () => Promise<void>;
  onDuplicate: () => void; // Add onDuplicate prop
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ name, preview, onPress, onDelete, onStartRoutine, onDuplicate }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);

  const toggleModal = () => {
    setIsModalVisible((prev) => !prev);
  };

  return (
    <>
      <TouchableOpacity style={styles.card} onPress={onPress}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{name}</Text>
          <TouchableOpacity onPress={toggleModal}>
            <Entypo name="dots-three-horizontal" size={20} color="#555" />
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

      {/* Bottom Sheet Modal */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={toggleModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>{name}</Text>
            <TouchableOpacity style={styles.modalOption} onPress={() => {
              Alert.alert(
                'Duplicate Routine',
                'Are you sure you want to duplicate this workout?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Duplicate', 
                    onPress: () => {
                      setIsModalVisible(false); // Close the modal only after confirming duplication
                      onDuplicate(); // Trigger the duplicate routine action
                    },
                  },
                ],
                { cancelable: true }
              );
            }}>
              <Ionicons name="duplicate-outline" size={20} color="#333" style={styles.modalOptionIcon} />
              <Text style={styles.modalOptionText}>Duplicate Routine</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalOption} onPress={() => Alert.alert('Edit Routine')}>
              <MaterialCommunityIcons name="file-document-edit-outline" size={20} color="#333" style={styles.modalOptionIcon} />
              <Text style={styles.modalOptionText}>Edit Routine</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalOption} onPress={() => {
              Alert.alert(
                'Delete Workout',
                'Are you sure you want to delete this workout?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Delete', 
                    onPress: () => {
                      setIsModalVisible(false); // Close the modal only after confirming deletion
                      onDelete(); // Trigger the delete routine action
                    },
                  },
                ],
                { cancelable: true }
              );
            }}>
              <MaterialCommunityIcons name="delete-outline" size={20} color="#FF0000" style={styles.modalOptionIcon} />
              <Text style={[styles.modalOptionText, styles.deleteText]}>Delete Routine</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCloseButton} onPress={toggleModal}>
              <Text style={styles.modalCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center', // Align items vertically to the center
    justifyContent: 'flex-start', // Align items horizontally to the start
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  modalOptionIcon: {
    marginRight: 10,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#333',
  },
  deleteText: {
    color: '#FF0000',
  },
  modalCloseButton: {
    marginTop: 20,
    paddingVertical: 15,
    backgroundColor: '#3D8E33',
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default WorkoutCard;
