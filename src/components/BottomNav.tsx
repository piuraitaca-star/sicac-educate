import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useUserRole } from "@/hooks/useUserRole";
import { useAuth } from "@/hooks/useAuth";
import { sidebarRoles as allMenuItems, SidebarRoleWithSubmenu } from "./Sidebar/sidebarRoles";
import { cn } from "@/lib/utils";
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
  const { user, signOut } = useAuth();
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

  const handleSubmenuItemClick = (url: string) => {
    setOpenSubmenu(null);
    navigate(url);
  };

  const isItemActive = (item: SidebarRoleWithSubmenu) => {
    if (item.submenu) {
      return item.submenu.some(sub => location.pathname === sub.url) || location.pathname === item.url;
    }
    return location.pathname === item.url || location.pathname.startsWith(item.url + '/');
  };
  
  // Filtrar menú según el rol
  const menuItems = allMenuItems.filter(item => item.roles.includes(role));
  
  // Mostrar solo los primeros 3 items en mobile + perfil
  const mobileMenuItems = menuItems.slice(0, 3);

  if (loading) return null;

  const getRoleLabel = () => {
    switch(role) {
      case 'gestion_academica': return 'Gestión Académica';
      case 'profesor': return 'Profesor';
      case 'estudiante': return 'Estudiante';
      default: return role;
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[9999] bg-background border-t border-border md:hidden shadow-lg">
      <div className="flex justify-around items-center h-16 px-2 max-w-full overflow-hidden">
        {mobileMenuItems.map((item) => {
          const isActive = isItemActive(item);
          
          // Si tiene submenu, mostrar un popover
          if (item.submenu && item.submenu.length > 0) {
            return (
              <Popover 
                key={item.title} 
                open={openSubmenu === item.title}
                onOpenChange={(open) => setOpenSubmenu(open ? item.title : null)}
              >
                <PopoverTrigger
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 rounded-lg transition-colors flex-1 min-w-0 outline-none",
                    isActive
                      ? "text-primary bg-primary/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  <div className="relative">
                    <item.icon className="h-5 w-5 flex-shrink-0" />
                    <ChevronUp className="h-3 w-3 absolute -top-1 -right-2 text-muted-foreground" />
                  </div>
                  <span className="text-xs font-medium text-ellipsis-2 w-full text-center">{item.title}</span>
                </PopoverTrigger>
                <PopoverContent 
                  side="top" 
                  align="center" 
                  className="w-56 p-2 mb-2 bg-background border border-border shadow-lg"
                >
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1 mb-1">
                    {item.title}
                  </div>
                  {/* Item principal */}
                  <button
                    onClick={() => handleSubmenuItemClick(item.url)}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                      location.pathname === item.url
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>Mi Panel</span>
                  </button>
                  {/* Subitems */}
                  {item.submenu.map((subItem) => (
                    <button
                      key={subItem.url}
                      onClick={() => handleSubmenuItemClick(subItem.url)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors",
                        location.pathname === subItem.url
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      <subItem.icon className="h-4 w-4" />
                      <span>{subItem.title}</span>
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
            );
          }
          
          // Sin submenu - NavLink normal
          return (
            <NavLink
              key={item.title}
              to={item.url}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 rounded-lg transition-colors flex-1 min-w-0",
                  isActive
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )
              }
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              <span className="text-xs font-medium text-ellipsis-2 w-full text-center">{item.title}</span>
            </NavLink>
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
