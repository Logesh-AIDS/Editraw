import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseAuthUser,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { FirebaseUser } from '@/types/firebase';

const ADMIN_EMAIL = 'logeshalavandhan@gmail.com';

export const isAdmin = (email: string | null | undefined): boolean => {
  return email === ADMIN_EMAIL;
};

export const signUp = async (
  email: string,
  password: string,
  name: string,
  role: 'editor' | 'client',
  additionalData?: Partial<FirebaseUser>
): Promise<FirebaseUser> => {
  if (!auth || !db) {
    throw new Error('Firebase is not initialized');
  }
  
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const uid = userCredential.user.uid;

  const userData: FirebaseUser = {
    uid,
    email,
    name,
    role: email === ADMIN_EMAIL ? 'admin' : role,
    createdAt: new Date(),
    ...additionalData,
  };

  await setDoc(doc(db, 'users', uid), userData);

  return userData;
};

export const signIn = async (email: string, password: string): Promise<FirebaseUser> => {
  if (!auth || !db) {
    throw new Error('Firebase is not initialized');
  }
  
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const uid = userCredential.user.uid;

  const userDoc = await getDoc(doc(db, 'users', uid));
  if (!userDoc.exists()) {
    throw new Error('User data not found');
  }

  return userDoc.data() as FirebaseUser;
};

export const signOut = async (): Promise<void> => {
  if (!auth) {
    throw new Error('Firebase is not initialized');
  }
  await firebaseSignOut(auth);
};

export const getCurrentUser = async (authUser: FirebaseAuthUser): Promise<FirebaseUser | null> => {
  if (!authUser || !db) return null;

  try {
    const userDoc = await getDoc(doc(db, 'users', authUser.uid));
    if (!userDoc.exists()) return null;

    return userDoc.data() as FirebaseUser;
  } catch (error) {
    console.error('Error fetching user data:', error);
    return null;
  }
};

export const onAuthChange = (callback: (user: FirebaseUser | null) => void): (() => void) => {
  if (!auth) {
    callback(null);
    return () => {};
  }
  
  return onAuthStateChanged(auth, async (authUser) => {
    if (authUser) {
      try {
        const userData = await getCurrentUser(authUser);
        callback(userData);
      } catch (error) {
        console.error('Error in auth change:', error);
        callback(null);
      }
    } else {
      callback(null);
    }
  });
};
