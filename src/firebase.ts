import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
} from "firebase/firestore";


const firebaseConfig = {
  apiKey: "AIzaSyDNzkmUaj6HSHB7sHzv6dQSn6MRr8L6Wpk",
  authDomain: "emergency-bedallocation-system.firebaseapp.com",
  projectId: "emergency-bedallocation-system",
  storageBucket: "emergency-bedallocation-system.appspot.com",
  messagingSenderId: "872457568685",
  appId: "1:872457568685:web:d14e105d48c93c24896124",
};
// 🔹 Initialize Firebase App
const app = initializeApp(firebaseConfig);

// 🔹 Auth
export const auth = getAuth(app);

// 🔹 Firestore with OFFLINE CACHE (IMPORTANT)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache(),
});