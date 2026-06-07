import { useAuth } from './useAuth';
import { UserRole } from '@/models/types/enums';

export type NavigateRoles = { role: UserRole, path: string }

export function useUserRole() {
  const { user, loading } = useAuth();
  
  // Como el backend ya resuelve el rol de forma segura usando SQL,
  // ya no necesitamos hacer 3 consultas de fallback como antes.
  // Simplemente tomamos el rol que viene en el perfil del usuario.
  
  const role = user ? (user.role as UserRole) : null;
  
  return { role, loading };
}