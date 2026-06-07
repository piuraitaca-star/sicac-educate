import { SidebarRole } from "@/models/interfaces/sidebar-roles";

import { 
  FileText,
  GraduationCap,
  Users,
  BookOpen,
  ClipboardList,
  Map,
  BarChart3,
  TrendingUp,
  Trophy,
  School,
  UserCircle,
  BookMarked,
  Settings,
  Calendar
} from "lucide-react";

export interface SubMenuItem {
  title: string;
  url: string;
  icon: React.ComponentType<any>;
}

export interface SidebarRoleWithSubmenu extends SidebarRole {
  submenu?: SubMenuItem[];
}

export const sidebarRoles: SidebarRoleWithSubmenu[] = [
  // Gestión Académica
  {
    title: "Panel de gestión",
    url: "/gestion-academica",
    icon: School,
    roles: ["gestion_academica"]
  },
  
  // Profesores
  {
    title: "Panel de profesores",
    url: "/panel-profesores",
    icon: Users,
    roles: ["profesor"]
  },
  
  // Estudiantes
  {
    title: "Panel de estudiantes",
    url: "/panel-estudiante",
    icon: BookMarked,
    roles: ["estudiante"],
    submenu: [
      {
        title: "Mis Notas",
        url: "/panel-estudiante/notas",
        icon: FileText
      },
      {
        title: "Mis Cursos",
        url: "/panel-estudiante/cursos",
        icon: BookOpen
      },
      {
        title: "Mis Matrículas",
        url: "/panel-estudiante/matriculas",
        icon: ClipboardList
      },
      {
        title: "Malla Curricular",
        url: "/panel-estudiante/malla",
        icon: Map
      }
    ]
  },
  // Reportes - con submenu
  {
    title: "Reportes",
    url: "/reportes",
    icon: BarChart3,
    roles: ["gestion_academica"],
    submenu: [
      {
        title: "Rendimiento Académico",
        url: "/reportes/rendimiento-academico",
        icon: TrendingUp
      },
      {
        title: "Top Estudiantes",
        url: "/reportes/top-estudiantes",
        icon: Trophy
      }
    ]
  },
]
