// adding workouts to the data base automatically
// just testing if the front connects with the backend section of the app.
import { db } from "./firebase";
import { collection, addDoc} from "firebase/firestore";

export const addWorkout = async (title, exercises) => {
    try {

        if (!title || !exercises || exercises.length === 0) {
            throw new Error("Title and exercises are required");
        }

        const workoutCollection = collection(db, "workouts");

        const newWorkout = {
            title,
            exercises,
        };

        const docRef = await addDoc(workoutCollection, newWorkout);
        console.log("Document written with ID: ", docRef.id);
        return docRef.id;
    } catch (error) {
        console.error("Error adding document: ", error);
        throw error;
    }
};