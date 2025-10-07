import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  arrayUnion,
  arrayRemove,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { FirebaseGroup } from '@/types/firebase';

export const createGroup = async (
  name: string,
  description: string,
  createdBy: string
): Promise<string> => {
  const groupRef = doc(collection(db, 'groups'));
  const groupData: Omit<FirebaseGroup, 'id'> = {
    name,
    description,
    createdBy,
    members: [createdBy],
    createdAt: new Date(),
  };

  await setDoc(groupRef, groupData);
  return groupRef.id;
};

export const getGroup = async (groupId: string): Promise<FirebaseGroup | null> => {
  const groupDoc = await getDoc(doc(db, 'groups', groupId));
  if (!groupDoc.exists()) return null;

  return { id: groupDoc.id, ...groupDoc.data() } as FirebaseGroup;
};

export const getAllGroups = async (): Promise<FirebaseGroup[]> => {
  const groupsSnapshot = await getDocs(collection(db, 'groups'));
  return groupsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseGroup));
};

export const getUserGroups = async (userId: string): Promise<FirebaseGroup[]> => {
  const q = query(collection(db, 'groups'), where('members', 'array-contains', userId));
  const groupsSnapshot = await getDocs(q);
  return groupsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseGroup));
};

export const updateGroup = async (
  groupId: string,
  updates: Partial<Pick<FirebaseGroup, 'name' | 'description'>>
): Promise<void> => {
  await updateDoc(doc(db, 'groups', groupId), updates);
};

export const joinGroup = async (groupId: string, userId: string): Promise<void> => {
  await updateDoc(doc(db, 'groups', groupId), {
    members: arrayUnion(userId),
  });
};

export const leaveGroup = async (groupId: string, userId: string): Promise<void> => {
  await updateDoc(doc(db, 'groups', groupId), {
    members: arrayRemove(userId),
  });
};

export const removeMember = async (groupId: string, userId: string): Promise<void> => {
  await updateDoc(doc(db, 'groups', groupId), {
    members: arrayRemove(userId),
  });
};

export const deleteGroup = async (groupId: string): Promise<void> => {
  await deleteDoc(doc(db, 'groups', groupId));
};

export const onGroupsChange = (callback: (groups: FirebaseGroup[]) => void): (() => void) => {
  return onSnapshot(
    collection(db, 'groups'),
    (snapshot) => {
      const groups = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseGroup));
      callback(groups);
    },
    (error) => {
      console.error('Error listening to groups:', error);
      callback([]);
    }
  );
};

export const onGroupChange = (groupId: string, callback: (group: FirebaseGroup | null) => void): (() => void) => {
  return onSnapshot(
    doc(db, 'groups', groupId),
    (snapshot) => {
      if (snapshot.exists()) {
        callback({ id: snapshot.id, ...snapshot.data() } as FirebaseGroup);
      } else {
        callback(null);
      }
    },
    (error) => {
      console.error('Error listening to group:', error);
      callback(null);
    }
  );
};
