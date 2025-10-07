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
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { FirebaseMessage } from '@/types/firebase';

export const sendMessage = async (
  groupId: string,
  senderId: string,
  messageText: string,
  messageType: 'text' | 'reel' = 'text'
): Promise<string> => {
  const messageRef = doc(collection(db, 'messages'));
  const messageData: Omit<FirebaseMessage, 'id'> = {
    groupId,
    senderId,
    messageText,
    messageType,
    timestamp: new Date(),
  };

  await setDoc(messageRef, messageData);
  return messageRef.id;
};

export const getGroupMessages = async (groupId: string): Promise<FirebaseMessage[]> => {
  const q = query(
    collection(db, 'messages'),
    where('groupId', '==', groupId),
    orderBy('timestamp', 'asc')
  );
  const messagesSnapshot = await getDocs(q);
  return messagesSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseMessage));
};

export const deleteMessage = async (messageId: string): Promise<void> => {
  await deleteDoc(doc(db, 'messages', messageId));
};

export const onMessagesChange = (
  groupId: string,
  callback: (messages: FirebaseMessage[]) => void
): (() => void) => {
  const q = query(
    collection(db, 'messages'),
    where('groupId', '==', groupId),
    orderBy('timestamp', 'asc')
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseMessage));
    callback(messages);
  });
};
