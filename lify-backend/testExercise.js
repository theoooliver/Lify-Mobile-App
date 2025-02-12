// testExercise.js
const admin = require('./config/firebase'); // Ensure this file initializes Firebase Admin correctly

async function testExercise(exerciseId) {
  try {
    const doc = await admin.firestore().collection('exercises').doc(exerciseId).get();
    if (doc.exists) {
      console.log(`Exercise "${exerciseId}" exists:`, doc.data());
    } else {
      console.error(`Exercise "${exerciseId}" does not exist.`);
    }
  } catch (error) {
    console.error(`Error fetching exercise "${exerciseId}":`, error);
  }
}

testExercise('bench-press');  // Test with one of your known exercise IDs
