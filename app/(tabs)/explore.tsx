import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { db } from "../../services/firebase";
import { collection, getDocs } from "firebase/firestore";

export default function ExploreScreen() {
  interface Workout {
    id: string;
    title: string;
    exercises?: { name: string; sets: number; reps: number }[];
  }

  const [workouts, setWorkouts] = useState<Workout[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      console.log("📢 Fetching workouts...");

      try {
        const workoutsCollection = collection(db, "workouts");
        console.log("✅ Collection reference created:", workoutsCollection);

        const workoutsSnapshot = await getDocs(workoutsCollection);
        console.log("📄 Documents fetched:", workoutsSnapshot.docs.length);

        if (workoutsSnapshot.empty) {
          console.log("⚠️ No workouts found in Firestore.");
        }

        const workoutsList = workoutsSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.title,
            exercises: data.exercises || [],
          };
        });

        console.log("🏋️‍♂️ Processed workouts:", workoutsList);
        setWorkouts(workoutsList);
      } catch (error) {
        console.error("❌ Error fetching workouts:", error);
      }
    };

    fetchData();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Workouts</Text>
      {workouts.length === 0 ? (
        <Text style={styles.warning}>⚠️ No workouts found.</Text>
      ) : (
        <FlatList
          data={workouts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.workoutCard}>
              <Text style={styles.workoutTitle}>{item.title}</Text>
              {item.exercises &&
                item.exercises.map((exercise, index) => (
                  <View key={index} style={styles.exercise}>
                    <Text>
                      {exercise.name}: {exercise.sets} sets x {exercise.reps} reps
                    </Text>
                  </View>
                ))}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", marginBottom: 10 },
  warning: { color: "red", fontSize: 16 },
  workoutCard: { padding: 10, marginBottom: 10, backgroundColor: "#eee", borderRadius: 5 },
  workoutTitle: { fontSize: 18, fontWeight: "bold" },
  exercise: { marginLeft: 10, marginTop: 5 },
});
