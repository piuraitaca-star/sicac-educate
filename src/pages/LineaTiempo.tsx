import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowLeft, BookOpen, CheckCircle, XCircle, Pause } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

import { CourseHistory } from "@/models/interfaces/courses";

interface PeriodWithCourses {
  value: string;
  label: string;
  courses: CourseHistory[];
}

import * as studentService from "@/services/students.service";
import { GradeCondition } from "@/models/types/enums";

export default function LineaTiempo() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [periodsWithCourses, setPeriodsWithCourses] = useState<PeriodWithCourses[]>([]);
  const [studentName, setStudentName] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (studentId) {
      loadStudentTimeline();
    }
  }, [studentId]);

  const loadStudentTimeline = async () => {
    setLoading(true);

    const { studentData, timelineData, error } = await studentService.getStudentTimeLine(studentId);

    if (error) {
      toast({
        title: "Error",
        description: "No se pudo cargar el historial académico",
        variant: "destructive"
      });
      return;
    }

    if (studentData) setStudentName(`${studentData.nombre} ${studentData.apellido}`);
    if (timelineData) setPeriodsWithCourses(timelineData);

    setLoading(false);
  }

  const getConditionIcon = (condicion: GradeCondition | null) => {
    if (condicion === 'aprobado') return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (condicion === 'desaprobado') return <XCircle className="h-4 w-4 text-red-500" />;
    if (condicion === 'retirado') return <Pause className="h-4 w-4 text-muted-foreground" />;
    return <Pause className="h-4 w-4 text-muted-foreground" />;
  };

  const getConditionColor = (condicion: string | null) => {
    if (condicion === 'aprobado') return 'bg-green-500 hover:bg-green-600';
    if (condicion === 'desaprobado') return 'bg-red-500 hover:bg-red-600';
    if (condicion === 'retirado') return 'bg-muted';
    return 'bg-muted-foreground';
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-20 md:pb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/gestion-estudiante/estudiante/${studentId}`)}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-primary">Línea de Tiempo Académica</h1>
              <p className="text-muted-foreground">
                {studentName ? `${studentName} - ` : ''}Progreso académico por períodos
              </p>
            </div>
          </div>
        </div>

        {studentId && (
          <div className="relative">
            {/* Timeline horizontal container */}
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-8 min-w-max px-4">
                {periodsWithCourses.length > 0 ? (
                  periodsWithCourses.map((period, index) => (
                    <div key={period.value} className="relative flex flex-col items-center">
                      {/* Línea horizontal conectora */}
                      {index < periodsWithCourses.length - 1 && (
                        <div className="absolute top-6 left-1/2 w-full h-0.5 bg-border" style={{ transform: 'translateX(50%)' }} />
                      )}

                      {/* Círculo del período */}
                      <div className="relative z-10 flex flex-col items-center gap-2">
                        <div className={cn(
                          "w-12 h-12 rounded-full flex items-center justify-center",
                          "bg-primary text-primary-foreground shadow-lg"
                        )}>
                          <BookOpen className="h-6 w-6" />
                        </div>
                        <Badge variant="outline" className="whitespace-nowrap font-semibold">
                          {period.label}
                        </Badge>
                      </div>

                      {/* Cursos del período */}
                      <Card className="mt-4 w-64">
                        <CardContent className="p-4">
                          <div className="space-y-3">
                            {period.courses.length > 0 ? (
                              period.courses.map((course) => (
                                <TooltipProvider key={course.id}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="flex items-start gap-2 p-2 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer">
                                        {getConditionIcon(course.condicion)}
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-medium truncate">
                                            {course.curso_nombre}
                                          </p>
                                          {course.nota !== null && (
                                            <p className="text-xs text-muted-foreground">
                                              Nota: {course.nota.toFixed(2)}
                                            </p>
                                          )}
                                        </div>
                                        <div className={cn(
                                          "w-2 h-2 rounded-full flex-shrink-0 mt-1.5",
                                          getConditionColor(course.condicion)
                                        )} />
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <div className="space-y-1">
                                        <p className="font-semibold">{course.curso_nombre}</p>
                                        {course.nota !== null && (
                                          <p>Nota Final: {course.nota.toFixed(2)}</p>
                                        )}
                                        <p className="capitalize">
                                          Estado: {course.condicion || 'Sin evaluar'}
                                        </p>
                                      </div>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ))
                            ) : (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                Sin cursos registrados
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))
                ) : (
                  <div className="w-full text-center py-12">
                    <p className="text-muted-foreground">
                      {loading ? 'Cargando historial...' : 'No hay historial académico disponible para este estudiante'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Leyenda */}
            <div className="mt-8 flex flex-wrap gap-4 justify-center">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">Aprobado</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" />
                <span className="text-sm">Desaprobado</span>
              </div>
              <div className="flex items-center gap-2">
                <Pause className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Retirado</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
