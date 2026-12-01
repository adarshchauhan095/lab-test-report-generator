import React, { createContext, useContext, useEffect, useState } from 'react';
import type { UserProfile } from '@/types/domain';
import { platformService } from '@/services/platformService';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshUser: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    platformService.init().finally(() => {
      const unsub = platformService.subscribeAuth((profile) => {
        if (active) {
          setUser(profile);
          setLoading(false);
        }
      });
      return unsub;
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshUser = async () => {
    const current = await platformService.getCurrentUser();
    setUser(current);
  };

  const signOut = async () => {
    await platformService.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
