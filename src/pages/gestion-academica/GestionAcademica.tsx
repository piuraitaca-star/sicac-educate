import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Users, GraduationCap, UserPlus, Search, User, Mail, Loader2, FileSpreadsheet } from "lucide-react";
import { ImportExcelModal } from "@/components/ImportExcelModal";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { useCycles } from "@/hooks/useCycles";
import { format, parse } from "date-fns";
import {
  StudentData,
  PeriodData,
  Teacher
} from "@/models/interfaces/gestion-academica";
import { GestionMetrics as MetricsData } from "@/models/interfaces/metrics";
import {
  createTeacherSchema,
  createStudentAccountSchema,
  CreateTeacherData,
  CreateStudentAccountData
} from "@/models/schemas/accountSchemas";
import StatisticsCards from "./components/StatisticsCards";
import StudentCard from "./components/StudentCard";
import TeacherCard from "./components/TeacherCard";
import { TeacherDetailModal } from "./components/TeacherDetailModal";
import CiclosAcademicos from "./components/CiclosAcademicos";
import ControlCursos from "./components/ControlCursos";
import * as periodService from "@/services/periods.service";
import * as metricService from "@/services/metrics.service";
import * as userService from "@/services/user.service";
import * as accountsService from "@/services/accounts.service";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

interface SearchProps {
  searchStudent?: string;
  searchTeacher?: string;
}

type SortBy = "none" | "a-z" | "z-a";
type FilterStatus = "all" | "activo" | "reserva de matricula" | "en pausa" | "retirado" | "graduado";

