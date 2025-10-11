import {
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { FirebaseReel } from '@/types/firebase';

export const uploadReel = async (
  file: File,
  uploaderId: string,
  groupId: string,
  caption: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  if (!storage) throw new Error('Firebase Storage not initialized');
  if (!db) throw new Error('Firebase Firestore not initialized');
  
  const fileRef = ref(storage, `reels/${Date.now()}_${file.name}`);
  const uploadTask = uploadBytesResumable(fileRef, file);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress?.(progress);
      },
      (error) => {
        reject(error);
      },
      async () => {
        if (!db) {
          reject(new Error('Firebase Firestore not initialized'));
          return;
        }
        
        const videoURL = await getDownloadURL(uploadTask.snapshot.ref);
        const reelRef = doc(collection(db, 'reels'));
        const reelData: Omit<FirebaseReel, 'id'> = {
          uploaderId,
          groupId,
          videoURL,
          caption,
          timestamp: new Date(),
        };

        await setDoc(reelRef, reelData);
        resolve(reelRef.id);
      }
    );
  });
};

export const getGroupReels = async (groupId: string): Promise<FirebaseReel[]> => {
  if (!db) throw new Error('Firebase Firestore not initialized');
  
  const q = query(
    collection(db, 'reels'),
    where('groupId', '==', groupId),
    orderBy('timestamp', 'desc')
  );
  const reelsSnapshot = await getDocs(q);
  return reelsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseReel));
};

export const getAllReels = async (): Promise<FirebaseReel[]> => {
  if (!db) throw new Error('Firebase Firestore not initialized');
  
  const q = query(collection(db, 'reels'), orderBy('timestamp', 'desc'));
  const reelsSnapshot = await getDocs(q);
  return reelsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseReel));
};

export const deleteReel = async (reelId: string, videoURL: string): Promise<void> => {
  if (!db) throw new Error('Firebase Firestore not initialized');
  if (!storage) throw new Error('Firebase Storage not initialized');
  
  await deleteDoc(doc(db, 'reels', reelId));
  
  try {
    const pathMatch = videoURL.match(/\/o\/(.+?)\?/);
    if (pathMatch) {
      const filePath = decodeURIComponent(pathMatch[1]);
      const videoRef = ref(storage, filePath);
      await deleteObject(videoRef);
    }
  } catch (error) {
    console.error('Error deleting video file:', error);
  }
};

export const onReelsChange = (
  groupId: string,
  callback: (reels: FirebaseReel[]) => void
): (() => void) => {
  if (!db) throw new Error('Firebase Firestore not initialized');
  
  const q = query(
    collection(db, 'reels'),
    where('groupId', '==', groupId),
    orderBy('timestamp', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const reels = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseReel));
    callback(reels);
  });
};
