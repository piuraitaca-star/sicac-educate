import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Trophy, Medal, Award, Eye, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useCycles } from "@/hooks/useCycles";

import * as studentService from "@/services/students.service";
import { TopStudent } from "@/models/interfaces/gestion-estudiante";
import { cn, getStudentStatusClass } from "@/lib/utils";
import { ROMAN_OPTIONS as CICLO_NUMERALS } from "@/data/enums";
import { useUserRole } from "@/hooks/useUserRole";

type TopStudents = Omit<TopStudent, "dni">[];

const TopAlumnos = () => {
  const navigate = useNavigate();

  const { cycleOptions, defaultCycle } = useCycles();
  const { role } = useUserRole();

  const [topStudents, setTopStudents] = useState<TopStudents>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [selectedCiclo, setSelectedCiclo] = useState<string>("all");

  // Set default period when cycles load
  useEffect(() => {
    if (defaultCycle && !selectedPeriod) {
      setSelectedPeriod(defaultCycle);
    }
  }, [defaultCycle, selectedPeriod]);

  useEffect(() => {
    if (selectedPeriod) loadTopStudents();
  }, [selectedPeriod]);

  const loadTopStudents = async () => {
    setLoading(true);
    const topStudentsData = await studentService.getTopStudents(selectedPeriod);
    if (topStudentsData) setTopStudents(topStudentsData);
    setLoading(false);
  };

  // Filter to Top 3 and optionally by ciclo
  const filteredStudents = useMemo(() => {
    let students = topStudents.slice(0, 3); // Top 3 only

    // If a specific ciclo is selected, we would filter by it
    // For now, ciclo filtering would require additional data from the API

    return students;
  }, [topStudents, selectedCiclo]);

  const getPositionIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 3:
        return <Award className="h-6 w-6 text-amber-600" />;
      default:
        return null;
    }
  };

  const getPositionBg = (position: number) => {
    switch (position) {
      case 1:
        return "bg-gradient-to-r from-yellow-500/10 to-transparent border-l-4 border-yellow-500";
      case 2:
        return "bg-gradient-to-r from-gray-400/10 to-transparent border-l-4 border-gray-400";
      case 3:
        return "bg-gradient-to-r from-amber-600/10 to-transparent border-l-4 border-amber-600";
      default:
        return "";
    }
  };

  const handleViewDetails = (studentId: string) => {
    navigate(`/gestion-estudiante/estudiante/${studentId}`);
  };

  return (
    <div className="space-y-6">
      {/* Header y filtros */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Top 3 Estudiantes Destacados
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Ranking de los 3 mejores estudiantes basado en promedio de notas (70%) y asistencia (30%).
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nivel</Label>
              <Select value={selectedCiclo} onValueChange={setSelectedCiclo}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los niveles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los niveles</SelectItem>
                  {CICLO_NUMERALS.map((ciclo) => (
                    <SelectItem key={ciclo} value={ciclo}>
                      Nivel {ciclo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Período Académico</Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger><SelectValue placeholder="Seleccionar período" /></SelectTrigger>
                <SelectContent>
                  {cycleOptions.map((ciclo) => (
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

      {/* Leaderboard - List Design */}
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {filteredStudents.map((student, index) => {
                const position = index + 1;
                return (
                  <div
                    key={student.id}
                    className={cn(
                      "flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors",
                      getPositionBg(position)
                    )}
                  >
                    {/* Position */}
                    <div className="flex flex-col items-center justify-center w-16 flex-shrink-0">
                      {getPositionIcon(position)}
                      <span className="text-lg font-bold text-foreground mt-1">
                        {position}°
                      </span>
                    </div>

                    {/* Avatar */}
                    <Avatar className="h-12 w-12 flex-shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                        {student.nombre.charAt(0)}{student.apellido.charAt(0)}
                      </AvatarFallback>
                    </Avatar>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground">
                        {student.apellido}, {student.nombre}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span>
                          Notas: <span className="font-medium text-foreground">{student.promedioNotas.toFixed(1)}</span>
                        </span>
                        <span>•</span>
                        <span>
                          Asistencia: <span className="font-medium text-foreground">{student.porcentajeAsistencia.toFixed(0)}%</span>
                        </span>
                      </div>
                    </div>

                    {/* Status */}
                    <Badge
                      className={cn(
                        "capitalize text-xs flex-shrink-0",
                        getStudentStatusClass(student.estado)
                      )}
                    >
                      {student.estado || "N/A"}
                    </Badge>

                    {/* Score */}
                    <div className="text-right flex-shrink-0 w-20">
                      <div className={cn(
                        "text-xl font-bold",
                        position === 1 ? "text-yellow-500" :
                          position === 2 ? "text-gray-500" :
                            position === 3 ? "text-amber-600" : "text-primary"
                      )}>
                        {student.puntajeFinal.toFixed(1)}
                      </div>
                      <span className="text-xs text-muted-foreground">puntos</span>
                    </div>

                    {/* View Details Button */}
                    {role === "gestion_academica" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetails(student.id)}
                        className="flex-shrink-0 gap-1"
                      >
                        Ver detalles
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                );
              })}

              {filteredStudents.length === 0 && (
                <div className="py-12 text-center text-muted-foreground">
                  No hay datos suficientes para mostrar el ranking
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TopAlumnos;