export default function GestionAcademica() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { cycleOptions: activeCycles } = useCycles({ activeOnly: true });
  const [selectedPeriod, setSelectedPeriod] = useState("");

  const [search, setSearch] = useState<SearchProps>({
    searchStudent: "",
    searchTeacher: "",
  });

  const [studentSortBy, setStudentSortBy] = useState<SortBy>("none");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [teacherSortBy, setTeacherSortBy] = useState<SortBy>("none");

  const [students, setStudents] = useState<StudentData[]>([]);
  const [listTeachers, setListTeachers] = useState<Teacher[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);

  const [periods, setPeriods] = useState<PeriodData[]>([]);

  const [loadingTeachers, setLoadingTeachers] = useState<boolean>(false);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);

  const [isCreateAccountDialogOpen, setCreateAccountDialogOpen] = useState<boolean>(false);
  const [accountTypeTab, setAccountTypeTab] = useState<"profesor" | "estudiante">("profesor");
  const [loadingAccountCreation, setLoadingAccountCreation] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);

  const [metrics, setMetrics] = useState<MetricsData>({
    totalStudents: 0,
    activeCourses: 0,
    graduates: 0,
    newEnrollments: 0,
  });

  const formNewTeacher = useForm<CreateTeacherData>({
    resolver: zodResolver(createTeacherSchema),
    defaultValues: {
      nombre: '',
      apellido: '',
      email: '',
      dni: '',
      telefono: '',
    }
  });

  const formNewStudentWithAccount = useForm<CreateStudentAccountData>({
    resolver: zodResolver(createStudentAccountSchema),
    defaultValues: {
      nombres: '',
      apellidos: '',
      email: '',
      dni: '',
      fecha_nacimiento: '',
      año_ciclo: '2025-I',
      telefono: '',
      direccion: '',
      ocupacion: '',
    }
  });

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchPeriods();
    fetchMetrics();
  }, []);

  useEffect(() => {
    if (selectedPeriod) {
      fetchStudentsByPeriod();
    }
  }, [selectedPeriod]);

  useEffect(() => {
    loadListTeachers();
  }, []);

  const loadListTeachers = async () => {
    setLoadingTeachers(true);
    const { users, error } = await userService.getUsersByRole("profesor");

    if (error) {
      setListTeachers([]);
      setLoadingTeachers(false);
      return;
    }

    setListTeachers(users);
    setLoadingTeachers(false);
  };

  const fetchPeriods = async () => {
    const periods = await periodService.getPeriods();
    setPeriods(periods);
  };

  const fetchStudentsByPeriod = async () => {
    setLoadingStudents(true);
    const [año, ciclo] = selectedPeriod.split('-');
    const students = await periodService.getStudentsByPeriod(año, ciclo);
    setStudents(students || []);
    setLoadingStudents(false);
  };

  const fetchMetrics = async () => {
    const metrics = await metricService.getPeriodMetrics();
    setMetrics(metrics);
  };

  const filteredStudents = students.filter((student) => {
    const searchTerm = search.searchStudent?.toLowerCase() || "";
    const matchesSearch = student.nombre?.toLowerCase().includes(searchTerm) ||
      student.apellido?.toLowerCase().includes(searchTerm) ||
      student.dni?.toLowerCase().includes(searchTerm);
    const matchesStatus = filterStatus === "all" || student.estado === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const sortedStudents = [...filteredStudents].sort((a, b) => {
    const nameA = `${a.apellido} ${a.nombre}`.toLowerCase();
    const nameB = `${b.apellido} ${b.nombre}`.toLowerCase();
    if (studentSortBy === "a-z") return nameA.localeCompare(nameB);
    if (studentSortBy === "z-a") return nameB.localeCompare(nameA);
    return 0;
  });

  const filteredTeachers = listTeachers.filter((teacher) => {
    const searchTerm = search.searchTeacher?.toLowerCase() || "";
    return teacher.nombre?.toLowerCase().includes(searchTerm) ||
      teacher.apellido?.toLowerCase().includes(searchTerm) ||
      teacher.email?.toLowerCase().includes(searchTerm);
  });

  const sortedTeachers = [...filteredTeachers].sort((a, b) => {
    const nameA = `${a.apellido} ${a.nombre}`.toLowerCase();
    const nameB = `${b.apellido} ${b.nombre}`.toLowerCase();
    if (teacherSortBy === "a-z") return nameA.localeCompare(nameB);
    if (teacherSortBy === "z-a") return nameB.localeCompare(nameA);
    return 0;
  });

  const handleStudentDetails = (studentId: string) => {
    navigate(`/gestion-estudiante/estudiante/${studentId}`);
  };

  const handleViewTeacherDetails = (teacher: Teacher) => {
    setSelectedTeacher(teacher);
    setIsTeacherModalOpen(true);
  };

  const onSubmitNewTeacher = async (values: CreateTeacherData) => {
    setLoadingAccountCreation(true);

    try {
      const result = await accountsService.createTeacherAccount({
        nombre: values.nombre,
        apellido: values.apellido,
        email: values.email,
        dni: values.dni,
        telefono: values.telefono,
      });

      toast({
        title: "Profesor creado exitosamente",
        description: result.emailSent 
          ? `Se ha enviado un correo de bienvenida a ${values.email} con las credenciales de acceso.`
          : "El profesor fue creado pero no se pudo enviar el correo de bienvenida.",
      });

      setCreateAccountDialogOpen(false);
      formNewTeacher.reset();
      await loadListTeachers();
    } catch (error) {
      toast({
        title: "Error al crear profesor",
        description: (error as Error).message,
        variant: "destructive"
      });
    } finally {
      setLoadingAccountCreation(false);
    }
  };

  const onSubmitNewStudentWithAccount = async (values: CreateStudentAccountData) => {
    setLoadingAccountCreation(true);

    try {
      const dateBirth = parse(values.fecha_nacimiento, "dd/MM/yyyy", new Date());
      const formattedDate = format(dateBirth, "yyyy-MM-dd");

      const result = await accountsService.createStudentAccount({
        nombre: values.nombres,
        apellido: values.apellidos,
        email: values.email,
        dni: values.dni,
        fecha_nacimiento: formattedDate,
        telefono: values.telefono,
        direccion: values.direccion,
        ocupacion: values.ocupacion,
        año_ciclo: values.año_ciclo, // Pass año_ciclo for automatic matricula creation
      });

      toast({
        title: "Estudiante creado exitosamente",
        description: result.emailSent 
          ? `Se ha enviado un correo de bienvenida a ${values.email} con las credenciales de acceso.`
          : "El estudiante fue creado pero no se pudo enviar el correo de bienvenida.",
      });

      setCreateAccountDialogOpen(false);
      formNewStudentWithAccount.reset();
      await fetchStudentsByPeriod();
      await fetchMetrics();
    } catch (error) {
      toast({
        title: "Error al crear estudiante",
        description: (error as Error).message,
        variant: "destructive"
      });
    } finally {
      setLoadingAccountCreation(false);
    }
  };

  const handleStudentDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setStudents((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);

        localStorage.setItem(
          `student-order-${selectedPeriod}`,
          JSON.stringify(newOrder.map(s => s.id))
        );

        return newOrder;
      });
    }
  };

  const handleTeacherDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setListTeachers((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);

        localStorage.setItem('teacher-order', JSON.stringify(newOrder.map(t => t.id)));

        return newOrder;
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <GraduationCap className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold text-primary">Gestión Académica</h1>
              <p className="text-muted-foreground">Administra estudiantes, profesores y cursos</p>
            </div>
          </div>
          <div className="flex gap-2 w-full sm:w-auto flex-wrap">
            {/* Create Account Dialog */}
            <Dialog open={isCreateAccountDialogOpen} onOpenChange={setCreateAccountDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2 text-white">
                  <UserPlus className="h-4 w-4" />
                  Crear cuentas
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[75vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5 text-primary" />
                    Crear cuenta de usuario
                  </DialogTitle>
                  <DialogDescription>
                    Crea una cuenta y se enviará un correo de bienvenida con las credenciales de acceso.
                  </DialogDescription>
                </DialogHeader>
                
                <Tabs value={accountTypeTab} onValueChange={(v) => setAccountTypeTab(v as "profesor" | "estudiante")} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-4">
                    <TabsTrigger value="profesor" className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Profesor
                    </TabsTrigger>
                    <TabsTrigger value="estudiante" className="flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      Estudiante
                    </TabsTrigger>
                  </TabsList>

                  {/* Professor Form */}
                  <TabsContent value="profesor">
                    <Form {...formNewTeacher}>
                      <form onSubmit={formNewTeacher.handleSubmit(onSubmitNewTeacher)} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={formNewTeacher.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nombre</FormLabel>
                                <FormControl>
                                  <Input placeholder="Juan" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewTeacher.control}
                            name="apellido"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Apellido</FormLabel>
                                <FormControl>
                                  <Input placeholder="Pérez" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FormField
                          control={formNewTeacher.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input type="email" placeholder="profesor@sicac.com" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={formNewTeacher.control}
                            name="dni"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>DNI (opcional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="12345678" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewTeacher.control}
                            name="telefono"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Teléfono (opcional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="987654321" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex justify-end gap-3 pt-4">
                          <Button type="button" variant="outline" onClick={() => setCreateAccountDialogOpen(false)}>
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={loadingAccountCreation}>
                            {loadingAccountCreation ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Creando...
                              </>
                            ) : (
                              <>
                                <Mail className="mr-2 h-4 w-4" />
                                Crear y enviar credenciales
                              </>
                            )}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </TabsContent>

                  {/* Student Form */}
                  <TabsContent value="estudiante">
                    <Form {...formNewStudentWithAccount}>
                      <form onSubmit={formNewStudentWithAccount.handleSubmit(onSubmitNewStudentWithAccount)} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="nombres"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nombres</FormLabel>
                                <FormControl>
                                  <Input placeholder="Juan Carlos" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="apellidos"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Apellidos</FormLabel>
                                <FormControl>
                                  <Input placeholder="Pérez López" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="estudiante@sicac.com" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="dni"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>DNI</FormLabel>
                                <FormControl>
                                  <Input placeholder="12345678" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="fecha_nacimiento"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Fecha de nacimiento</FormLabel>
                                <FormControl>
                                  <Input type="text" placeholder="DD/MM/YYYY" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="año_ciclo"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Año/ciclo de inicio</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Selecciona un periodo" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {activeCycles.length === 0 && (
                                      <SelectItem value="" disabled>
                                        No hay ciclos activos
                                      </SelectItem>
                                    )}
                                    {activeCycles.map((option) => (
                                      <SelectItem key={option} value={option}>
                                        {option}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="telefono"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Teléfono (opcional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="987654321" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="direccion"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Dirección (opcional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Av. Principal 123" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={formNewStudentWithAccount.control}
                            name="ocupacion"
                            render={({ field }) => (
                              <FormItem className="col-span-2">
                                <FormLabel>Ocupación (opcional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Profesión u ocupación" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="flex justify-end gap-3 pt-4">
                          <Button type="button" variant="outline" onClick={() => setCreateAccountDialogOpen(false)}>
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={loadingAccountCreation}>
                            {loadingAccountCreation ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Creando...
                              </>
                            ) : (
                              <>
                                <Mail className="mr-2 h-4 w-4" />
                                Matricular y enviar credenciales
                              </>
                            )}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <StatisticsCards metrics={metrics} />

        {/* Student Management Section */}
        <Tabs defaultValue="student-management" className="space-y-6">
          <TabsList className="flex w-full overflow-x-auto scrollbar-hide md:grid md:grid-cols-4 gap-2 p-1">
            <TabsTrigger value="student-management" className="`flex-shrink-0 min-w-auto text-md sm:text-sm">Estudiantes</TabsTrigger>
            <TabsTrigger value="view-teachers" className="flex-shrink-0 min-w-auto text-md sm:text-sm">Profesores</TabsTrigger>
            <TabsTrigger value="control-cursos" className="flex-shrink-0 min-w-auto text-md sm:text-sm">Cursos</TabsTrigger>
            <TabsTrigger value="control-periodos" className="flex-shrink-0 min-w-auto text-md sm:text-sm">Periodos</TabsTrigger>
          </TabsList>

          {/* Student management Tab */}
          <TabsContent value="student-management" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Gestión de estudiantes
                  </CardTitle>
                  <CardDescription>
                    Selecciona un período académico para ver los estudiantes inscritos
                  </CardDescription>
                </div>
                <Button onClick={() => setIsImportModalOpen(true)} variant="outline" className="gap-2">
                  <FileSpreadsheet className="h-4 w-4" />
                  Importar Excel
                </Button>
              </CardHeader>
              <CardContent className="space-y-6 overflow-x-hidden">
                {/* Period Filter */}
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                    <div className="w-full">
                      <Label htmlFor="period">Período académico</Label>
                      <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un período académico" />
                        </SelectTrigger>
                        <SelectContent>
                          {periods.map((period) => (
                            <SelectItem key={period.value} value={period.value}>
                              {period.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-full">
                      <Label htmlFor="sort">Ordenar por</Label>
                      <Select value={studentSortBy} onValueChange={(value) => setStudentSortBy(value as SortBy)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sin ordenar" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sin ordenar</SelectItem>
                          <SelectItem value="a-z">Nombre A-Z</SelectItem>
                          <SelectItem value="z-a">Nombre Z-A</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-full">
                      <Label htmlFor="filterStatus">Filtrar por estado</Label>
                      <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value as FilterStatus)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos</SelectItem>
                          <SelectItem value="activo">Activo</SelectItem>
                          <SelectItem value="reserva de matricula">Reserva de matrícula</SelectItem>
                          <SelectItem value="en pausa">En pausa</SelectItem>
                          <SelectItem value="retirado">Retirado</SelectItem>
                          <SelectItem value="graduado">Graduado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-full">
                      <Label htmlFor="search">Buscar estudiante</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="search"
                          placeholder="Buscar..."
                          className="pl-10"
                          value={search.searchStudent}
                          onChange={(e) => setSearch({ ...search, searchStudent: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                  
                </div>

                {/* Students List */}
                <div className="space-y-3">
                  {loadingStudents ? (
                    <StudentCard.Loading />
                  ) : !selectedPeriod ? (
                    <StudentCard.PeriodError />
                  ) : sortedStudents.length === 0 ? (
                    <StudentCard.NotFound searchTerm={search.searchStudent || ""} />
                  ) : studentSortBy === "none" ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleStudentDragEnd}
                    >
                      <SortableContext
                        items={sortedStudents.map(s => s.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {sortedStudents.map((student) => (
                          <StudentCard
                            key={student.id}
                            student={student}
                            style_variant="default"
                            handleStudentDetails={handleStudentDetails}
                            isDraggable={true}
                            onDeleted={fetchStudentsByPeriod}
                            onStatusChanged={fetchStudentsByPeriod}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  ) : (
                    sortedStudents.map((student) => (
                      <StudentCard
                        key={student.id}
                        student={student}
                        style_variant="default"
                        handleStudentDetails={handleStudentDetails}
                        isDraggable={false}
                        onDeleted={fetchStudentsByPeriod}
                        onStatusChanged={fetchStudentsByPeriod}
                      />
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Teacher management Tab */}
          <TabsContent value="view-teachers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Gestión de profesores
                </CardTitle>
                <CardDescription>
                  Ver y gestionar los profesores del instituto
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Search Bar */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-64">
                    <Label htmlFor="teacherSort">Ordenar por</Label>
                    <Select value={teacherSortBy} onValueChange={(value) => setTeacherSortBy(value as SortBy)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sin ordenar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin ordenar</SelectItem>
                        <SelectItem value="a-z">Nombre A-Z</SelectItem>
                        <SelectItem value="z-a">Nombre Z-A</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="teacherSearch">Buscar profesor</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="teacherSearch"
                        placeholder="Buscar por nombre, apellido o email..."
                        className="pl-10"
                        value={search.searchTeacher}
                        onChange={(e) => setSearch({ ...search, searchTeacher: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Teachers List */}
                <div className="space-y-3">
                  {loadingTeachers ? (
                    <TeacherCard.Loading />
                  ) : sortedTeachers.length === 0 ? (
                    <TeacherCard.NotFound />
                  ) : teacherSortBy === "none" ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleTeacherDragEnd}
                    >
                      <SortableContext
                        items={sortedTeachers.map(t => t.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {sortedTeachers.map((teacher) => (
                          <TeacherCard
                            key={teacher.id}
                            teacher={teacher}
                            onViewDetails={handleViewTeacherDetails}
                            isDraggable={true}
                            onDeleted={loadListTeachers}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>
                  ) : (
                    sortedTeachers.map((teacher) => (
                      <TeacherCard
                        key={teacher.id}
                        teacher={teacher}
                        onViewDetails={handleViewTeacherDetails}
                        isDraggable={false}
                        onDeleted={loadListTeachers}
                      />
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Control de Cursos Tab */}
          <TabsContent value="control-cursos">
            <ControlCursos />
          </TabsContent>

          {/* Control de Periodos Tab (antes Ciclos Académicos) */}
          <TabsContent value="control-periodos">
            <CiclosAcademicos />
          </TabsContent>
        </Tabs>

        {/* Teacher Details Modal */}
        <TeacherDetailModal
          teacher={selectedTeacher}
          open={isTeacherModalOpen}
          onOpenChange={setIsTeacherModalOpen}
        />

        {/* Import Excel Modal */}
        <ImportExcelModal
          open={isImportModalOpen}
          onOpenChange={setIsImportModalOpen}
          type="estudiantes"
          onSuccess={() => {
            fetchStudentsByPeriod();
            fetchMetrics();
          }}
        />
      </div>
    </DashboardLayout>
  );
}
