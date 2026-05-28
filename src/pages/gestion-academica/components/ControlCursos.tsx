import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Plus, Edit, Trash2, BookOpen, UserPlus, UserMinus, Eye } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useCycles } from "@/hooks/useCycles";
import { useToast } from "@/hooks/use-toast";

import * as courseService from "@/services/courses.service";
import * as teacherService from "@/services/teachers.service";

import { StudentCourse } from "@/models/interfaces/courses";

import { TeacherControlCourses as Teacher } from "@/models/interfaces/gestion-academica";

export default function ControlCursos() {
  const { toast } = useToast();
  const { cycleOptions, romanOptions } = useCycles();

  const [courses, setCourses] = useState<StudentCourse[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [cycleFilter, setCycleFilter] = useState<string>("all");

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<StudentCourse | null>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");

  // Form state
  const [formData, setFormData] = useState({
    nombre: "",
    codigo: "",
    descripcion: "",
    ciclo: "",
  });

  useEffect(() => {
    loadCourses();
    loadTeachers();
  }, []);

  const loadCourses = async () => {
    setLoading(true);

    const courses = await courseService.getCoursesWithProfessor();
    if (!courses || courses.length === 0) {
      toast({ title: "Error", description: "No se pudieron cargar los cursos", variant: "destructive" });
      setCourses([]);
      setLoading(false);
      return;
    }

    setCourses(courses as StudentCourse[]);
    setLoading(false);
  };

  const loadTeachers = async () => {
    const teachers = await teacherService.getTeachersToControlCourses();

    if (!teachers) {
      toast({
        title: "Error",
        description: "No se pudo encontrar a ningun profesor",
        variant: "destructive"
      });
      setTeachers([]);
      return;
    }

    const validTeachers = (teachers || []).filter((teacher) => teacher.user_id !== null);
    setTeachers(validTeachers);
  };

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      const matchesSearch = !searchTerm ||
        course.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.codigo?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCycle = cycleFilter === "all" || course.ciclo === cycleFilter;

      return matchesSearch && matchesCycle;
    });
  }, [courses, searchTerm, cycleFilter]);

  const handleCreate = () => {
    setSelectedCourse(null);
    setFormData({ nombre: "", codigo: "", descripcion: "", ciclo: "" });
    setIsFormOpen(true);
  };

  const handleEdit = (course: StudentCourse) => {
    setSelectedCourse(course);
    setFormData({
      nombre: course.nombre,
      codigo: course.codigo,
      descripcion: course.descripcion || "",
      ciclo: course.ciclo || "",
    });
    setIsFormOpen(true);
  };

  const handleDelete = (course: StudentCourse) => {
    setSelectedCourse(course);
    setIsDeleteOpen(true);
  };

  const handleAssign = (course: StudentCourse) => {
    setSelectedCourse(course);
    setSelectedTeacherId(course.profesor_id || "none");
    setIsAssignOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.nombre || !formData.codigo) {
      toast({ title: "Error", description: "Nombre y código son obligatorios", variant: "destructive" });
      return;
    }

    if (selectedCourse) {
      // Update
      const success = await courseService.updateStudentCourse(selectedCourse, formData);

      if (!success) {
        toast({
          title: "Error",
          description: "No se pudo actualizar el curso seleccionado",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Curso actualizado correctamente",
        description: "¡El curso se ha actualizado de manera correcta!"
      })

      loadCourses();
      setIsFormOpen(false);
    } else {
      // Create
      const success = await courseService.createStudentCourse(formData);

      if (!success) {
        toast({
          title: "Error",
          description: "No se pudo crear el curso",
          variant: "destructive"
        });
        return;
      }

      toast({
        title: "Curso creado correctamente",
        description: "¡El curso se ha creado de manera correcta!"
      });

      loadCourses();
      setIsFormOpen(false);
    }
  };

  const confirmDelete = async () => {
    if (!selectedCourse) return;

    const success = await courseService.removeStudentCourse(selectedCourse);

    if (!success) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el curso",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Curso eliminado correctamente",
      description: "¡El curso se ha eliminado de manera correcta!"
    });

    loadCourses();
    setIsDeleteOpen(false);
  };

  const confirmAssign = async () => {
    if (!selectedCourse) return;

    const profesorId = selectedTeacherId === "none" ? null : selectedTeacherId;

    const success = await courseService.assignCourseToTeacher(
      selectedCourse.id,
      profesorId
    );

    if (!success) {
      toast({
        title: "Error",
        description: "No se pudo asignar el curso al profesor seleccionado",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Éxito",
      description: profesorId ? "Profesor asignado correctamente" : "Profesor desasignado correctamente"
    });
    loadCourses();
    setIsAssignOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-lg">
              <BookOpen className="h-5 w-5" />
              Gestión de Cursos
            </span>
            <Button onClick={handleCreate} size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              Nuevo Curso
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o código..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={cycleFilter} onValueChange={setCycleFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Periodos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los periodos</SelectItem>
                {cycleOptions.map(cycle => (
                  <SelectItem key={cycle} value={cycle}>{cycle}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <>
              {/* Mobile: show cards */}
              <div className="block md:hidden space-y-3 p-3">
                {filteredCourses.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">No se encontraron cursos</div>
                ) : (
                  filteredCourses.map(course => (
                    <Card key={course.id} className="bg-muted/30 border-border w-full">
                      <CardContent className="p-3 relative">
                        {course.ciclo && (
                          <div className="absolute right-3 top-3">
                            <Badge variant="outline" className="text-xs">{course.ciclo}</Badge>
                          </div>
                        )}

                        <div className="flex items-start gap-3">
                          <div className="flex-1 text-left min-w-0">
                            <h3 className="font-semibold text-sm text-foreground truncate">{course.nombre}</h3>
                            <p className="text-xs text-muted-foreground truncate">ID: {course.id}</p>
                            {course.descripcion && (
                              <p className="text-sm text-muted-foreground mt-1 truncate">{course.descripcion}</p>
                            )}

                            <div className="mt-2">
                              {course.profesor ? (
                                <p className="text-sm text-muted-foreground truncate">Profesor: {course.profesor.apellido}, {course.profesor.nombre}</p>
                              ) : (
                                <p className="text-sm text-muted-foreground italic">Sin asignar</p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button size="sm" variant="outline">Acciones</Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent className="w-40">
                                <DropdownMenuItem onClick={() => handleEdit(course)}>Ver / Editar</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleAssign(course)}>Asignar profesor</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDelete(course)} className="text-destructive">Eliminar</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>

                          <div>
                            <Button size="sm" variant="ghost" onClick={() => handleEdit(course)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>

              {/* Desktop: keep table */}
              <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
                <Table className="min-w-[500px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Curso</TableHead>
                      <TableHead>Código</TableHead>
                      <TableHead>Nivel</TableHead>
                      <TableHead>Profesor</TableHead>
                      <TableHead className="w-32">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCourses.map(course => (
                      <TableRow key={course.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{course.nombre}</p>
                            {course.descripcion && (
                              <p className="text-sm text-muted-foreground truncate max-w-xs">{course.descripcion}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{course.codigo}</Badge>
                        </TableCell>
                        <TableCell>
                          {course.ciclo ? (
                            <Badge variant="secondary">{course.ciclo}</Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {course.profesor ? (
                            <span>{course.profesor.apellido}, {course.profesor.nombre}</span>
                          ) : (
                            <span className="text-muted-foreground italic">Sin asignar</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex gap-1 flex-shrink-0">
                            <Button size="sm" variant="ghost" onClick={() => handleAssign(course)} title="Asignar profesor">
                              {course.profesor_id ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleEdit(course)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleDelete(course)} className="text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredCourses.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No se encontraron cursos
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedCourse ? "Editar Curso" : "Nuevo Curso"}</DialogTitle>
            <DialogDescription>
              {selectedCourse ? "Modifica los datos del curso" : "Ingresa los datos del nuevo curso"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="nombre">Nombre del curso *</Label>
              <Input
                id="nombre"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="codigo">Código *</Label>
              <Input
                id="codigo"
                value={formData.codigo}
                onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="ciclo">Período</Label>
              <Select value={formData.ciclo} onValueChange={(v) => setFormData({ ...formData, ciclo: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar período" />
                </SelectTrigger>
                <SelectContent>
                  {cycleOptions.map(period => (
                    <SelectItem key={period} value={period}>{period}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="descripcion">Descripción</Label>
              <Input
                id="descripcion"
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit}>{selectedCourse ? "Guardar" : "Crear"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar curso?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Se eliminará el curso "{selectedCourse?.nombre}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Assign Teacher Dialog */}
      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Profesor</DialogTitle>
            <DialogDescription>
              Selecciona el profesor para el curso "{selectedCourse?.nombre}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar profesor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin asignar</SelectItem>
                {teachers.map(teacher => (
                  <SelectItem key={teacher.user_id} value={teacher.user_id}>
                    {teacher.apellido}, {teacher.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAssignOpen(false)}>Cancelar</Button>
            <Button onClick={confirmAssign}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
