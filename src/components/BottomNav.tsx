import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/hooks/useAuth";
import { sidebarRoles as allMenuItems, SidebarRoleWithSubmenu } from "./Sidebar/sidebarRoles";
import { cn } from "@/lib/utils";
import { getIcon } from "@/components/IconRegistry";
import { User, LogOut, ChevronUp } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import * as userService from "@/services/user.service";

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { role, loading } = useUserRole();
  const { navigation, user, signOut } = useAuth();
  const [userData, setUserData] = useState({ nombre: '', apellido: '', avatarUrl: '' });
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  
  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    try {
      const { user: userInfo } = await userService.getUserInfo(user.id);
      const userInfoWithProfile = userInfo as any;
      
      setUserData({
        nombre: userInfoWithProfile?.nombre || '',
        apellido: userInfoWithProfile?.apellido || '',
        avatarUrl: userInfoWithProfile?.avatar_url || '',
      });
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const handleProfileClick = () => {
    navigate('/perfil');
  };

  if (loading) return null;

  const getRoleLabel = () => {
    switch(role) {
      case 'gestion_academica': return 'Gestión Académica';
      case 'profesor': return 'Profesor';
      case 'estudiante': return 'Estudiante';
      default: return role;
    }
  };

  const navItems = navigation?.bottomNav || [];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[9999] bg-background border-t border-border md:hidden shadow-lg">
      <div className="flex justify-around items-center h-16 px-2 max-w-full overflow-hidden">
        {navItems.map((item: any) => {
          const isActive = location.pathname === item.url || location.pathname.startsWith(`${item.url}/`);
          const IconComponent = getIcon(item.icon);
          return (
            <button
              key={item.key}
              onClick={() => navigate(item.url)}
              className={cn(
                "flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors duration-200",
                isActive 
                  ? "text-primary" 
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <IconComponent 
                className={cn(
                  "h-5 w-5 transition-all duration-200",
                  isActive && "scale-110"
                )} 
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span className={cn(
                "text-[10px] font-medium transition-all duration-200",
                isActive && "font-semibold"
              )}>
                {item.title}
              </span>
            </button>
          );
        })}
        
        {/* Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 rounded-lg transition-colors flex-1 min-w-0 text-muted-foreground hover:text-foreground hover:bg-accent outline-none">
            <Avatar className="h-5 w-5">
              <AvatarImage src={userData.avatarUrl} alt={`${userData.nombre} ${userData.apellido}`} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {userData.nombre?.charAt(0)}{userData.apellido?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-ellipsis-2 w-full text-center">Perfil</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mb-2 bg-background z-50">
            <div className="px-3 py-3 border-b border-border">
              <p className="font-medium text-sm text-foreground">{userData.nombre} {userData.apellido}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              <p className="text-xs font-medium text-primary mt-1">
                {getRoleLabel()}
              </p>
            </div>
            <DropdownMenuItem onClick={handleProfileClick} className="cursor-pointer mt-1">
              <User className="h-4 w-4 mr-2" />
              Mi Perfil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive">
              <LogOut className="h-4 w-4 mr-2" />
              Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
