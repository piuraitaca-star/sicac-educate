import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  GraduationCap, 
  BookOpen, 
  CheckCircle, 
  Calendar,
  TrendingUp
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import * as studentService from "@/services/students.service";
import { cn, getStudentStatusClass } from "@/lib/utils";
import { StudentDashboardData } from "@/models/interfaces/panel-estudiante";

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      
      try {
        const data = await studentService.getStudentDashboardData(user.id);
        setDashboardData(data);
      } catch (error) {
        console.error("Error loading dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <GraduationCap className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Cuenta no vinculada</h3>
          <p className="text-muted-foreground">
            Tu cuenta de usuario no está vinculada a un registro de estudiante.
            Por favor contacta a Gestión Académica.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Convert average to status text
  const getEstadoFromAverage = (promedio: number): string => {
    if (promedio >= 16) return "Sobresaliente";
    if (promedio >= 14) return "Aprobado";
    if (promedio >= 11) return "En proceso";
    return "Desaprobado";
  };

  const getEstadoColorClass = (promedio: number): { color: string; bgColor: string } => {
    if (promedio >= 16) return { color: "text-purple-500", bgColor: "bg-purple-500/10" };
    if (promedio >= 14) return { color: "text-green-500", bgColor: "bg-green-500/10" };
    if (promedio >= 11) return { color: "text-amber-500", bgColor: "bg-amber-500/10" };
    return { color: "text-red-500", bgColor: "bg-red-500/10" };
  };

  const estadoPromedio = getEstadoFromAverage(dashboardData.promedioGeneral);
  const estadoColors = getEstadoColorClass(dashboardData.promedioGeneral);

  const stats = [
    {
      title: "Promedio General",
      value: estadoPromedio,
      icon: TrendingUp,
      color: estadoColors.color,
      bgColor: estadoColors.bgColor
    },
    {
      title: "Cursos Actuales",
      value: dashboardData.cursosActuales.toString(),
      icon: BookOpen,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    {
      title: "Cursos Aprobados",
      value: dashboardData.cursosAprobados.toString(),
      icon: CheckCircle,
      color: "text-green-500",
      bgColor: "bg-green-500/10"
    },
    {
      title: "Asistencia",
      value: `${dashboardData.porcentajeAsistencia.toFixed(0)}%`,
      icon: Calendar,
      color: "text-amber-500",
      bgColor: "bg-amber-500/10"
    }
  ];
  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <Card>
        <CardContent className="py-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <GraduationCap className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                ¡Bienvenido, {dashboardData.nombre}!
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-muted-foreground">
                  {dashboardData.nombre} {dashboardData.apellido}
                </p>
                <Badge className={cn("capitalize", getStudentStatusClass(dashboardData.estado as any))}>
                  {dashboardData.estado}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg", stat.bgColor)}>
                  <stat.icon className={cn("h-5 w-5", stat.color)} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.title}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Acciones rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <a 
              href="/panel-estudiante/notas" 
              className="flex flex-col items-center p-4 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            >
              <TrendingUp className="h-6 w-6 text-primary mb-2" />
              <span className="text-sm font-medium">Ver Notas</span>
            </a>
            <a 
              href="/panel-estudiante/cursos" 
              className="flex flex-col items-center p-4 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            >
              <BookOpen className="h-6 w-6 text-blue-500 mb-2" />
              <span className="text-sm font-medium">Mis Cursos</span>
            </a>
            <a 
              href="/panel-estudiante/matriculas" 
              className="flex flex-col items-center p-4 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            >
              <Calendar className="h-6 w-6 text-amber-500 mb-2" />
              <span className="text-sm font-medium">Matrículas</span>
            </a>
            <a 
              href="/panel-estudiante/malla" 
              className="flex flex-col items-center p-4 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
            >
              <CheckCircle className="h-6 w-6 text-green-500 mb-2" />
              <span className="text-sm font-medium">Malla Curricular</span>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
