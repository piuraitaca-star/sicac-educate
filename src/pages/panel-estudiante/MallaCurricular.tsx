import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Map, CheckCircle, XCircle, Clock, Circle, Search, Filter, Star, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import * as studentService from "@/services/students.service";
import { cn } from "@/lib/utils";
import { CurriculumCourse } from "@/models/interfaces/panel-estudiante";


type EstadoFilter = "all" | "sobresaliente" | "aprobado" | "en_proceso" | "desaprobado" | "cursando" | "pendiente";

const MallaCurricular = () => {
  const { user } = useAuth();
  const [curriculum, setCurriculum] = useState<CurriculumCourse[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>("all");
  const [cicloFilter, setCicloFilter] = useState("all");

  useEffect(() => {
    const loadCurriculum = async () => {
      if (!user) return;
      
      try {
        const data = await studentService.getStudentCurriculum(user.id);
        setCurriculum(data);
      } catch (error) {
        console.error("Error loading curriculum:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCurriculum();
  }, [user]);

  // Get unique ciclos for filter
  const availableCiclos = useMemo(() => {
    const ciclos = new Set(curriculum.map(c => c.ciclo || 'Sin Período'));
    return Array.from(ciclos).sort();
  }, [curriculum]);

  // Filter courses
  const filteredCurriculum = useMemo(() => {
    return curriculum.filter(course => {
      // Search filter
      const query = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || 
        course.nombre.toLowerCase().includes(query) ||
        course.codigo.toLowerCase().includes(query);

      // Estado filter
      const matchesEstado = estadoFilter === "all" || course.estado === estadoFilter;

      // Ciclo filter
      const courseCiclo = course.ciclo || 'Sin Período';
      const matchesCiclo = cicloFilter === "all" || courseCiclo === cicloFilter;

      return matchesSearch && matchesEstado && matchesCiclo;
    });
  }, [curriculum, searchQuery, estadoFilter, cicloFilter]);

  // Group filtered courses by ciclo
  const coursesByCiclo = useMemo(() => {
    const groups: Record<string, CurriculumCourse[]> = {};
    
    filteredCurriculum.forEach(course => {
      const ciclo = course.ciclo || 'Sin Período';
      if (!groups[ciclo]) groups[ciclo] = [];
      groups[ciclo].push(course);
    });

    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredCurriculum]);

  // Calculate progress stats (from all curriculum, not filtered)
  const stats = useMemo(() => {
    const total = curriculum.length;
    const sobresalientes = curriculum.filter(c => c.estado === 'sobresaliente').length;
    const aprobados = curriculum.filter(c => c.estado === 'aprobado').length;
    const enProceso = curriculum.filter(c => c.estado === 'en_proceso').length;
    const desaprobados = curriculum.filter(c => c.estado === 'desaprobado').length;
    const cursando = curriculum.filter(c => c.estado === 'cursando').length;
    const pendientes = curriculum.filter(c => c.estado === 'pendiente').length;
    // Sobresaliente y aprobado cuentan como completados
    const completados = sobresalientes + aprobados;
    const progreso = total > 0 ? (completados / total) * 100 : 0;

    return { total, sobresalientes, aprobados, enProceso, desaprobados, cursando, pendientes, progreso };
  }, [curriculum]);

  const getEstadoIcon = (estado: string) => {
    switch (estado) {
      case 'sobresaliente':
        return <Star className="h-4 w-4 text-lime-500" />;
      case 'aprobado':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'en_proceso':
        return <AlertCircle className="h-4 w-4 text-orange-500" />;
      case 'desaprobado':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'cursando':
        return <Clock className="h-4 w-4 text-amber-500" />;
      default:
        return <Circle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getEstadoClass = (estado: string) => {
    switch (estado) {
      case 'sobresaliente':
        return "border-lime-500/30 bg-lime-500/5";
      case 'aprobado':
        return "border-green-500/30 bg-green-500/5";
      case 'en_proceso':
        return "border-orange-500/30 bg-orange-500/5";
      case 'desaprobado':
        return "border-red-500/30 bg-red-500/5";
      case 'cursando':
        return "border-amber-500/30 bg-amber-500/5";
      default:
        return "border-border";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500 text-white">
          <Map className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Malla Curricular</h1>
          <p className="text-muted-foreground">Tu plan de estudios y progreso académico</p>
        </div>
      </div>

      {/* Progress Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Progreso General</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-muted-foreground">Avance académico</span>
                <span className="font-semibold">{stats.progreso.toFixed(0)}%</span>
              </div>
              <Progress value={stats.progreso} className="h-3" />
            </div>
            
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 pt-2">
              <div className="text-center p-3 rounded-lg bg-lime-500/10">
                <p className="text-2xl font-bold text-lime-600">{stats.sobresalientes}</p>
                <p className="text-xs text-muted-foreground">Sobresalientes</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-500/10">
                <p className="text-2xl font-bold text-green-600">{stats.aprobados}</p>
                <p className="text-xs text-muted-foreground">Aprobados</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-orange-500/10">
                <p className="text-2xl font-bold text-orange-600">{stats.enProceso}</p>
                <p className="text-xs text-muted-foreground">En Proceso</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-amber-500/10">
                <p className="text-2xl font-bold text-amber-600">{stats.cursando}</p>
                <p className="text-xs text-muted-foreground">En curso</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-red-500/10">
                <p className="text-2xl font-bold text-red-600">{stats.desaprobados}</p>
                <p className="text-xs text-muted-foreground">Desaprobados</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted">
                <p className="text-2xl font-bold text-muted-foreground">{stats.pendientes}</p>
                <p className="text-xs text-muted-foreground">Pendientes</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Search */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Search className="h-3.5 w-3.5" />
                Buscar curso
              </Label>
              <Input
                placeholder="Nombre o código..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Estado Filter */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" />
                Estado
              </Label>
              <Select value={estadoFilter} onValueChange={(v) => setEstadoFilter(v as EstadoFilter)}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="sobresaliente">Sobresaliente</SelectItem>
                  <SelectItem value="aprobado">Aprobado</SelectItem>
                  <SelectItem value="en_proceso">En Proceso</SelectItem>
                  <SelectItem value="cursando">En curso</SelectItem>
                  <SelectItem value="desaprobado">Desaprobado</SelectItem>
                  <SelectItem value="pendiente">Pendiente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Ciclo Filter */}
            <div className="space-y-2">
              <Label>Período</Label>
              <Select value={cicloFilter} onValueChange={setCicloFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los períodos</SelectItem>
                  {availableCiclos.map((ciclo) => (
                    <SelectItem key={ciclo} value={ciclo}>
                      {ciclo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-lime-500" />
          <span>Sobresaliente</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span>Aprobado</span>
        </div>
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-orange-500" />
          <span>En Proceso</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-amber-500" />
          <span>En Curso</span>
        </div>
        <div className="flex items-center gap-2">
          <XCircle className="h-4 w-4 text-red-500" />
          <span>Desaprobado</span>
        </div>
        <div className="flex items-center gap-2">
          <Circle className="h-4 w-4 text-muted-foreground" />
          <span>Pendiente</span>
        </div>
      </div>

      {/* Curriculum by Ciclo */}
      {filteredCurriculum.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Map className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              {curriculum.length === 0 ? "Sin cursos en la malla" : "Sin resultados"}
            </h3>
            <p className="text-muted-foreground">
              {curriculum.length === 0 
                ? "No hay cursos registrados en la malla curricular."
                : "No se encontraron cursos con los filtros aplicados."
              }
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {coursesByCiclo.map(([ciclo, courses]) => (
            <Card key={ciclo}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>{ciclo}</span>
                  <Badge variant="outline">
                    {courses.filter(c => c.estado === 'aprobado' || c.estado === 'sobresaliente').length}/{courses.length} completados
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className={cn(
                        "p-3 rounded-lg border transition-colors",
                        getEstadoClass(course.estado)
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{course.nombre}</p>
                          <p className="text-xs text-muted-foreground">{course.codigo}</p>
                        </div>
                        {getEstadoIcon(course.estado)}
                      </div>
                      {course.estado !== 'pendiente' && course.estado !== 'cursando' && (
                        <div className="mt-2 pt-2 border-t">
                          <span className={cn(
                            "text-sm font-semibold",
                            course.estado === 'sobresaliente' && "text-lime-600",
                            course.estado === 'aprobado' && "text-green-600",
                            course.estado === 'en_proceso' && "text-orange-600",
                            course.estado === 'desaprobado' && "text-red-600"
                          )}>
                            {course.estado === 'sobresaliente' && "Sobresaliente"}
                            {course.estado === 'aprobado' && "Aprobado"}
                            {course.estado === 'en_proceso' && "En proceso"}
                            {course.estado === 'desaprobado' && "Desaprobado"}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MallaCurricular;
