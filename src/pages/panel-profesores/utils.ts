import {
  GraduationCap,
  TrendingUp,
  Users
} from "lucide-react";

import { UserRole } from "@/models/types/enums";

export function getSquickStats(role: UserRole) {
  const quickStats = [
    {
      title: "Sistema SICAC",
      value: "Activo",
      icon: GraduationCap,
      description: "Sistema de Control Académico"
    },
    {
      title: "Mi Rol",
      value: role === 'gestion_academica' ? 'Gestión' : role === 'estudiante' ? 'Estudiante' : 'Profesor',
      icon: Users,
      description: "Rol asignado en el sistema"
    },
    {
      title: "Estado",
      value: "En línea",
      icon: TrendingUp,
      description: "Conectado al sistema"
    }
  ];
  return quickStats;
}

// Helper to get navigation path based on role
export function getNavigationPath(role: UserRole): string {
  const paths: Record<UserRole, string> = {
    gestion_academica: "/gestion-academica",
    profesor: "/panel-profesores",
    estudiante: "/panel-estudiante"
  };
  return paths[role] || "/";
}
