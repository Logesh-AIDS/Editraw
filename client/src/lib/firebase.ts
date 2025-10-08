import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyBVFalyeke50fSiYSXgltdXbFF5nUaUJGM",
  authDomain: "editraw-e8cf5.firebaseapp.com",
  projectId: "editraw-e8cf5",
  storageBucket: "editraw-e8cf5.firebasestorage.app",
  messagingSenderId: "468712094155",
  appId: "1:468712094155:web:b6737ce9515306cdd31e4e",
  measurementId: "G-9DHRK66P8Z"
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

const hasValidConfig = firebaseConfig.apiKey && firebaseConfig.projectId;

if (hasValidConfig) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    setPersistence(auth, browserLocalPersistence);
  } catch (error) {
    console.warn('Firebase initialization failed. Authentication features will be disabled.', error);
  }
}

export { auth, db, storage };
