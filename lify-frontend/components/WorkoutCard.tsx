import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Alert } from 'react-native';
import Entypo from 'react-native-vector-icons/Entypo';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

interface WorkoutCardProps {
  name: string;
  preview: string | undefined;
  onPress: () => void;
  onDelete: () => void;
  onStartRoutine?: () => Promise<void>;
  onDuplicate: () => void;
  onEdit: () => void;
  onReorder?: () => void; // Add new prop for reordering
}

const WorkoutCard: React.FC<WorkoutCardProps> = ({ 
  name, 
  preview, 
  onPress, 
  onDelete, 
  onStartRoutine, 
  onDuplicate,
  onEdit,
  onReorder // Add the prop to the function parameters
}) => {
  const [isModalVisible, setIsModalVisible] = useState(false);

  const toggleModal = () => {
    setIsModalVisible((prev) => !prev);
  };

  return (
    <>
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{name}</Text>
          <TouchableOpacity 
            style={styles.optionsButton} 
            onPress={toggleModal}
            hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
          >
            <Entypo name="dots-three-horizontal" size={20} color={COLORS.text.secondary} />
          </TouchableOpacity>
        </View>
        
        <Text style={styles.cardPreview} numberOfLines={2}>
          {preview ? String(preview) : 'No exercises available'}
        </Text>
        
        <TouchableOpacity
          style={styles.startButton}
          onPress={onStartRoutine}
        >
          <MaterialCommunityIcons name="play-circle-outline" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
          <Text style={styles.startButtonText}>Start Routine</Text>
        </TouchableOpacity>
      </TouchableOpacity>

      <Modal
        visible={isModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={toggleModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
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
                      setIsModalVisible(false);
                      onDuplicate();
                    },
                  },
                ],
                { cancelable: true }
              );
            }}>
              <Ionicons name="duplicate-outline" size={24} color={COLORS.text.primary} style={styles.modalOptionIcon} />
              <Text style={styles.modalOptionText}>Duplicate Routine</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalOption} onPress={() => {
              setIsModalVisible(false);
              onEdit();
            }}>
              <MaterialCommunityIcons name="file-document-edit-outline" size={24} color={COLORS.text.primary} style={styles.modalOptionIcon} />
              <Text style={styles.modalOptionText}>Edit Routine</Text>
            </TouchableOpacity>
            
            {/* Add new option for reordering */}
            {onReorder && (
              <TouchableOpacity style={styles.modalOption} onPress={() => {
                setIsModalVisible(false);
                onReorder();
              }}>
                <MaterialCommunityIcons name="sort" size={24} color={COLORS.text.primary} style={styles.modalOptionIcon} />
                <Text style={styles.modalOptionText}>Reorder Workouts</Text>
              </TouchableOpacity>
            )}
            
            <TouchableOpacity style={styles.modalOption} onPress={() => {
              Alert.alert(
                'Delete Workout',
                'Are you sure you want to delete this workout?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { 
                    text: 'Delete', 
                    style: 'destructive',
                    onPress: () => {
                      setIsModalVisible(false);
                      onDelete();
                    },
                  },
                ],
                { cancelable: true }
              );
            }}>
              <MaterialCommunityIcons name="delete-outline" size={24} color={COLORS.error} style={styles.modalOptionIcon} />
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
    ...COMPONENTS.card,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.s,
  },
  cardTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: 0,
  },
  optionsButton: {
    padding: SPACING.xs,
    borderRadius: 15,
  },
  cardPreview: {
    ...TYPOGRAPHY.body2,
    marginBottom: SPACING.m,
    height: 40,
  },
  startButton: {
    ...COMPONENTS.primaryButton,
    marginTop: SPACING.s,
    paddingVertical: SPACING.m,
  },
  startButtonText: {
    ...TYPOGRAPHY.button,
    fontSize: 14,
    color: COLORS.text.onPrimary,
  },
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.overlay,
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.l,
    paddingTop: SPACING.m,
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.m,
  },
  modalHeader: {
    ...TYPOGRAPHY.h2,
    textAlign: 'center',
    marginBottom: SPACING.l,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.m,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalOptionIcon: {
    marginRight: SPACING.m,
    width: 30,
    alignItems: 'center',
  },
  modalOptionText: {
    ...TYPOGRAPHY.body1,
  },
  deleteText: {
    color: COLORS.error,
  },
  modalCloseButton: {
    ...COMPONENTS.secondaryButton,
    marginTop: SPACING.l,
  },
  modalCloseButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
});

export default WorkoutCard;
