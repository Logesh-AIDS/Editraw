import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { FirebaseUser } from '@/types/firebase';

export const getUser = async (uid: string): Promise<FirebaseUser | null> => {
  if (!db) throw new Error('Firebase not initialized');
  const userDoc = await getDoc(doc(db, 'users', uid));
  if (!userDoc.exists()) return null;

  return userDoc.data() as FirebaseUser;
};

export const getAllUsers = async (): Promise<FirebaseUser[]> => {
  if (!db) throw new Error('Firebase not initialized');
  const usersSnapshot = await getDocs(collection(db, 'users'));
  return usersSnapshot.docs.map((doc) => doc.data() as FirebaseUser);
};

export const updateUser = async (
  uid: string,
  updates: Partial<FirebaseUser>
): Promise<void> => {
  if (!db) throw new Error('Firebase not initialized');
  await updateDoc(doc(db, 'users', uid), updates);
};

export const getUsersByRole = async (role: 'admin' | 'editor' | 'client'): Promise<FirebaseUser[]> => {
  if (!db) throw new Error('Firebase not initialized');
  const q = query(collection(db, 'users'), where('role', '==', role));
  const usersSnapshot = await getDocs(q);
  return usersSnapshot.docs.map((doc) => doc.data() as FirebaseUser);
};
