import { Navigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useUserRole';
import { UserRole } from '@/models/types/enums';

interface RoleProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  redirectTo?: string;
}

const RoleProtectedRoute = ({ 
  children, 
  allowedRoles, 
  redirectTo = '/' 
}: RoleProtectedRouteProps) => {
  const { role, loading } = useUserRole();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Verificando permisos...</p>
        </div>
      </div>
    );
  }

  // Si el rol es admin, permitimos el acceso a todas las rutas protegidas localmente
  // ya que el backend validará los permisos en cada petición a la API.
  if (!role || (role !== 'admin' && !allowedRoles.includes(role))) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
};

export default RoleProtectedRoute;
