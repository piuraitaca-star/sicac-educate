import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, CheckCircle, XCircle, Clock, Search, Filter, UserRoundX, CalendarClock, Circle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import * as studentService from "@/services/students.service";
import { cn } from "@/lib/utils";
import { StudentCourse, PendingCourse } from "@/models/interfaces/panel-estudiante";
import { GradeCondition } from "@/models/types/enums";

type GradeFilter = "all" | "above" | "below";

const MisCursos = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<StudentCourse[]>([]);
  const [pendingCourses, setPendingCourses] = useState<PendingCourse[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters for enrolled courses
  const [searchQuery, setSearchQuery] = useState("");
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>("all");
  const [gradeThreshold, setGradeThreshold] = useState("11");

  // Filters for pending courses
  const [pendingSearchQuery, setPendingSearchQuery] = useState("");
  const [pendingCycleFilter, setPendingCycleFilter] = useState("all");

  useEffect(() => {
    const loadCourses = async () => {
      if (!user) return;
      
      try {
        const [enrolledData, pendingData] = await Promise.all([
          studentService.getStudentCourses(user.id),
          studentService.getStudentPendingCourses(user.id)
        ]);
        setCourses(enrolledData);
        setPendingCourses(pendingData);
      } catch (error) {
        console.error("Error loading courses:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCourses();
  }, [user]);

  // Get unique cycles from pending courses
  const pendingCycles = useMemo(() => {
    const cycles = new Set(pendingCourses.map(c => c.ciclo).filter(Boolean));
    return Array.from(cycles).sort();
  }, [pendingCourses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || 
        course.nombre.toLowerCase().includes(searchLower) ||
        course.codigo.toLowerCase().includes(searchLower);

      let matchesGrade = true;
      const threshold = parseFloat(gradeThreshold);
      if (gradeFilter === "above" && course.notaFinal !== null) {
        matchesGrade = course.notaFinal >= threshold;
      } else if (gradeFilter === "below" && course.notaFinal !== null) {
        matchesGrade = course.notaFinal < threshold;
      } else if (gradeFilter !== "all" && course.notaFinal === null) {
        matchesGrade = false;
      }

      return matchesSearch && matchesGrade;
    });
  }, [courses, searchQuery, gradeFilter, gradeThreshold]);

  const filteredPendingCourses = useMemo(() => {
    return pendingCourses.filter((course) => {
      const searchLower = pendingSearchQuery.toLowerCase();
      const matchesSearch = !pendingSearchQuery || 
        course.nombre.toLowerCase().includes(searchLower) ||
        course.codigo.toLowerCase().includes(searchLower);

      const matchesCycle = pendingCycleFilter === "all" || course.ciclo === pendingCycleFilter;

      return matchesSearch && matchesCycle;
    });
  }, [pendingCourses, pendingSearchQuery, pendingCycleFilter]);

  const getEstadoBadge = (condicion: GradeCondition | null) => {
    if (condicion === 'aprobado') {
      return (
        <Badge className={cn(
          "bg-green-500/10 text-green-600 border-green-500/30",
          "hover:bg-green-600/10 hover:text-green-700 hover:border-green-600/30"
        )}>
          <CheckCircle className="h-3 w-3 mr-1" />
          Aprobado
        </Badge>
      );
    }
    if (condicion === 'desaprobado') {
      return (
        <Badge className={cn(
          "bg-red-500/10 text-red-600 border-red-500/30",
          "hover:bg-red-600/10 hover:text-red-700 hover:border-red-600/30"
        )}>
          <XCircle className="h-3 w-3 mr-1" />
          Desaprobado
        </Badge>
      );
    }
    if (condicion === "retirado") {
      return (
        <Badge className={cn(
          "bg-gray-500/10 text-gray-600 border-gray-500/30",
          "hover:bg-gray-600/10 hover:text-gray-700 hover:border-gray-600/30"
        )}>
          <UserRoundX className="h-3 w-3 mr-1" />
          Retirado
        </Badge>
      );
    }
    return (
      <Badge className={cn(
        "bg-amber-500/10 border-amber-500/30 text-amber-600",
        "hover:bg-amber-600/10 hover:text-amber-600 hover:border-amber-600/30"
      )}>
        <Clock className="h-3 w-3 mr-1" />
        En curso
      </Badge>
    );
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
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500 text-white">
          <BookOpen className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Mis Cursos</h1>
          <p className="text-muted-foreground">Cursos matriculados y pendientes</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="enrolled" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="enrolled" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Matriculados ({courses.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <Circle className="h-4 w-4" />
            Pendientes ({pendingCourses.length})
          </TabsTrigger>
        </TabsList>

        {/* Enrolled Courses Tab */}
        <TabsContent value="enrolled" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    <Search className="h-3.5 w-3.5" />
                    Buscar curso
                  </Label>
                  <Input
                    placeholder="Nombre o código del curso..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    <Filter className="h-3.5 w-3.5" />
                    Filtrar por nota
                  </Label>
                  <Select value={gradeFilter} onValueChange={(v) => setGradeFilter(v as GradeFilter)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los cursos</SelectItem>
                      <SelectItem value="above">Nota mayor o igual a</SelectItem>
                      <SelectItem value="below">Nota menor a</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {gradeFilter !== "all" && (
                  <div className="space-y-2">
                    <Label>Umbral de nota</Label>
                    <Input
                      type="number"
                      min="0"
                      max="20"
                      step="0.5"
                      value={gradeThreshold}
                      onChange={(e) => setGradeThreshold(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Enrolled Courses Grid */}
          {filteredCourses.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {courses.length === 0 ? "Sin cursos registrados" : "Sin resultados"}
                </h3>
                <p className="text-muted-foreground">
                  {courses.length === 0 
                    ? "No tienes cursos matriculados actualmente."
                    : "No se encontraron cursos con los filtros aplicados."
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCourses.map((course) => (
                <Card key={course.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">{course.nombre}</h3>
                        <p className="text-sm text-muted-foreground">{course.codigo}</p>
                      </div>
                      {getEstadoBadge(course.condicion)}
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Período</span>
                        <Badge variant="outline">
                          <CalendarClock className="h-3 w-3 mr-1" />
                          {course.ciclo || "N/A"}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Profesor</span>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {course.profesorNombre.charAt(0)}{course.profesorApellido.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium">
                            {course.profesorNombre} {course.profesorApellido}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t">
                        <span className="text-sm text-muted-foreground">Estado</span>
                        {(() => {
                          const condicion = course.condicion;
                          const condicionStyles: Record<string, string> = {
                            sobresaliente: "text-lime-600",
                            aprobado: "text-green-600",
                            "en proceso": "text-orange-600",
                            desaprobado: "text-red-600",
                            retirado: "text-muted-foreground"
                          };
                          const estadoLabel = condicion 
                            ? condicion.charAt(0).toUpperCase() + condicion.slice(1)
                            : "En curso";
                          return (
                            <span className={cn("font-semibold", condicion ? condicionStyles[condicion] : "text-amber-600")}>
                              {estadoLabel}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Pending Courses Tab */}
        <TabsContent value="pending" className="space-y-4">
          {/* Filters */}
          <Card>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    <Search className="h-3.5 w-3.5" />
                    Buscar curso
                  </Label>
                  <Input
                    placeholder="Nombre o código del curso..."
                    value={pendingSearchQuery}
                    onChange={(e) => setPendingSearchQuery(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    <Filter className="h-3.5 w-3.5" />
                    Filtrar por nivel
                  </Label>
                  <Select value={pendingCycleFilter} onValueChange={setPendingCycleFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos los niveles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los niveles</SelectItem>
                      {pendingCycles.map(cycle => (
                        <SelectItem key={cycle} value={cycle}>{cycle}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pending Courses Grid */}
          {filteredPendingCourses.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {pendingCourses.length === 0 ? "¡Felicidades!" : "Sin resultados"}
                </h3>
                <p className="text-muted-foreground">
                  {pendingCourses.length === 0 
                    ? "No tienes cursos pendientes. Has completado todos los cursos disponibles."
                    : "No se encontraron cursos con los filtros aplicados."
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPendingCourses.map((course) => (
                <Card key={course.id} className="hover:shadow-md transition-shadow border-dashed">
                  <CardContent className="p-5">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold">{course.nombre}</h3>
                        <p className="text-sm text-muted-foreground">{course.codigo}</p>
                      </div>
                      <Badge variant="outline" className="text-muted-foreground border-muted-foreground/30">
                        <Circle className="h-3 w-3 mr-1" />
                        Pendiente
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-sm text-muted-foreground">Nivel</span>
                      <Badge variant="secondary">
                        <CalendarClock className="h-3 w-3 mr-1" />
                        {course.ciclo || "N/A"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Resumen</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-foreground">{courses.length}</p>
              <p className="text-sm text-muted-foreground">Matriculados</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">
                {courses.filter(c => c.condicion === 'aprobado').length}
              </p>
              <p className="text-sm text-muted-foreground">Aprobados</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-600">
                {courses.filter(c => !c.condicion).length}
              </p>
              <p className="text-sm text-muted-foreground">En Curso</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-muted-foreground">
                {pendingCourses.length}
              </p>
              <p className="text-sm text-muted-foreground">Pendientes</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MisCursos;