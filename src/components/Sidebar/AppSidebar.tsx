import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

import {
  LogOut,
  ChevronRight,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { useTheme } from "@/hooks/useTheme";
import * as userService from "@/services/user.service";

import { sidebarRoles as allMenuItems, SidebarRoleWithSubmenu } from "./sidebarRoles";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const navigate = useNavigate();
  const { open, setOpen } = useSidebar();
  const { user, signOut } = useAuth();
  const { role, loading } = useUserRole();
  const { effectiveTheme } = useTheme();
  const [userData, setUserData] = useState({ nombre: '', apellido: '', avatarUrl: '' });
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);

  let currentPath = "/";
  try {
    const location = useLocation();
    currentPath = location.pathname;
  } catch (error) {
    console.warn("useLocation not available in Router context");
  }

  const isCollapsed = !open;
  const isActive = (path: string) => currentPath === path;
  const isSubmenuActive = (item: SidebarRoleWithSubmenu) => {
    if (item.submenu) {
      return item.submenu.some(sub => currentPath === sub.url);
    }
    return currentPath === item.url;
  };

  // Persist sidebar state in localStorage
  useEffect(() => {
    const saved = localStorage.getItem("sidebar:collapsed");
    if (saved !== null) {
      setOpen(saved !== "true");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("sidebar:collapsed", String(isCollapsed));
  }, [isCollapsed]);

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

  // Filtrar menú según el rol
  const menuItems = allMenuItems.filter(item => item.roles.includes(role));

  // Filtrar submenu según el rol
  const filterSubmenu = (item: SidebarRoleWithSubmenu) => {
    if (!item.submenu) return item.submenu;
    
    // Para reportes, filtrar según el rol
    if (item.url === '/reportes') {
      return item.submenu.filter(sub => {
        // Rendimiento académico solo para gestion_academica
        if (sub.url === '/reportes/rendimiento-academico') {
          return role === 'gestion_academica';
        }
        // Top estudiantes para todos
        return true;
      });
    }
    
    return item.submenu;
  };

  const renderMenuItem = (item: SidebarRoleWithSubmenu) => {
    const filteredSubmenu = filterSubmenu(item);
    const hasSubmenu = filteredSubmenu && filteredSubmenu.length > 0;
    const itemIsActive = isSubmenuActive(item);

    if (hasSubmenu) {
      return (
        <SidebarMenuItem key={item.title}>
          <Popover open={openSubmenu === item.title} onOpenChange={(open) => setOpenSubmenu(open ? item.title : null)}>
            <PopoverTrigger asChild>
              <button
                className={cn(
                  "flex items-center w-full rounded-md transition-all duration-200 bg-background text-foreground hover:bg-accent hover:text-accent-foreground px-3 py-2",
                  itemIsActive ? 'bg-primary font-medium shadow-sm text-white' : '',
                  isCollapsed ? 'flex-col items-center justify-center mx-auto' : 'gap-3'
                )}
                title={isCollapsed ? item.title : undefined}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!isCollapsed && (
                  <>
                    <span className="font-medium flex-1 text-left">{item.title}</span>
                    <ChevronRight className={cn(
                      "h-4 w-4 transition-transform",
                      openSubmenu === item.title && "rotate-90"
                    )} />
                  </>
                )}
              </button>
            </PopoverTrigger>
            <PopoverContent 
              side="right" 
              align="start" 
              sideOffset={8}
              className="w-56 p-2 bg-background border border-border shadow-lg z-50"
            >
              <div className="space-y-1">
                <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {item.title}
                </p>
                {filteredSubmenu.map((subItem) => (
                  <NavLink
                    key={subItem.url}
                    to={subItem.url}
                    onClick={() => setOpenSubmenu(null)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                      isActive(subItem.url)
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <subItem.icon className="h-4 w-4" />
                    <span>{subItem.title}</span>
                  </NavLink>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </SidebarMenuItem>
      );
    }

    return (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton asChild>
          <NavLink
            to={item.url}
            className={cn(
              "flex items-center rounded-md transition-all duration-200 bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
              isActive(item.url) ? 'bg-primary font-medium shadow-sm text-white' : '',
              isCollapsed ? 'flex-col items-center justify-center mx-auto' : 'gap-3'
            )}
            title={isCollapsed ? item.title : undefined}
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!isCollapsed && <span className="font-medium">{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar
      className={cn("transition-all duration-300")}
      collapsible="icon"
    >
      <SidebarHeader className="border-b border-border p-4">
        <div className="flex items-center justify-center">
          {!isCollapsed && (
            <img
              src={effectiveTheme === 'light' 
                ? "/lovable-uploads/logo-color.png"
                : "/lovable-uploads/logo-white.png" 
              }
              alt="Club Arte & Cultura Logo"
              className="h-10 w-auto"
            />
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          {!isCollapsed && <SidebarGroupLabel>Navegación</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu className={cn("space-y-2", isCollapsed && "items-center")}>
              {loading ? (
                <div className="flex items-center justify-center text-muted-foreground">
                  <p className="text-xs">Cargando...</p>
                </div>
              ) : (
                menuItems.map((item) => renderMenuItem(item))
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-4">
        {!isCollapsed ? (
          <div className="space-y-3">
            <button
              onClick={handleProfileClick}
              className="w-full text-left bg-background rounded-lg p-3 border border-border hover:bg-transparent hover:border-primary transition-all duration-200 cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 border-2 border-border transition-colors">
                  <AvatarImage src={userData.avatarUrl} alt={`${userData.nombre} ${userData.apellido}`} />
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                    {userData.nombre?.charAt(0)}{userData.apellido?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {userData.nombre} {userData.apellido}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user?.email}
                  </p>
                  <p className="text-xs font-medium">
                    {role === 'gestion_academica' 
                      ? 'Gestión Académica' 
                      : role === 'estudiante' 
                        ? 'Estudiante' 
                        : 'Profesor'}
                  </p>
                </div>
              </div>
            </button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              className="w-full justify-start bg-background text-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive border border-border transition-colors duration-200"
            >
              <LogOut className="h-4 w-4" />
              <span className="ml-2">Cerrar sesión</span>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={handleProfileClick}
              className="p-2 hover:bg-accent rounded-lg transition-colors"
              title="Mi Perfil"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={userData.avatarUrl} alt={`${userData.nombre} ${userData.apellido}`} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {userData.nombre?.charAt(0)}{userData.apellido?.charAt(0)}
                </AvatarFallback>
              </Avatar>
            </button>
            <button
              onClick={handleSignOut}
              className="p-2 hover:bg-destructive/10 rounded-lg transition-colors text-muted-foreground hover:text-destructive"
              title="Cerrar sesión"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
