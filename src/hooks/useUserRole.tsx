import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import supabase from '@/integrations/supabase/client';
import { UserRole } from '@/models/types/enums';

export type NavigateRoles = { role: UserRole, path: string }

export function useUserRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUserRole() {
      if (!user) {
        setRole(null);
        setLoading(false);
        return;
      }

      try {
        // Use the secure RPC function to get user role (avoids RLS recursion)
        const { data: roleData, error: rpcError } = await supabase
          .rpc('get_user_role_v2', { user_uuid: user.id });

        if (!rpcError && roleData) {
          setRole(roleData as UserRole);
          setLoading(false);
          return;
        }

        // Fallback: try direct query to user_roles
        const { data: userRoleData, error: userRoleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        if (!userRoleError && userRoleData) {
          setRole(userRoleData.role as UserRole);
          setLoading(false);
          return;
        }

        // Final fallback to usuarios table for backwards compatibility
        const { data: usuarioData, error: usuarioError } = await supabase
          .from('usuarios')
          .select('rol')
          .eq('user_id', user.id)
          .single();

        if (!usuarioError && usuarioData) {
          setRole(usuarioData.rol as UserRole);
        } else {
          console.error('Could not fetch user role from any source');
          setRole(null);
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
        setRole(null);
      }
      
      setLoading(false);
    }
    
    fetchUserRole();
  }, [user]);
  
  return { role, loading };
}