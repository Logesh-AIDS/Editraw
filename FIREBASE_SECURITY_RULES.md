# Firebase Security Rules for EditRaw

## IMPORTANT: These security rules MUST be configured in your Firebase Console

The application requires proper Firestore Security Rules to enforce role-based access control. Without these rules, any authenticated user could perform admin-only actions.

### How to Apply These Rules:

1. Go to Firebase Console (console.firebase.google.com)
2. Select your project
3. Navigate to Firestore Database → Rules
4. Copy and paste the rules below
5. Click "Publish"

---

## Firestore Security Rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Helper function to check if user is admin
    function isAdmin() {
      return request.auth.token.email == 'logeshalavandhan@gmail.com';
    }
    
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Users collection
    match /users/{userId} {
      // Users can read and write their own document
      allow read, write: if isAuthenticated() && request.auth.uid == userId;
      // Admin can read all user documents
      allow read: if isAdmin();
    }
    
    // Groups collection
    match /groups/{groupId} {
      // Anyone authenticated can read groups
      allow read: if isAuthenticated();
      // Only admin can create, update, or delete groups
      allow create, update, delete: if isAdmin();
    }
    
    // Messages collection
    match /messages/{messageId} {
      // Anyone authenticated can read messages
      allow read: if isAuthenticated();
      // Authenticated users can create messages
      allow create: if isAuthenticated() && 
                      request.resource.data.senderId == request.auth.uid;
      // Only admin can delete any message
      allow delete: if isAdmin();
      // Users can update their own messages
      allow update: if isAuthenticated() && 
                       resource.data.senderId == request.auth.uid;
    }
    
    // Reels collection
    match /reels/{reelId} {
      // Anyone can read reels (even unauthenticated for public feed)
      allow read: if true;
      // Authenticated users can create reels
      allow create: if isAuthenticated() && 
                      request.resource.data.uploaderId == request.auth.uid;
      // Only admin can delete reels
      allow delete: if isAdmin();
      // Users can update their own reels
      allow update: if isAuthenticated() && 
                       resource.data.uploaderId == request.auth.uid;
    }
  }
}
```

---

## Firebase Storage Security Rules

Also configure Storage Rules for video uploads:

1. Go to Firebase Console → Storage → Rules
2. Copy and paste the rules below
3. Click "Publish"

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Helper function to check if user is admin
    function isAdmin() {
      return request.auth.token.email == 'logeshalavandhan@gmail.com';
    }
    
    // Reels storage
    match /reels/{allPaths=**} {
      // Anyone can read reel videos
      allow read: if true;
      // Only authenticated users can upload
      allow create: if request.auth != null;
      // Only admin can delete reel videos
      allow delete: if isAdmin();
    }
  }
}
```

---

## Important Notes

1. **Admin Email**: The admin email is hardcoded as `logeshalavandhan@gmail.com`. This user will have full control over:
   - Creating/editing/deleting groups
   - Removing members from groups
   - Deleting any messages
   - Deleting any reels
   - Viewing full personal details of all users

2. **Security**: These rules enforce server-side security. Even if someone modifies the frontend code, they cannot bypass these restrictions.

3. **Testing**: After applying these rules, test with different user roles to ensure:
   - Non-admin users cannot create/delete groups
   - Non-admin users cannot delete other users' messages
   - Non-admin users cannot remove members from groups
   - Non-admin users cannot delete other users' reels

4. **Role Assignment**: Currently, the only admin is determined by the email address. If you need to add more admins, update the security rules accordingly.

---

## Verification Checklist

After applying the security rules, verify:

- ✅ Admin can create groups
- ✅ Non-admin cannot create groups
- ✅ Admin can delete any message
- ✅ Non-admin can only delete their own messages
- ✅ Admin can remove members from groups
- ✅ Non-admin cannot remove members
- ✅ Admin can view all user details
- ✅ Non-admin can only see limited user info
- ✅ Anyone can upload reels
- ✅ Only admin can delete any reel
- ✅ Users can only edit/delete their own reels
