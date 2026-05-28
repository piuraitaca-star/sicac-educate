import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ArrowLeft, Edit, Save, CheckCircle, XCircle, Clock, Trash2, Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useToast } from "@/hooks/use-toast";

import { Student } from "@/models/interfaces/users";
import { Course, CourseHistory } from "@/models/interfaces/courses";

import * as studentService from "@/services/students.service";
import * as userService from "@/services/user.service";
import PromoverPeriodoModal from "./components/PromoverPeriodoModal";
import { UUID } from "crypto";

export default function GestionEstudianteDetalle() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [student, setStudent] = useState<Student | null>(null);
  const [courseHistory, setCourseHistory] = useState<CourseHistory[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editedStudent, setEditedStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPeriod, setCurrentPeriod] = useState<string | null>(null);
  const [hasActiveMatricula, setHasActiveMatricula] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (studentId) {
      fetchStudentData();
      fetchCourseHistory();
      fetchAvailableCourses();
      fetchEnrolledCourses();
    }
  }, [studentId]);

  const fetchStudentData = async () => {
    try {
      const studentData = await studentService.getStudentData(studentId!);

      console.log("STUDENT DATA", studentData);

      if (studentData) {
        setStudent(studentData);
        setEditedStudent(studentData);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo cargar la información del estudiante",
        variant: "destructive",
      });
    }
  }

  const fetchCourseHistory = async () => {
    try {
      const courseHistory = await studentService.getStudentCourseHistory(studentId!);
      setCourseHistory(courseHistory || []);
    } catch (error) {
      console.error('Error fetching course history:', error);
    }
  };

  const fetchAvailableCourses = async () => {
    try {
      const result = await studentService.getStudentAvailableCourses(studentId!);
      setAvailableCourses(result.courses);
      setCurrentPeriod(result.currentPeriod);
      setHasActiveMatricula(result.hasActiveMatricula);
    } catch (error) {
      console.error('Error fetching available courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEnrolledCourses = async () => {
    try {
      const enrolledCoursesData = await studentService.getStudentEnrolledCourses(studentId!);
      setEnrolledCourses(enrolledCoursesData);
    } catch (error) {
      console.error('Error fetching enrolled courses:', error);
    }
  };

  const handleSave = async () => {
    if (!editedStudent || !studentId) return;

    try {
      await studentService.updateStudentData(studentId, editedStudent);

      setStudent(editedStudent);
      setIsEditingProfile(false);

      toast({
        title: "Éxito",
        description: "Los cambios se guardaron correctamente",
      });

      // Refresh data
      await fetchCourseHistory();
      await fetchAvailableCourses();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron guardar los cambios",
        variant: "destructive",
      });
    }
  };

  const handleEnrollCourses = async () => {
    if (!studentId || selectedCourses.length === 0) return;

    try {
      await studentService.enrollStudentInCourses(studentId, selectedCourses);

      setSelectedCourses([]);

      toast({
        title: "Éxito",
        description: `Estudiante inscrito en ${selectedCourses.length} curso(s) correctamente`,
      });

      // Refresh data
      await fetchCourseHistory();
      await fetchAvailableCourses();
      await fetchEnrolledCourses();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo inscribir al estudiante en los cursos",
        variant: "destructive",
      });
    }
  };

  const groupedHistory = courseHistory.reduce((acc, course) => {
    const period = `${course.año}-${course.temporada}`;
    if (!acc[period]) {
      acc[period] = [];
    }
    acc[period].push(course);
    return acc;
  }, {} as Record<string, CourseHistory[]>);

  const handleCourseSelection = (courseId: string, checked: boolean) => {
    setSelectedCourses(prev =>
      checked
        ? [...prev, courseId]
        : prev.filter(id => id !== courseId)
    );
  };

  const handleSelectAll = () => {
    setSelectedCourses(availableCourses.map(course => course.id));
  };

  const handleDeselectAll = () => {
    setSelectedCourses([]);
  };

  const handleDeleteStudent = async () => {
    if (!student?.user_id) {
      toast({
        title: "Error",
        description: "Este estudiante no tiene una cuenta de usuario asociada",
        variant: "destructive",
      });
      return;
    }

    try {
      setDeletingAccount(true);
      const result = await userService.deleteUserAccount(student.user_id);
      
      if (result.success) {
        toast({
          title: "Cuenta eliminada",
          description: `La cuenta de ${student.nombre} ${student.apellido} ha sido eliminada correctamente.`,
        });
        navigate('/gestion-academica');
      } else {
        toast({
          title: "Error",
          description: result.error || "No se pudo eliminar la cuenta",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Ocurrió un error inesperado al eliminar la cuenta",
        variant: "destructive",
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!student) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Estudiante no encontrado</p>
          <Button onClick={() => navigate('/gestion-academica')} className="mt-4">
            Volver a gestión académica
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 w-full max-w-full overflow-x-hidden">
        {/* Header with back button */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full">
          <Button
            variant="outline"
            onClick={() => navigate('/gestion-academica')}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a la vista general
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-bold truncate">Detalles del estudiante</h1>
            <p className="text-muted-foreground truncate">{student.apellido}, {student.nombre}</p>
          </div>
          <div className="flex gap-2">
            <PromoverPeriodoModal
              studentId={studentId!}
              studentName={`${student.nombre} ${student.apellido}`}
              onSuccess={() => {
                fetchCourseHistory();
                fetchAvailableCourses();
              }}
            />
            
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
          {/* A. Student Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Ficha del estudiante
                {!isEditingProfile && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditingProfile(true)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditingProfile && editedStudent ? (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="nombre">Nombres</Label>
                    <Input
                      id="nombre"
                      value={editedStudent.nombre}
                      onChange={(e) => setEditedStudent({
                        ...editedStudent,
                        nombre: e.target.value
                      })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="apellido">Apellidos</Label>
                    <Input
                      id="apellido"
                      value={editedStudent.apellido}
                      onChange={(e) => setEditedStudent({
                        ...editedStudent,
                        apellido: e.target.value
                      })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="telefono">Celular (Opcional)</Label>
                    <Input
                      id="telefono"
                      value={editedStudent.telefono || ''}
                      onChange={(e) => setEditedStudent({
                        ...editedStudent,
                        telefono: e.target.value
                      })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="fecha_nacimiento">Fecha de nacimiento</Label>
                    <Input
                      id="fecha_nacimiento"
                      type="date"
                      value={editedStudent.fecha_nacimiento || ''}
                      onChange={(e) => setEditedStudent({
                        ...editedStudent,
                        fecha_nacimiento: e.target.value
                      })}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleSave} size="sm">
                      <Save className="h-4 w-4 mr-1" />
                      Guardar
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditedStudent(student);
                        setIsEditingProfile(false);
                      }}
                      size="sm"
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm text-muted-foreground">Nombres</Label>
                    <p className="font-medium">{student.nombre}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Apellidos</Label>
                    <p className="font-medium">{student.apellido}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">DNI</Label>
                    <p className="font-medium">{student.dni}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Celular</Label>
                    <p className="font-medium">{student.telefono || 'No registrado'}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Fecha de nacimiento</Label>
                    <p className="font-medium">
                      {student.fecha_nacimiento
                        ? studentService.getDate(student.fecha_nacimiento)
                        : 'No registrada'
                      }
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Estado</Label>
                    <div className="mt-1">
                      <Badge variant="secondary">
                        {student.estado?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Activo'}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* B. Course Enrollment */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Inscripción de cursos</CardTitle>
              <CardDescription className="space-y-1">
                {currentPeriod && (
                  <span className="block text-primary font-medium">
                    📅 Período activo: {currentPeriod}
                  </span>
                )}
                {enrolledCourses.length > 0 && (
                  <span className="block text-green-600 font-medium">
                    ✅ {enrolledCourses.length} curso(s) inscrito(s) actualmente
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Currently Enrolled Courses */}
              {enrolledCourses.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground">Cursos Inscritos</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {enrolledCourses.map((course) => (
                      <div
                        key={course.id}
                        className="flex items-center gap-2 p-2 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg"
                      >
                        <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm truncate">{course.nombre}</p>
                          <p className="text-xs text-muted-foreground">{course.codigo}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Separator />
                </div>
              )}

              {/* Available Courses */}
              {availableCourses.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={handleSelectAll} className="text-sm">
                      Inscribir a todos
                    </Button>
                    <Button variant="outline" onClick={handleDeselectAll} className="text-sm">
                      Deseleccionar todos
                    </Button>
                    {selectedCourses.length > 0 && (
                      <Button onClick={handleEnrollCourses} className="text-sm">
                        Inscribir seleccionados ({selectedCourses.length})
                      </Button>
                    )}
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {availableCourses.map((course) => (
                      <div
                        key={course.id}
                        className="flex items-center space-x-3 p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors min-w-0"
                      >
                        <Checkbox
                          id={course.id}
                          checked={selectedCourses.includes(course.id)}
                          onCheckedChange={(checked) =>
                            handleCourseSelection(course.id, checked as boolean)
                          }
                        />
                        <div className="flex-1 min-w-0">
                          <Label htmlFor={course.id} className="font-medium cursor-pointer truncate block">
                            {course.nombre}
                          </Label>
                          <p className="text-sm text-muted-foreground truncate">
                            {course.codigo} • Ciclo {course.ciclo}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium">
                  {!hasActiveMatricula 
                    ? "El estudiante no tiene matrícula activa"
                    : "No hay cursos disponibles para inscribir"}
                </p>
                <p className="text-sm mt-2">
                  {!hasActiveMatricula 
                    ? "Use 'Promover de Período' para crear una matrícula en un período académico."
                    : currentPeriod 
                      ? `No hay cursos creados para el período ${currentPeriod}, o el estudiante ya está inscrito en todos.`
                      : "El estudiante está inscrito en todos los cursos disponibles o ha aprobado los restantes."}
                </p>
              </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* C. Timeline Button */}
        <Card>
          <CardHeader>
            <CardTitle>Línea de tiempo académica</CardTitle>
            <CardDescription>
              Visualiza el progreso académico del estudiante por períodos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => navigate(`/gestion-estudiante/estudiante/${studentId}/linea-tiempo`)}
              className="w-full"
              variant="outline"
            >
              <Clock className="mr-2 h-4 w-4" />
              Ver línea de tiempo completa
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}