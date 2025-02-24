// firebaseConfig.ts
import { initializeApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';


const firebaseConfig = {
  apiKey: "AIzaSyDKywuAi5sPgIhERjIkgTBhj3XKQb70qnI",
  authDomain: "lify-backend.firebaseapp.com",
  projectId: "lify-backend",
  storageBucket: "lify-backend.firebasestorage.app",
  messagingSenderId: "515587600980",
  appId: "1:515587600980:web:8c528a65c6fd4e5fa233c1",
};

const app = initializeApp(firebaseConfig);

// Add explicit type annotations
export const auth: Auth = getAuth(app);
export const firestore: Firestore = getFirestore(app);
