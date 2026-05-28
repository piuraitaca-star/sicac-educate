import { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';

import * as authService from '@/services/auth.service';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, firstName: string, lastName: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const setup = (session: Session, load: boolean = false) => {
    setSession(session);
    setUser(session?.user ?? null);
    setLoading(load);
  }

  const setupAuthState = async () => {
    try {
      const suscription = authService.setupAuthState((__event, session) => setup(session));
      const userSession = await authService.getUserSession();

      setup(userSession);
      return () => suscription.unsubscribe();
    } catch (error) {
      throw error;
    }
  }

  useEffect(() => {
    setupAuthState();
  }, []);

  const signIn = async (email: string, password: string) => {
    const result = await authService.login(email, password);
    return result || { error: null };
  };
  
  const signUp = async (email: string, password: string, firstName: string, lastName: string) => {
    const result = await authService.register(email, password, firstName, lastName);
    return result || { error: null };
  };
  
  const signOut = async () => authService.signOut();

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      signIn,
      signUp,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
