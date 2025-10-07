import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { onAuthChange, signOut as firebaseSignOut } from '@/lib/firebaseAuth';
import { FirebaseUser } from '@/types/firebase';
import { useLocation } from 'wouter';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Set a timeout to stop loading after 5 seconds
    const timeoutId = setTimeout(() => {
      setLoading(false);
    }, 5000);

    const unsubscribe = onAuthChange((userData) => {
      clearTimeout(timeoutId);
      setUser(userData);
      setLoading(false);
    });

    return () => {
      clearTimeout(timeoutId);
      unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await firebaseSignOut();
    setUser(null);
    setLocation('/login');
  };

  const isAdmin = user?.email === 'logeshalavandhan@gmail.com';

  return (
    <AuthContext.Provider value={{ user, loading, signOut: handleSignOut, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
