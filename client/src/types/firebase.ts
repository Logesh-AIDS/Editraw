export interface FirebaseUser {
  uid: string;
  name: string;
  email: string;
  role: 'admin' | 'editor' | 'client';
  profilePic?: string;
  bio?: string;
  phone?: string;
  createdAt: Date;
}

export interface FirebaseGroup {
  id: string;
  name: string;
  description: string;
  createdBy: string;
  members: string[];
  createdAt: Date;
}

export interface FirebaseMessage {
  id: string;
  groupId: string;
  senderId: string;
  messageText: string;
  messageType: 'text' | 'reel';
  timestamp: Date;
}

export interface FirebaseReel {
  id: string;
  uploaderId: string;
  groupId: string;
  videoURL: string;
  caption: string;
  timestamp: Date;
}
