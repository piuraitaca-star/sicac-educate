import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ClipboardList, Calendar, BookOpen, CheckCircle, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import * as studentService from "@/services/students.service";
import { cn } from "@/lib/utils";
import { StudentEnrollment } from "@/models/interfaces/panel-estudiante";

const MisMatriculas = () => {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const loadEnrollments = async () => {
      if (!user) return;
      
      try {
        const data = await studentService.getStudentEnrollments(user.id);
        setEnrollments(data);
      } catch (error) {
        console.error("Error loading enrollments:", error);
      } finally {
        setLoading(false);
      }
    };

    loadEnrollments();
  }, [user]);

  const filteredEnrollments = useMemo(() => {
    if (!searchQuery.trim()) return enrollments;
    
    const query = searchQuery.toLowerCase();
    return enrollments.filter(enrollment => 
      enrollment.cicloAcademico.toLowerCase().includes(query) ||
      enrollment.año.toString().includes(query) ||
      `${enrollment.cicloAcademico}-${enrollment.año}`.toLowerCase().includes(query)
    );
  }, [enrollments, searchQuery]);

  const getEstadoBadge = (estado: string) => {
    const isActivo = estado === 'activo';
    return (
      <Badge className={cn(
        isActivo
          ? "bg-green-500/10 text-green-600 border-green-500/30"
          : "bg-muted text-muted-foreground"
      )}>
        {isActivo && <CheckCircle className="h-3 w-3 mr-1" />}
        {estado.charAt(0).toUpperCase() + estado.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Find current active enrollment
  const activeEnrollment = enrollments.find(e => e.estado === 'activo');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500 text-white">
          <ClipboardList className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Mis Matrículas</h1>
          <p className="text-muted-foreground">Historial y estado de tus procesos de matrícula</p>
        </div>
      </div>

      {/* Search Filter */}
      <Card>
        <CardContent className="pt-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Search className="h-3.5 w-3.5" />
              Buscar por período
            </Label>
            <Input
              placeholder="Ej: 2025-I, 2025..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Current Enrollment */}
      {activeEnrollment && !searchQuery && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-primary" />
                Matrícula Actual
              </CardTitle>
              {getEstadoBadge(activeEnrollment.estado)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Ciclo Académico</p>
                <p className="font-semibold text-lg">{activeEnrollment.cicloAcademico}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Año</p>
                <p className="font-semibold text-lg">{activeEnrollment.año}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Fecha de Matrícula</p>
                <p className="font-semibold">{formatDate(activeEnrollment.fechaMatricula)}</p>
              </div>
            </div>
            
            <div>
              <p className="text-sm text-muted-foreground mb-2">Cursos Matriculados</p>
              <div className="flex flex-wrap gap-2">
                {activeEnrollment.cursos.map((curso, idx) => (
                  <Badge key={idx} variant="outline" className="py-1">
                    <BookOpen className="h-3 w-3 mr-1" />
                    {curso}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enrollments History */}
      {filteredEnrollments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {enrollments.length === 0 ? "Sin matrículas registradas" : "Sin resultados"}
            </h3>
            <p className="text-muted-foreground">
              {enrollments.length === 0 
                ? "No tienes procesos de matrícula registrados."
                : "No se encontraron matrículas con el filtro aplicado."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {searchQuery ? `Resultados (${filteredEnrollments.length})` : "Historial de Matrículas"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredEnrollments.map((enrollment) => (
                <div 
                  key={enrollment.id}
                  className={cn(
                    "p-4 rounded-lg border",
                    enrollment.estado === 'activo' 
                      ? "border-primary/30 bg-primary/5" 
                      : "border-border"
                  )}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-semibold">{enrollment.cicloAcademico} - {enrollment.año}</p>
                        <p className="text-sm text-muted-foreground">
                          Matriculado el {formatDate(enrollment.fechaMatricula)}
                        </p>
                      </div>
                    </div>
                    {getEstadoBadge(enrollment.estado)}
                  </div>
                  
                  <div className="ml-13">
                    <p className="text-sm text-muted-foreground mb-2">
                      {enrollment.cursos.length} curso(s) matriculado(s)
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {enrollment.cursos.map((curso, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {curso}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MisMatriculas;
