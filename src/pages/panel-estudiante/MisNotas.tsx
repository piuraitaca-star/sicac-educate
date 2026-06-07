import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger 
} from "@/components/ui/collapsible";
import { FileText, Search, TrendingUp, TrendingDown, X, ChevronDown, ChevronRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCycles } from "@/hooks/useCycles";
import * as studentService from "@/services/students.service";
import { cn } from "@/lib/utils";
import { StudentGradeWithDetails, EvaluationDetail } from "@/models/interfaces/panel-estudiante";
import { GradeCondition } from "@/models/types/enums";


const MisNotas = () => {
  const { user } = useAuth();
  const { cycleOptions } = useCycles();
  const [grades, setGrades] = useState<StudentGradeWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("todos");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showAllEvaluations, setShowAllEvaluations] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadGrades = async () => {
      if (!user) return;
      
      try {
        const data = await studentService.getStudentGrades(user.id);
        setGrades(data);
      } catch (error) {
        console.error("Error loading grades:", error);
      } finally {
        setLoading(false);
      }
    };

    loadGrades();
  }, [user]);

  const filteredGrades = useMemo(() => {
    return grades.filter(grade => {
      const matchesSearch = grade.cursoNombre.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesPeriod = selectedPeriod === "todos" || grade.ciclo === selectedPeriod;
      return matchesSearch && matchesPeriod;
    });
  }, [grades, searchTerm, selectedPeriod]);

  const averagesByPeriod = useMemo(() => {
    const groups: Record<string, { total: number; count: number }> = {};
    
    grades.forEach(grade => {
      if (grade.nota !== null) {
        const key = `${grade.ciclo} ${grade.año}`;
        if (!groups[key]) groups[key] = { total: 0, count: 0 };
        groups[key].total += grade.nota;
        groups[key].count += 1;
      }
    });

    return Object.entries(groups).map(([period, data]) => ({
      period,
      average: data.total / data.count
    })).sort((a, b) => b.period.localeCompare(a.period));
  }, [grades]);

  const toggleRow = (gradeId: string) => {
    setExpandedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(gradeId)) {
        newSet.delete(gradeId);
      } else {
        newSet.add(gradeId);
      }
      return newSet;
    });
  };

  const toggleShowAll = (gradeId: string) => {
    setShowAllEvaluations(prev => {
      const newSet = new Set(prev);
      if (newSet.has(gradeId)) {
        newSet.delete(gradeId);
      } else {
        newSet.add(gradeId);
      }
      return newSet;
    });
  };

  const getCondicionBadge = (condicion: GradeCondition | null) => {
    if (!condicion) return <Badge variant="outline">Pendiente</Badge>;
    
    const condicionStyles = {
      sobresaliente: "bg-lime-500/10 text-lime-600 border-lime-500/30 hover:bg-lime-600/10 hover:text-lime-700 hover:border-lime-600/30",
      aprobado: "bg-green-500/10 text-green-600 border-green-500/30 hover:bg-green-600/10 hover:text-green-700 hover:border-green-600/30",
      "en proceso": "bg-orange-500/10 text-orange-600 border-orange-500/30 hover:bg-orange-600/10 hover:text-orange-700 hover:border-orange-600/30",
      desaprobado: "bg-red-500/10 text-red-600 border-red-500/30 hover:bg-red-600/10 hover:text-red-700 hover:border-red-600/30",
      retirado: "bg-gray-500/10 text-gray-600 border-gray-500/30 hover:bg-gray-600/10 hover:text-gray-700 hover:border-gray-600/30"
    };

    const getIcon = () => {
      if (condicion === "sobresaliente" || condicion === "aprobado") return <TrendingUp className="h-3 w-3 mr-1" />;
      if (condicion === "desaprobado") return <TrendingDown className="h-3 w-3 mr-1" />;
      if (condicion === "retirado") return <X className="h-3 w-3 mr-1" />;
      return null;
    };

    return (
      <Badge className={cn(condicionStyles[condicion] || "")}>
        {getIcon()}
        {condicion.charAt(0).toUpperCase() + condicion.slice(1)}
      </Badge>
    );
  };

  const renderEvaluations = (grade: StudentGradeWithDetails) => {
    if (!grade.evaluaciones || grade.evaluaciones.length === 0) {
      return (
        <p className="text-sm text-muted-foreground py-2">No hay evaluaciones detalladas disponibles</p>
      );
    }

    const showAll = showAllEvaluations.has(grade.id);
    const maxVisible = 8;
    const evaluationsToShow = showAll ? grade.evaluaciones : grade.evaluaciones.slice(0, maxVisible);
    const hasMore = grade.evaluaciones.length > maxVisible;

    // Get estado based on nota: 0-10 Desaprobado, 11-13 En proceso, 14-15 Aprobado, 16+ Sobresaliente
    const getEstadoFromNota = (nota: number | null) => {
      if (nota === null) return { label: "Pendiente", className: "text-muted-foreground" };
      if (nota >= 16) return { label: "Sobresaliente", className: "text-lime-600" };
      if (nota >= 14) return { label: "Aprobado", className: "text-green-600" };
      if (nota >= 11) return { label: "En proceso", className: "text-orange-600" };
      return { label: "Desaprobado", className: "text-red-600" };
    };

    return (
      <div className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
          {evaluationsToShow.map((eval_: EvaluationDetail) => {
            const estado = getEstadoFromNota(eval_.nota);
            return (
              <div 
                key={eval_.id} 
                className="flex items-center justify-between p-2 rounded-lg bg-muted/50 border"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{eval_.nombre_campo}</p>
                  <p className="text-xs text-muted-foreground">Peso: {(eval_.peso * 100).toFixed(0)}%</p>
                </div>
                <span className={cn("font-semibold text-sm ml-2", estado.className)}>
                  {estado.label}
                </span>
              </div>
            );
          })}
        </div>
        {hasMore && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => toggleShowAll(grade.id)}
            className="w-full mt-2"
          >
            {showAll ? "Ver menos" : `Ver más notas (${grade.evaluaciones.length - maxVisible} más)`}
          </Button>
        )}
      </div>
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
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Mis Notas</h1>
          <p className="text-muted-foreground">Revisa tus calificaciones por curso y período</p>
        </div>
      </div>

      {/* Summary Cards */}
      {averagesByPeriod.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {averagesByPeriod.slice(0, 4).map((item) => {
            const getEstadoFromAverage = (avg: number) => {
              if (avg >= 16) return { label: "Sobresaliente", className: "text-lime-600" };
              if (avg >= 14) return { label: "Aprobado", className: "text-green-600" };
              if (avg >= 11) return { label: "En proceso", className: "text-orange-600" };
              return { label: "Desaprobado", className: "text-red-600" };
            };
            const estado = getEstadoFromAverage(item.average);
            return (
              <Card key={item.period}>
                <CardContent className="py-4">
                  <p className="text-xs text-muted-foreground mb-1">{item.period}</p>
                  <p className={cn("text-lg font-bold", estado.className)}>
                    {estado.label}
                  </p>
                  <p className="text-xs text-muted-foreground">Estado promedio</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Search className="h-4 w-4" />
                Buscar curso
              </label>
              <Input
                placeholder="Buscar por nombre de curso..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Período académico</label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los períodos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos los períodos</SelectItem>
                  {cycleOptions.map((ciclo) => (
                    <SelectItem key={ciclo} value={ciclo}>{ciclo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grades Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Historial de notas</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredGrades.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No se encontraron notas registradas</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredGrades.map((grade) => (
                <Collapsible key={grade.id} open={expandedRows.has(grade.id)}>
                  <div className="border rounded-lg overflow-hidden">
                    <CollapsibleTrigger asChild>
                      <div 
                        className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => toggleRow(grade.id)}
                      >
                        <div className="flex items-center gap-4 flex-1">
                          {expandedRows.has(grade.id) ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div className="flex-1">
                            <p className="font-medium">{grade.cursoNombre}</p>
                            <p className="text-sm text-muted-foreground">{grade.ciclo} - {grade.año}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            {(() => {
                              const condicion = grade.condicion;
                              const condicionStyles: Record<string, string> = {
                                sobresaliente: "text-lime-600",
                                aprobado: "text-green-600",
                                "en proceso": "text-orange-600",
                                desaprobado: "text-red-600",
                                retirado: "text-muted-foreground"
                              };
                              const estadoLabel = condicion 
                                ? condicion.charAt(0).toUpperCase() + condicion.slice(1)
                                : "Pendiente";
                              return (
                                <span className={cn("font-medium text-sm", condicion ? condicionStyles[condicion] : "text-muted-foreground")}>
                                  {estadoLabel}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="border-t p-4 bg-muted/20">
                        <p className="text-sm font-medium mb-3">Detalles de evaluación</p>
                        {renderEvaluations(grade)}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MisNotas;
