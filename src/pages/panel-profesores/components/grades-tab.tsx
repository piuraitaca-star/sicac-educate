import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, Save, GripVertical } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import * as gradesService from "@/services/grades.service";
import { StudentGradeData } from "@/services/grades.service";
import { Courses } from "@/models/interfaces/courses";

type SortBy = "none" | "name" | "grade" | "attendance";

interface GradesTabProps {
  courses: Courses[];
  profesorId: string;
}

interface StudentGradeCardProps {
  student: StudentGradeData;
  onGradeChange: (studentId: string, nota: number) => void;
  isDraggable: boolean;
}

function StudentGradeCard({ student, onGradeChange, isDraggable }: StudentGradeCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: student.id, disabled: !isDraggable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getConditionBadge = () => {
    if (student.estado === 'retirado') {
      return <Badge variant="outline" className="bg-muted">Retirado</Badge>;
    }
    if (student.asistencia_promedio < 70) {
      return <Badge variant="destructive">Desaprobado (&lt; 70% asist.)</Badge>;
    }
    if (student.nota_final >= 10.5) {
      return <Badge className="bg-green-500 text-white">Aprobado</Badge>;
    }
    return <Badge variant="destructive">Desaprobado</Badge>;
  };

  const isDisabled = student.estado === 'retirado';

  return (
    <Card ref={setNodeRef} style={style} className="transition-all hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {isDraggable && (
            <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
              <GripVertical className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          
          <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
            <div>
              <p className="font-medium">{student.apellido}, {student.nombre}</p>
              <p className="text-sm text-muted-foreground">ID: {student.id.slice(0, 8)}</p>
            </div>

            <div className="text-center">
              <Label className="text-xs text-muted-foreground">Asistencia</Label>
              <p className="text-lg font-semibold">{student.asistencia_promedio.toFixed(1)}%</p>
            </div>

            <div>
              <Label htmlFor={`nota-${student.id}`} className="text-xs">Nota Evaluada</Label>
              <Input
                id={`nota-${student.id}`}
                type="number"
                min="0"
                max="20"
                step="0.5"
                value={student.nota || ''}
                onChange={(e) => onGradeChange(student.id, parseFloat(e.target.value) || 0)}
                disabled={isDisabled}
                className="mt-1"
                placeholder="0-20"
              />
            </div>

            <div className="text-center">
              <Label className="text-xs text-muted-foreground">Nota Final</Label>
              <p className="text-2xl font-bold text-primary">{student.nota_final.toFixed(2)}</p>
              {getConditionBadge()}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function GradesTab({ courses, profesorId }: GradesTabProps) {
  const { toast } = useToast();
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [students, setStudents] = useState<StudentGradeData[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("none");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCondition, setFilterCondition] = useState<string>("all");

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (selectedCourse) {
      loadStudentsWithGrades();
    }
  }, [selectedCourse]);

  const loadStudentsWithGrades = async () => {
    setLoading(true);
    try {
      const data = await gradesService.getCourseStudentsWithGrades(selectedCourse);
      setStudents(data);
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

  const handleGradeChange = (studentId: string, nota: number) => {
    setStudents(prev => prev.map(student => {
      if (student.id === studentId) {
        // La nota final es la nota ingresada directamente (sin multiplicar por asistencia)
        const notaFinal = gradesService.calculateSimpleFinalGrade(nota);
        // La asistencia se usa como criterio de aprobación, no como factor multiplicativo
        const condicion = gradesService.determineCondition(notaFinal, student.estado, student.asistencia_promedio);
        return { ...student, nota, nota_final: notaFinal, condicion };
      }
      return student;
    }));
  };

  const handleSaveGrades = async () => {
    if (!selectedCourse) return;

    try {
      const gradesToSave = students
        .filter(s => s.nota !== null && s.estado !== 'retirado')
        .map(s => ({
          studentId: s.id,
          nota: s.nota!,
          asistenciaPromedio: s.asistencia_promedio,
          estado: s.estado
        }));

      await gradesService.saveStudentGrades(selectedCourse, profesorId, gradesToSave);
      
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
      (filterCondition === "aprobado" && student.nota_final >= 10.5 && student.estado !== 'retirado') ||
      (filterCondition === "desaprobado" && student.nota_final < 10.5 && student.estado !== 'retirado') ||
      (filterCondition === "retirado" && student.estado === 'retirado');

    return matchesSearch && matchesCondition;
  });

  const sortedStudents = [...filteredStudents].sort((a, b) => {
    if (sortBy === "name") {
      return `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`);
    }
    if (sortBy === "grade") {
      return (b.nota_final || 0) - (a.nota_final || 0);
    }
    if (sortBy === "attendance") {
      return b.asistencia_promedio - a.asistencia_promedio;
    }
    return 0;
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setStudents((items) => {
        const oldIndex = items.findIndex(item => item.id === active.id);
        const newIndex = items.findIndex(item => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Registro de Notas</CardTitle>
          <CardDescription>
            La nota final es la nota evaluada directamente. 
            Asistencia menor a 70% resulta en desaprobación automática.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <Label>Ordenar por</Label>
                  <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sin ordenar</SelectItem>
                      <SelectItem value="name">Nombre A-Z</SelectItem>
                      <SelectItem value="grade">Nota (Mayor a Menor)</SelectItem>
                      <SelectItem value="attendance">Asistencia (Mayor a Menor)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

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
                      <SelectItem value="aprobado">Aprobados</SelectItem>
                      <SelectItem value="desaprobado">Desaprobados</SelectItem>
                      <SelectItem value="retirado">Retirados</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>

          {selectedCourse && (
            <>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              ) : sortedStudents.length > 0 ? (
                <>
                  <div className="space-y-3">
                    {sortBy === "none" ? (
                      <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                      >
                        <SortableContext
                          items={sortedStudents.map(s => s.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          {sortedStudents.map((student) => (
                            <StudentGradeCard
                              key={student.id}
                              student={student}
                              onGradeChange={handleGradeChange}
                              isDraggable={true}
                            />
                          ))}
                        </SortableContext>
                      </DndContext>
                    ) : (
                      sortedStudents.map((student) => (
                        <StudentGradeCard
                          key={student.id}
                          student={student}
                          onGradeChange={handleGradeChange}
                          isDraggable={false}
                        />
                      ))
                    )}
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
