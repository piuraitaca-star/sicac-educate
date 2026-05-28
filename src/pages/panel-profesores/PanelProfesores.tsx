import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BookOpen, Search } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { StudentProps as Student } from "@/models/interfaces/gestion-estudiante";
import { EstadoAsistencia } from "@/models/types/enums";
import { Courses, AttendanceRecord } from "@/models/interfaces/courses";
import { TeacherMetrics } from "@/models/interfaces/metrics";
import StudentsList from "./components/students";
import MetricCards from "./components/metrics-cards";
import GradesTab from "./components/grades-tab";
import GradesTabEnhanced from "./components/grades-tab-enhanced";
import * as courseService from "@/services/courses.service";
import * as metricService from "@/services/metrics.service";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';

type SortBy = "none" | "name";

export default function PanelProfesores() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [courses, setCourses] = useState<Courses[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [metrics, setMetrics] = useState<TeacherMetrics>({ totalStudents: 0, totalCourses: 0, attendanceAverage: 0 });
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>("none");
  const [searchTerm, setSearchTerm] = useState("");

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useEffect(() => { if (user) loadMetricsData(); }, [user]);
  useEffect(() => { if (selectedCourse) { fetchCourseStudents(); fetchExistingAttendance(); } }, [selectedCourse, selectedDate]);

  const loadMetricsData = async () => {
    setLoading(true);
    setCourses([]);
    setMetrics({ totalCourses: 0, totalStudents: 0, attendanceAverage: 0 });
    const coursesData = await courseService.getTeacherCourses(user?.id);
    const coursesId = coursesData.map((course) => course.curso_id);
    if (!coursesData) return;
    const teacherMetricsData = await metricService.getTeacherMetrics(user?.id, coursesId);
    setCourses(coursesData);
    if (teacherMetricsData) {
      const { totalStudents, attendanceAverage } = teacherMetricsData;
      setMetrics({ totalCourses: coursesData.length, totalStudents, attendanceAverage });
      setLoading(false);
    }
  }

  const fetchCourseStudents = async () => {
    if (!selectedCourse) return;
    try { const studentData = await courseService.getCourseStudents(selectedCourse); setStudents(studentData); } catch (error) { setStudents([]); }
  };

  const fetchExistingAttendance = async () => {
    if (!selectedCourse || !selectedDate) return;
    try { const attendanceRecordData = await courseService.getExistingAttendance(selectedCourse, selectedDate, user?.id); setAttendanceRecords(attendanceRecordData || []); } catch (error) { setAttendanceRecords([]); }
  };

  const getStudentAttendanceStatus = (studentId: string) => { const record = attendanceRecords.find(r => r.id_estudiante === studentId); return record?.estado || 'ausente'; };

  const updateStudentAttendance = (studentId: string, status: EstadoAsistencia) => {
    setAttendanceRecords(prev => {
      const existing = prev.find(r => r.id_estudiante === studentId);
      if (existing) { return prev.map(r => r.id_estudiante === studentId ? { ...r, estado: status } : r); }
      else { return [...prev, { id: crypto.randomUUID(), id_estudiante: studentId, id_curso: selectedCourse, profesor_id: user?.id || '', fecha: format(selectedDate, 'yyyy-MM-dd'), estado: status, observaciones: null }]; }
    });
  };

  const saveAttendance = async () => {
    if (!selectedCourse || !selectedDate) { toast({ title: "Error", description: "Selecciona un curso y una fecha", variant: "destructive" }); return; }
    try { await courseService.saveCourseAttendance(selectedCourse, selectedDate, user?.id, attendanceRecords); toast({ title: "Asistencia guardada", description: "La asistencia se ha guardado correctamente" }); } catch (error) { toast({ title: "Error al guardar asistencia", description: (error as Error).message, variant: "destructive" }); }
  };

  const downloadExcel = () => { toast({ title: "Descarga en desarrollo", description: "Esta funcionalidad estará disponible próximamente" }); };

  const getAttendanceButtonVariant = (status: string, currentStatus: string) => { return status === currentStatus ? 'default' : 'outline'; };

  const getAttendanceButtonStyle = (status: string, currentStatus: string) => {
    if (status !== currentStatus) return {};
    switch (status) { case 'presente': return { backgroundColor: '#22C55E', color: 'white' }; case 'ausente': return { backgroundColor: '#EF4444', color: 'white' }; case 'tardanza': return { backgroundColor: '#F59E0B', color: 'white' }; case 'ausente_justificado': return { backgroundColor: '#476EAE', color: 'white' }; case 'ausente_injustificado': return { backgroundColor: '#EF7722', color: 'white' }; default: return {}; }
  };

  const filteredStudents = students.filter((student) => { const term = searchTerm.toLowerCase(); return student.nombre?.toLowerCase().includes(term) || student.apellido?.toLowerCase().includes(term); });

  const sortedStudents = [...filteredStudents].sort((a, b) => {
    if (sortBy === "name") { const nameA = `${a.apellido} ${a.nombre}`.toLowerCase(); const nameB = `${b.apellido} ${b.nombre}`.toLowerCase(); return nameA.localeCompare(nameB); }
    return 0;
  });

  const handleStudentDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setStudents((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const newOrder = arrayMove(items, oldIndex, newIndex);
        localStorage.setItem(`teacher-student-order-${selectedCourse}`, JSON.stringify(newOrder.map(s => s.id)));
        return newOrder;
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-primary">Panel de profesores</h1>
            <p className="text-muted-foreground">Gestiona tus cursos, registra asistencias y califica estudiantes</p>
          </div>
        </div>
        <MetricCards metrics={metrics} loading={loading} />
        <Tabs defaultValue="attendance" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="attendance">Control de asistencia</TabsTrigger>
            <TabsTrigger value="grades">Registro de notas</TabsTrigger>
          </TabsList>
          <TabsContent value="attendance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Registro de asistencia</CardTitle>
                <CardDescription>Selecciona un curso y fecha para registrar la asistencia de los estudiantes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <StudentsList.Courses selectedCourse={selectedCourse} selectedDate={selectedDate} courses={courses} setSelectedCourse={setSelectedCourse} setSelectedDate={setSelectedDate} />
                {selectedCourse && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label>Ordenar por</Label>
                      <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Sin ordenar" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sin ordenar</SelectItem>
                          <SelectItem value="name">Nombre A-Z</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Buscar estudiante</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Buscar..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                      </div>
                    </div>
                  </div>
                )}
                {sortBy === "none" && selectedCourse && sortedStudents.length > 0 ? (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleStudentDragEnd}
                  >
                    <SortableContext
                      items={sortedStudents.map(s => s.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <StudentsList
                        students={sortedStudents}
                        selectedCourse={selectedCourse}
                        selectedDate={selectedDate}
                        loadingStudentList={loading}
                        saveAttendance={saveAttendance}
                        downloadExcel={downloadExcel}
                        getStudentAttendanceStatus={getStudentAttendanceStatus}
                        getAttendanceButtonVariant={getAttendanceButtonVariant}
                        getAttendanceButtonStyle={getAttendanceButtonStyle}
                        updateStudentAttendance={updateStudentAttendance}
                        isDraggable={true}
                        courseName={courses.find(c => c.curso_id === selectedCourse)?.curso_nombre || ""}
                      />
                    </SortableContext>
                  </DndContext>
                ) : (
                  <StudentsList
                    students={sortedStudents}
                    selectedCourse={selectedCourse}
                    selectedDate={selectedDate}
                    loadingStudentList={loading}
                    saveAttendance={saveAttendance}
                    downloadExcel={downloadExcel}
                    getStudentAttendanceStatus={getStudentAttendanceStatus}
                    getAttendanceButtonVariant={getAttendanceButtonVariant}
                    getAttendanceButtonStyle={getAttendanceButtonStyle}
                    updateStudentAttendance={updateStudentAttendance}
                    isDraggable={false}
                    courseName={courses.find(c => c.curso_id === selectedCourse)?.curso_nombre || ""}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="grades">
            <GradesTabEnhanced courses={courses} profesorId={user?.id || ''} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
