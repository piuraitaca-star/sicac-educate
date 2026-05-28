import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Save, Plus, X, Edit2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import * as gradesService from "@/services/grades.service";
import { Courses } from "@/models/interfaces/courses";
import { EvaluationField, ParcialConfig, StudentGradeData, StudentGradeExtended } from "@/models/interfaces/panel-estudiante";
import { cn } from "@/lib/utils";

interface GradesTabEnhancedProps {
  courses: Courses[];
  profesorId: string;
}

const DEFAULT_PARCIAL_CONFIG: ParcialConfig = {
  name: "Parcial",
  description: "Evaluación parcial del curso",
  weight: 0.3,
  editing: false
};

export default function GradesTabEnhanced({ courses, profesorId }: GradesTabEnhancedProps) {
  const { toast } = useToast();
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [students, setStudents] = useState<StudentGradeExtended[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCondition, setFilterCondition] = useState<string>("all");

  useEffect(() => {
    if (selectedCourse) {
      loadStudentsWithGrades();
    }
  }, [selectedCourse]);

  const loadStudentsWithGrades = async () => {
    setLoading(true);
    try {
      const data = await gradesService.getCourseStudentsWithGrades(selectedCourse);
      
      const extendedData: StudentGradeExtended[] = data.map(student => {
        // Si hay evaluaciones guardadas, usarlas
        const savedEvals = student.evaluaciones_detalle || [];
        
        if (savedEvals.length > 0) {
          // Separar parcial de otras evaluaciones
          const parcialEval = savedEvals.find(e => e.es_parcial);
          const otherEvals = savedEvals.filter(e => !e.es_parcial);
          
          const evaluationFields: EvaluationField[] = otherEvals.map(e => ({
            id: e.id,
            name: e.nombre_campo,
            description: e.descripcion || undefined,
            weight: e.peso,
            editing: false
          }));
          
          const evaluations: Record<string, number> = {};
          otherEvals.forEach(e => {
            evaluations[e.id] = e.nota || 0;
          });
          
          return {
            ...student,
            parcial: parcialEval?.nota || 0,
            parcialConfig: {
              name: parcialEval?.nombre_campo || "Parcial",
              description: parcialEval?.descripcion || "Evaluación parcial del curso",
              weight: parcialEval?.peso || 0.3,
              editing: false
            },
            evaluationFields,
            evaluations,
            nota_final: student.nota_final || 0
          };
        }
        
        // Si no hay evaluaciones, usar valores por defecto
        const defaultFields: EvaluationField[] = [
          { id: "examen", name: "Nota evaluada", weight: 0.4 },
        ];
        
        return {
          ...student,
          parcial: 0,
          parcialConfig: { ...DEFAULT_PARCIAL_CONFIG },
          evaluationFields: JSON.parse(JSON.stringify(defaultFields)),
          evaluations: {}
        };
      });
      
      setStudents(extendedData);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los estudiantes",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Calcula la nota final usando ponderaciones dinámicas
   */
  const calculateFinalGrade = (student: StudentGradeExtended): number => {
    const parcialWeight = student.parcialConfig.weight;
    const parcialScore = (student.parcial || 0) * parcialWeight;

    let evaluationsScore = 0;
    let evaluationsWeight = 0;

    student.evaluationFields.forEach(field => {
      const score = student.evaluations[field.id] || 0;
      evaluationsScore += score * field.weight;
      evaluationsWeight += field.weight;
    });

    const totalWeight = parcialWeight + evaluationsWeight;

    if (totalWeight === 0) return 0;

    const rawFinalGrade = parcialScore + evaluationsScore;
    const finalGrade = totalWeight !== 1
      ? (rawFinalGrade / totalWeight)
      : rawFinalGrade;

    return Number(Math.min(20, Math.max(0, finalGrade)).toFixed(2));
  };

  const handleParcialChange = (studentId: string, parcial: number) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        const updated = { ...student, parcial };
        const notaFinal = calculateFinalGrade(updated);
        const condicion = gradesService.determineCondition(notaFinal, student.estado, student.asistencia_promedio);
        return { ...updated, nota_final: notaFinal, condicion };
      }
      return student;
    }));
  };

  const handleEvaluationChange = (studentId: string, fieldId: string, value: number) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        const updated = {
          ...student,
          evaluations: { ...student.evaluations, [fieldId]: value }
        };
        const notaFinal = calculateFinalGrade(updated);
        const condicion = gradesService.determineCondition(notaFinal, student.estado, student.asistencia_promedio);
        return { ...updated, nota_final: notaFinal, condicion };
      }
      return student;
    }));
  };

  // Update parcial config for a student
  const updateParcialConfig = (studentId: string, updates: Partial<ParcialConfig>) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        const updated = {
          ...student,
          parcialConfig: { ...student.parcialConfig, ...updates }
        };
        const notaFinal = calculateFinalGrade(updated);
        const condicion = gradesService.determineCondition(notaFinal, student.estado, student.asistencia_promedio);
        return { ...updated, nota_final: notaFinal, condicion };
      }
      return student;
    }));
  };

  const addEvaluationField = (studentId: string) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        const newField: EvaluationField = {
          id: `eval_${Date.now()}`,
          name: "",
          description: "",
          weight: 0.1,
          editing: true
        };
        return {
          ...student,
          evaluationFields: [...student.evaluationFields, newField]
        };
      }
      return student;
    }));
  };

  const setFieldEditing = (studentId: string, fieldId: string, editing: boolean) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        return {
          ...student,
          evaluationFields: student.evaluationFields.map(f =>
            f.id === fieldId ? { ...f, editing } : f
          )
        };
      }
      return student;
    }));
  };

  const removeEvaluationField = (studentId: string, fieldId: string) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        const newFields = student.evaluationFields.filter(f => f.id !== fieldId);
        const newEvaluations = { ...student.evaluations };
        delete newEvaluations[fieldId];
        return {
          ...student,
          evaluationFields: newFields,
          evaluations: newEvaluations
        };
      }
      return student;
    }));
  };

  const updateEvaluationField = (studentId: string, fieldId: string, updates: Partial<EvaluationField>) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        return {
          ...student,
          evaluationFields: student.evaluationFields.map(f =>
            f.id === fieldId ? { ...f, ...updates } : f
          )
        };
      }
      return student;
    }));
  };

  const handleSaveGrades = async () => {
    if (!selectedCourse) return;

    try {
      const gradesToSave = students
        .filter(s => s.estado !== 'retirado')
        .map(s => {
          // Build evaluations array including parcial and all dynamic fields
          const evaluaciones = [
            {
              nombre_campo: s.parcialConfig.name,
              descripcion: s.parcialConfig.description,
              peso: s.parcialConfig.weight,
              nota: s.parcial || 0,
              es_parcial: true,
              orden: 0
            },
            ...s.evaluationFields.map((field, index) => ({
              nombre_campo: field.name,
              descripcion: field.description || '',
              peso: field.weight,
              nota: s.evaluations[field.id] || 0,
              es_parcial: false,
              orden: index + 1
            }))
          ];

          return {
            studentId: s.id,
            nota: s.nota_final,
            asistenciaPromedio: s.asistencia_promedio,
            estado: s.estado,
            evaluaciones
          };
        });

      await gradesService.saveStudentGradesWithDetails(selectedCourse, profesorId, gradesToSave);

      toast({
        title: "Notas guardadas",
        description: "Las notas se han registrado correctamente"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron guardar las notas",
        variant: "destructive"
      });
    }
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch =
      student.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.apellido.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCondition =
      filterCondition === "all" ||
      (filterCondition === "sobresaliente" && student.nota_final >= 16 && student.estado !== 'retirado') ||
      (filterCondition === "aprobado" && student.nota_final >= 14 && student.nota_final < 16 && student.estado !== 'retirado') ||
      (filterCondition === "en_proceso" && student.nota_final >= 11 && student.nota_final < 14 && student.estado !== 'retirado') ||
      (filterCondition === "desaprobado" && student.nota_final < 11 && student.estado !== 'retirado') ||
      (filterCondition === "retirado" && student.estado === 'retirado');

    return matchesSearch && matchesCondition;
  });

  const getConditionBadge = (student: StudentGradeExtended) => {
    const { nota_final, estado } = student;
    if (estado === "retirado") return <Badge variant="outline" className="bg-muted">Retirado</Badge>;

    if (nota_final >= 16) return (
      <Badge variant="outline" className={cn(
        "bg-lime-500/50 text-lime-200 border-lime-500/80",
        "hover:bg-lime-600/25 hover:text-lime-600 hover:border-lime-600/50"
      )}>
        Sobresaliente
      </Badge>
    );

    if (nota_final >= 14) return (
      <Badge variant="outline" className={cn(
        "bg-green-500/50 text-green-200 border-green-500/80",
        "hover:bg-green-600/25 hover:text-green-600 hover:border-green-600/50"
      )}>
        Aprobado
      </Badge>
    );

    if (nota_final >= 11) return (
      <Badge variant="outline" className={cn(
        "bg-orange-500/50 text-orange-200 border-orange-500/80",
        "hover:bg-orange-600/25 hover:text-orange-600 hover:border-orange-600/50"
      )}>
        En proceso
      </Badge>
    );

    return (
      <Badge variant="outline" className={cn(
        "bg-red-500/50 text-red-200 border-red-500/80",
        "hover:bg-red-600/25 hover:text-red-600 hover:border-red-600/50"
      )}>
        Desaprobado
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Registro de notas</CardTitle>
          <CardDescription>
            Sistema de evaluación con campos personalizables y cálculo automático de nota final.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Selección de curso y filtros */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Curso</Label>
              <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un curso" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.curso_id} value={course.curso_id}>
                      {course.curso_ciclo ? `${course.curso_ciclo} - ${course.curso_nombre}` : `${course.curso_codigo} - ${course.curso_nombre}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedCourse && (
              <>
                <div>
                  <Label>Buscar estudiante</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Nombre o apellido..."
                      className="pl-10"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label>Filtrar por condición</Label>
                  <Select value={filterCondition} onValueChange={setFilterCondition}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="sobresaliente">Sobresaliente</SelectItem>
                      <SelectItem value="aprobado">Aprobado</SelectItem>
                      <SelectItem value="en_proceso">En proceso</SelectItem>
                      <SelectItem value="desaprobado">Desaprobado</SelectItem>
                      <SelectItem value="retirado">Retirado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>

          {/* Lista de estudiantes */}
          {selectedCourse && (
            <>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 w-full" />
                  ))}
                </div>
              ) : filteredStudents.length > 0 ? (
                <>
                  <div className="space-y-3">
                    {filteredStudents.map((student) => (
                      <Card key={student.id} className="transition-all hover:shadow-md">
                        <CardContent className="p-4">
                          <div className="space-y-4">
                            {/* Nombre y condición */}
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-lg">{student.apellido}, {student.nombre}</p>
                                <p className="text-sm text-muted-foreground">Asistencia: {student.asistencia_promedio.toFixed(1)}%</p>
                              </div>
                              <div className="text-right">
                                <p className="text-2xl font-bold text-primary">{student.nota_final.toFixed(2)}</p>
                                {getConditionBadge(student)}
                              </div>
                            </div>

                            {/* Campos de evaluación y botón para agregar campo */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-sm">Campos de Evaluación</span>
                                <Button onClick={() => addEvaluationField(student.id)} size="sm" variant="outline" className="gap-2">
                                  <Plus className="h-4 w-4" />
                                  Agregar campo
                                </Button>
                              </div>
                              <div
                                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 w-full max-h-80 overflow-y-auto pr-2"
                                style={{ maxWidth: '100%' }}
                              >
                                {/* Parcial - Campo editable */}
                                <div className="relative border rounded p-2 flex flex-col gap-1 bg-muted/40 w-full">
                                  {student.parcialConfig.editing ? (
                                    <>
                                      <Input
                                        value={student.parcialConfig.name}
                                        onChange={e => updateParcialConfig(student.id, { name: e.target.value })}
                                        placeholder="Nombre del campo *"
                                        className={cn("h-8 text-xs mb-1", !student.parcialConfig.name && "border-destructive")}
                                        required
                                      />
                                      {!student.parcialConfig.name && (
                                        <p className="text-xs text-destructive mb-1">El nombre es obligatorio</p>
                                      )}
                                      <Input
                                        value={student.parcialConfig.description}
                                        onChange={e => updateParcialConfig(student.id, { description: e.target.value })}
                                        placeholder="Descripción (opcional)"
                                        className="h-8 text-xs mb-1"
                                      />
                                      <div className="relative">
                                        <Input
                                          type="number"
                                          min="0"
                                          max="100"
                                          step="1"
                                          value={Math.round(student.parcialConfig.weight * 100)}
                                          onChange={e => updateParcialConfig(student.id, { weight: (parseFloat(e.target.value) || 0) / 100 })}
                                          placeholder="Peso (%)"
                                          className="h-8 text-xs mb-1 pr-7"
                                        />
                                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                                      </div>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          if (!student.parcialConfig.name.trim()) {
                                            toast({
                                              title: "Error",
                                              description: "El nombre del campo es obligatorio",
                                              variant: "destructive"
                                            });
                                            return;
                                          }
                                          updateParcialConfig(student.id, { editing: false });
                                        }}
                                      >
                                        Guardar
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <div className="flex items-center justify-between">
                                        <div>
                                          <Label className="text-xs font-semibold">
                                            {student.parcialConfig.name} ({(student.parcialConfig.weight * 100).toFixed(0)}%)
                                          </Label>
                                          {student.parcialConfig.description && (
                                            <div className="text-xs text-muted-foreground">{student.parcialConfig.description}</div>
                                          )}
                                        </div>
                                        <Button
                                          size="icon"
                                          variant="outline"
                                          className="h-8 w-8"
                                          onClick={() => updateParcialConfig(student.id, { editing: true })}
                                        >
                                          <Edit2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                      <Input
                                        id={`parcial-${student.id}`}
                                        type="text"
                                        inputMode="decimal"
                                        value={student.parcial !== null && student.parcial !== undefined && student.parcial !== 0 ? String(student.parcial) : ''}
                                        onChange={(e) => {
                                          const value = e.target.value;
                                          if (value === '' || /^\d*\.?\d*$/.test(value)) {
                                            const numValue = value === '' ? 0 : parseFloat(value);
                                            if (!isNaN(numValue)) {
                                              handleParcialChange(student.id, Math.min(20, Math.max(0, numValue)));
                                            }
                                          }
                                        }}
                                        className="h-8 text-xs mt-1"
                                        placeholder="0-20"
                                        disabled={student.estado === 'retirado'}
                                      />
                                    </>
                                  )}
                                </div>

                                {/* Campos dinámicos */}
                                {student.evaluationFields.map(field => (
                                  <div
                                    key={field.id}
                                    className="relative border rounded p-2 flex flex-col gap-1 bg-muted/40 w-full"
                                  >
                                    {field.editing ? (
                                      <>
                                        <Input
                                          value={field.name}
                                          onChange={e => updateEvaluationField(student.id, field.id, { name: e.target.value })}
                                          placeholder="Nombre del campo *"
                                          className={cn("h-8 text-xs mb-1", !field.name && "border-destructive")}
                                          required
                                        />
                                        {!field.name && (
                                          <p className="text-xs text-destructive mb-1">El nombre es obligatorio</p>
                                        )}
                                        <Input
                                          value={field.description || ''}
                                          onChange={e => updateEvaluationField(student.id, field.id, { description: e.target.value })}
                                          placeholder="Descripción (opcional)"
                                          className="h-8 text-xs mb-1"
                                        />
                                        <div className="relative">
                                          <Input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="1"
                                            value={Math.round(field.weight * 100)}
                                            onChange={e => updateEvaluationField(student.id, field.id, { weight: (parseFloat(e.target.value) || 0) / 100 })}
                                            placeholder="Peso (%)"
                                            className="h-8 text-xs mb-1 pr-7"
                                          />
                                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                                        </div>
                                        <div className="flex gap-2 mt-1">
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                              if (!field.name.trim()) {
                                                toast({
                                                  title: "Error",
                                                  description: "El nombre del campo es obligatorio",
                                                  variant: "destructive"
                                                });
                                                return;
                                              }
                                              setFieldEditing(student.id, field.id, false);
                                            }}
                                          >
                                            Guardar
                                          </Button>
                                          <Button size="sm" variant="destructive" onClick={() => removeEvaluationField(student.id, field.id)}>
                                            Eliminar
                                          </Button>
                                        </div>
                                      </>
                                    ) : (
                                      <>
                                        <div className="flex items-center justify-between">
                                          <div>
                                            <Label className="text-xs font-semibold">{field.name || 'Sin nombre'} ({(field.weight * 100).toFixed(0)}%)</Label>
                                            {field.description && (
                                              <div className="text-xs text-muted-foreground">{field.description}</div>
                                            )}
                                          </div>
                                          <div className="flex gap-1">
                                            <Button
                                              size="icon"
                                              variant="outline"
                                              className="h-8 w-8"
                                              onClick={() => setFieldEditing(student.id, field.id, true)}
                                            >
                                              <Edit2 className="h-4 w-4" />
                                            </Button>
                                            <Button
                                              size="icon"
                                              variant="destructive"
                                              className="h-8 w-8"
                                              onClick={() => removeEvaluationField(student.id, field.id)}
                                            >
                                              <X className="h-4 w-4" />
                                            </Button>
                                          </div>
                                        </div>
                                        <Input
                                          id={`${field.id}-${student.id}`}
                                          type="number"
                                          min="0"
                                          max="20"
                                          step="0.5"
                                          value={student.evaluations[field.id] || ''}
                                          onChange={e => handleEvaluationChange(student.id, field.id, parseFloat(e.target.value) || 0)}
                                          disabled={student.estado === 'retirado'}
                                          className="mt-1"
                                          placeholder="0-20"
                                        />
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <Button onClick={handleSaveGrades} className="gap-2">
                      <Save className="h-4 w-4" />
                      Guardar Notas
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No hay estudiantes matriculados en este curso
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
