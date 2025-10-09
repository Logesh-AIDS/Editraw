export interface FirebaseUser {
  uid: string;
  name: string;
  email: string;
  role: 'admin' | 'editor' | 'client';
  profilePic?: string;
  bio?: string;
  phone?: string;
  anonymousName?: string;
  firstName?: string;
  lastName?: string;
  editorProfile?: {
    title?: string;
    bio?: string;
    specialties?: string[];
    portfolioUrls?: string[];
    rating?: number;
    totalProjects?: number;
    completionRate?: number;
  };
  clientProfile?: {
    editPreferences?: string;
    editorTypeNeeded?: string;
  };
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
