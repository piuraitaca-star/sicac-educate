import { createContext, useContext, useEffect, useState } from 'react';
import * as authService from '@/services/auth.service';

export interface SicacUser {
  id: string;
  email: string;
  role: string;
  permissions: string[];
}

export interface NavigationMenu {
  sidebar: any[];
  bottomNav: any[];
}

interface AuthContextType {
  user: SicacUser | null;
  navigation: NavigationMenu | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, firstName: string, lastName: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<SicacUser | null>(null);
  const [navigation, setNavigation] = useState<NavigationMenu | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = async () => {
    setLoading(true);
    const { data, error } = await authService.getUserProfile();
    
    if (!error && data) {
      setUser(data.user);
      setNavigation(data.navigation);
    } else {
      setUser(null);
      setNavigation(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUserProfile();
  }, []);

  const signIn = async (email: string, password: string) => {
    const result = await authService.login(email, password);
    if (!result.error) {
      await loadUserProfile(); // Recargamos el perfil después del login exitoso
    }
    return result || { error: null };
  };
  
  const signUp = async (email: string, password: string, firstName: string, lastName: string) => {
    return { error: new Error("Registro deshabilitado temporalmente") };
  };
  
  const signOut = async () => {
    setUser(null);
    setNavigation(null);
    await authService.signOut();
  };

  return (
    <AuthContext.Provider value={{
      user,
      navigation,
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
