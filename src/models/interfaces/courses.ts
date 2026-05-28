import { EstadoAsistencia, GradeCondition } from "../types/enums";

export interface Course {
  id: string;
  nombre: string;
  codigo: string;
  ciclo: string;
}

export interface StudentCourse extends Course {
  descripcion: string;
  profesor_id: string;
  profesor?: {
    nombre: string;
    apellido: string;
  } | null;
}

export interface Courses {
  curso_id: string;
  curso_nombre: string;
  curso_codigo: string;
  curso_ciclo?: string;
  estudiantes_count: number;
  sesiones_programadas?: number;
}

export interface CourseHistory {
  id: string;
  curso_nombre: string;
  año?: number;
  temporada?: string;
  nota: number;
  condicion: GradeCondition;
  estado?: string;
  ciclo: string;
}

export interface AttendanceRecord {
  id_estudiante: string;
  estado: EstadoAsistencia;
}

export interface TeacherMetrics {
  totalCourses: number;
  totalStudents: number;
  attendanceAverage: number;
}
