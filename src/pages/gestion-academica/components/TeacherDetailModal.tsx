import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Mail, Phone, BookOpen, Users, User, Plus, X, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Teacher } from '@/models/interfaces/gestion-academica';
import * as userService from '@/services/user.service';
import * as courseService from '@/services/courses.service';
import { toast } from '@/hooks/use-toast';

interface TeacherDetailModalProps {
  teacher: Teacher | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTeacherDeleted?: () => void;
}

interface TeacherProfile {
  bio: string;
  telefono: string;
  avatar_url: string;
}

interface Course {
  curso_id: string;
  curso_nombre: string;
  curso_codigo: string;
  estudiantes_count: number;
}

interface AvailableCourse {
  id: string;
  nombre: string;
  codigo: string;
  ciclo: string | null;
}

export function TeacherDetailModal({ teacher, open, onOpenChange, onTeacherDeleted }: TeacherDetailModalProps) {
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [availableCourses, setAvailableCourses] = useState<AvailableCourse[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigningCourse, setAssigningCourse] = useState<string | null>(null);
  const [removingCourse, setRemovingCourse] = useState<string | null>(null);
  const [showAvailableCourses, setShowAvailableCourses] = useState(false);

  useEffect(() => {
    if (teacher && open) {
      loadTeacherData();
    }
  }, [teacher, open]);

  const loadTeacherData = async () => {
    if (!teacher) return;
    
    try {
      setLoading(true);
      
      const { user: userData } = await userService.getUserInfo(teacher.user_id);
      if (userData) {
        const userDataWithProfile = userData as any;
        setProfile({
          bio: userDataWithProfile.bio || '',
          telefono: userDataWithProfile.telefono || '',
          avatar_url: userDataWithProfile.avatar_url || '',
        });
      }

      const coursesResult = await courseService.getTeacherCourses(teacher.user_id);
      setCourses(coursesResult || []);

      const available = await courseService.getAvailableCoursesForTeacher(teacher.user_id);
      setAvailableCourses(available);
    } catch (error) {
      console.error('Error loading teacher data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignCourse = async (courseId: string) => {
    if (!teacher) return;
    
    try {
      setAssigningCourse(courseId);
      await courseService.assignCourseToTeacher(courseId, teacher.user_id);
      toast({
        title: "Curso asignado",
        description: "El curso ha sido asignado correctamente al profesor.",
      });
      await loadTeacherData();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo asignar el curso.",
        variant: "destructive",
      });
    } finally {
      setAssigningCourse(null);
    }
  };

  const handleRemoveCourse = async (courseId: string) => {
    try {
      setRemovingCourse(courseId);
      await courseService.removeCourseFromTeacher(courseId);
      toast({
        title: "Curso removido",
        description: "El curso ha sido removido del profesor.",
      });
      await loadTeacherData();
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo remover el curso.",
        variant: "destructive",
      });
    } finally {
      setRemovingCourse(null);
    }
  };

  if (!teacher) return null;

  const totalStudents = courses.reduce((acc, course) => acc + Number(course.estudiantes_count), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[75vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalles del Profesor</DialogTitle>
          <DialogDescription>
            Información completa y cursos asignados
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header con Avatar */}
          <div className="flex items-start gap-4">
            <Avatar className="h-20 w-20 border-2 border-primary/20">
              <AvatarImage src={profile?.avatar_url} alt={`${teacher.nombre} ${teacher.apellido}`} />
              <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                {teacher.nombre?.charAt(0)}{teacher.apellido?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-foreground">
                {teacher.nombre} {teacher.apellido}
              </h3>
              <Badge variant="outline" className="mt-2">
                {teacher.rol === 'profesor' ? 'Profesor' : 'Gestión Académica'}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Información de contacto */}
          <div className="space-y-3">
            <h4 className="font-semibold text-foreground flex items-center gap-2">
              <User className="h-4 w-4" />
              Información de Contacto
            </h4>
            <div className="grid gap-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground">{teacher.email}</span>
              </div>
              {profile?.telefono && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-foreground">{profile.telefono}</span>
                </div>
              )}
            </div>
          </div>

          {/* Biografía */}
          {profile?.bio && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="font-semibold text-foreground">Biografía</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {profile.bio}
                </p>
              </div>
            </>
          )}

          <Separator />

          {/* Estadísticas */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
              <div className="flex items-center gap-2 text-primary mb-1">
                <BookOpen className="h-4 w-4" />
                <span className="text-sm font-medium">Cursos Activos</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{courses.length}</p>
            </div>
            <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
              <div className="flex items-center gap-2 text-primary mb-1">
                <Users className="h-4 w-4" />
                <span className="text-sm font-medium">Total Estudiantes</span>
              </div>
              <p className="text-2xl font-bold text-foreground">{totalStudents}</p>
            </div>
          </div>

          {/* Lista de cursos asignados */}
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Cursos Asignados
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAvailableCourses(!showAvailableCourses)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Asignar Curso
              </Button>
            </div>

            {loading ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
              </div>
            ) : courses.length > 0 ? (
              <div className={cn(
                "space-y-2",
                courses.length > 3 && "max-h-[200px] overflow-y-auto pr-2"
              )}>
                {courses.map((course) => (
                  <div
                    key={course.curso_id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border hover:bg-muted transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">{course.curso_nombre}</p>
                      <p className="text-sm text-muted-foreground truncate">Código: {course.curso_codigo}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-2">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{course.estudiantes_count}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemoveCourse(course.curso_id)}
                        disabled={removingCourse === course.curso_id}
                      >
                        {removingCourse === course.curso_id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <X className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No tiene cursos asignados
              </p>
            )}
          </div>

          {/* Cursos disponibles para asignar */}
          {showAvailableCourses && (
            <>
              <Separator />
              <div className="space-y-3">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Cursos Disponibles
                </h4>
                {availableCourses.length > 0 ? (
                  <div className={cn(
                    "space-y-2",
                    availableCourses.length > 3 && "max-h-[200px] overflow-y-auto pr-2"
                  )}>
                    {availableCourses.map((course) => (
                      <div
                        key={course.id}
                        className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border hover:bg-secondary/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground truncate">{course.nombre}</p>
                          <p className="text-sm text-muted-foreground truncate">
                            Código: {course.codigo} {course.ciclo && `• Nivel: ${course.ciclo}`}
                          </p>
                        </div>
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-shrink-0 ml-2"
                          onClick={() => handleAssignCourse(course.id)}
                          disabled={assigningCourse === course.id}
                        >
                          {assigningCourse === course.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Plus className="h-4 w-4 mr-1" />
                              Asignar
                            </>
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No hay cursos disponibles para asignar
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
