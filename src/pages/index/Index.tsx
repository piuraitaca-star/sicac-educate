import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { GraduationCap, BookOpen, Users, TrendingUp, FileText, Loader2 } from "lucide-react";

import { getSquickStats } from '../panel-profesores/utils';

const Index = () => {
  const { user } = useAuth();
  const { role, loading } = useUserRole();
  const navigate = useNavigate();

  // useEffect(() => {
  //   navigateToPanelRole(role, loading)
  // }, [role, loading, navigateToPanelRole]);

  useEffect(() => {
    if (!loading) {
      if (role) {
        // Redirect based on user role
        if (role === 'gestion_academica') {
          navigate('/gestion-academica');
        } else if (role === 'profesor') {
          navigate('/panel-profesores');
        } else if (role === 'estudiante') {
          navigate('/panel-estudiante');
        }
      }
      // If no role found after loading, stay on this page and show message
    }
  }, [role, loading, navigate]);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Cargando panel de usuario...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // If no role found, show error message
  if (!role) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center max-w-md">
            <div className="bg-destructive/10 text-destructive p-4 rounded-lg mb-4">
              <h2 className="font-semibold text-lg mb-2">Error de configuración</h2>
              <p className="text-sm">
                Tu cuenta no tiene un rol asignado en el sistema. 
                Por favor contacta al administrador para que configure tu perfil.
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Usuario: {user?.email}
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const quickStats = getSquickStats(role);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Bienvenido/a al SICAC
          </h1>
          <p className="text-muted-foreground mt-2">
            Sistema Integral de Control Académico - Redirigiendo a su panel...
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {quickStats.map((stat, index) => (
            <Card key={index}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-primary flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Sistema de Control Académico
            </CardTitle>
            <CardDescription>
              Plataforma integral para la gestión educativa
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border border-border rounded-lg">
                  <h3 className="font-semibold text-foreground mb-2">Panel de Gestión Académica</h3>
                  <p className="text-sm text-muted-foreground">
                    Administración completa del sistema: gestión de estudiantes, matrículas e inscripciones.
                  </p>
                </div>
                <div className="p-4 border border-border rounded-lg">
                  <h3 className="font-semibold text-foreground mb-2">Panel de Profesores</h3>
                  <p className="text-sm text-muted-foreground">
                    Herramientas para registro de notas, control de asistencia y generación de reportes.
                  </p>
                </div>
              </div>
              
              <div className="text-center py-4">
                <div className="flex items-center justify-center gap-2 text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Redirigiendo a su panel correspondiente...</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Index;