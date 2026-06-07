import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

import { cn } from "@/lib/utils"

import { Courses } from "@/models/interfaces/courses"
import { StudentProps as Student } from "@/models/interfaces/gestion-estudiante"
import { EstadoAsistencia } from "@/models/types/enums"

import { format } from "date-fns"
import { es } from "date-fns/locale"

import { AlertCircle, CalendarIcon, CheckCircle, Clock, Download, FileSpreadsheet, FileText, User, Users, XCircle } from "lucide-react"
import { Dispatch, SetStateAction } from "react"
import { useToast } from "@/hooks/use-toast";

type AsyncFunction = Promise<void>

type ButtonVariants = "default" | "outline"
type ButtonStyles = {
  backgroundColor?: string | undefined;
  color?: string | undefined;
}

interface SelectCourseProps {
  selectedCourse: string;
  selectedDate: Date
  courses: Courses[];
  setSelectedCourse: Dispatch<SetStateAction<string>>;
  setSelectedDate: Dispatch<SetStateAction<Date>>
}

interface StudentsListProps {
  students: Student[];
  selectedCourse: string;
  selectedDate: Date;
  loadingStudentList: boolean;
  saveAttendance: () => AsyncFunction;
  downloadExcel: () => void;
  getStudentAttendanceStatus: (studentId: string) => EstadoAsistencia;
  getAttendanceButtonVariant: (status: string, currentStatus: string) => ButtonVariants;
  getAttendanceButtonStyle: (status: string, currentStatus: string) => ButtonStyles;
  updateStudentAttendance: (studentId: string, estado: EstadoAsistencia) => void;
  isDraggable?: boolean;
  courseName?: string;
}

function SelectCourses({
  selectedCourse,
  selectedDate,
  courses,
  setSelectedCourse,
  setSelectedDate
}: SelectCourseProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="text-sm font-medium mb-2 block">Curso</label>
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger>
            <SelectValue placeholder="Selecciona un curso" />
          </SelectTrigger>
          <SelectContent>
            {courses.length === 0 && <p className="p-2 text-muted-foreground text-md">No hay cursos</p>}
            {courses.map((course) => (
              <SelectItem key={course.curso_id} value={course.curso_id}>
                {course.curso_ciclo ? `${course.curso_ciclo} - ${course.curso_nombre}` : `${course.curso_codigo} - ${course.curso_nombre}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="text-sm font-medium mb-2 block">Fecha</label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !selectedDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, "dd/MM/yyyy", { locale: es }) : "Seleccionar fecha"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              initialFocus
              className="rounded-md border pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}

function StudentsList({
  students,
  selectedCourse,
  selectedDate,
  loadingStudentList,
  saveAttendance,
  downloadExcel,
  getStudentAttendanceStatus,
  getAttendanceButtonVariant,
  getAttendanceButtonStyle,
  updateStudentAttendance,
  isDraggable = false,
  courseName = ""
}: StudentsListProps) {
  const { toast } = useToast();

  const exportAttendanceToPDF = () => {
    toast({ title: "Exportando PDF...", description: "Funcionalidad disponible pronto" });
  };

  const exportAttendanceToExcel = () => {
    toast({ title: "Exportando Excel...", description: "Funcionalidad disponible pronto" });
  };

  return (
    <>
      {selectedCourse && students.length > 0 && (
        <div id="attendance-list-container" className="space-y-4">
          <div className="flex justify-between items-center">
            <h4 className="font-semibold">Lista de Estudiantes</h4>
            <div className="flex gap-2">
              <Button onClick={saveAttendance} disabled={loadingStudentList}>
                {loadingStudentList ? "Guardando..." : "Guardar Asistencia"}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Descargar
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-background">
                  <DropdownMenuItem onClick={exportAttendanceToPDF}>
                    <FileText className="h-4 w-4 mr-2" />
                    Descargar PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={exportAttendanceToExcel}>
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Descargar Excel
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div className="space-y-3">
            {students.map((student) => {
              const currentStatus = getStudentAttendanceStatus(student.id)
              return (
                <div
                  key={student.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <User className="w-6 h-6 flex-shrink-0" />
                    <p className="font-medium truncate">{student.nombre} {student.apellido}</p>
                  </div>

                  <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
                    <Button
                      size="sm"
                      variant={getAttendanceButtonVariant('presente', currentStatus)}
                      style={getAttendanceButtonStyle('presente', currentStatus)}
                      onClick={() => updateStudentAttendance(student.id, 'presente')}
                      className="text-xs sm:text-sm"
                    >
                      <CheckCircle className="h-4 w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Presente</span>
                      <span className="sm:hidden">P</span>
                    </Button>

                    <Button
                      size="sm"
                      variant={getAttendanceButtonVariant('ausente', currentStatus)}
                      style={getAttendanceButtonStyle('ausente', currentStatus)}
                      onClick={() => updateStudentAttendance(student.id, 'ausente')}
                      className="text-xs sm:text-sm"
                    >
                      <XCircle className="h-4 w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Ausente</span>
                      <span className="sm:hidden">A</span>
                    </Button>

                    <Button
                      size="sm"
                      variant={getAttendanceButtonVariant('ausente_justificado', currentStatus)}
                      style={getAttendanceButtonStyle('ausente_justificado', currentStatus)}
                      onClick={() => updateStudentAttendance(student.id, 'ausente_justificado')}
                      className="text-xs sm:text-sm"
                    >
                      <AlertCircle className="h-4 w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Justificado</span>
                      <span className="sm:hidden">J</span>
                    </Button>

                    <Button
                      size="sm"
                      variant={getAttendanceButtonVariant('ausente_injustificado', currentStatus)}
                      style={getAttendanceButtonStyle('ausente_injustificado', currentStatus)}
                      onClick={() => updateStudentAttendance(student.id, 'ausente_injustificado')}
                      className="text-xs sm:text-sm"
                    >
                      <Clock className="h-4 w-4 sm:mr-1" />
                      <span className="hidden sm:inline">Injustificado</span>
                      <span className="sm:hidden">I</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedCourse && students.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p>No hay estudiantes matriculados en este curso</p>
        </div>
      )}
    </>
  )
}

StudentsList.Courses = SelectCourses;

export default StudentsList;
