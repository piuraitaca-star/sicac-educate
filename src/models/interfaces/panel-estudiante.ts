import { GradeCondition } from "../types/enums";

export interface StudentDashboardData {
  studentId: string;
  nombre: string;
  apellido: string;
  estado: string;
  promedioGeneral: number;
  cursosActuales: number;
  cursosAprobados: number;
  porcentajeAsistencia: number;
}

export interface StudentGrade {
  id: string;
  cursoNombre: string;
  cursoCodigo: string;
  nota: number | null;
  condicion: GradeCondition | null;
  ciclo: string;
  temporada: string;
  año: number;
  profesorNombre?: string;
}

export interface StudentGradeData {
  id: string;
  nombre: string;
  apellido: string;
  nota: number | null;
  condicion: GradeCondition | null;
  asistencia_promedio: number;
  nota_final: number;
  estado: string; // Student status (activo, retirado, etc.)
}

export interface EvaluationField {
  id: string;
  name: string;
  description?: string;
  weight: number;
  editing?: boolean;
  es_parcial?: boolean;
}

// Config for the Parcial field (now editable)
export interface ParcialConfig {
  name: string;
  description: string;
  weight: number;
  editing: boolean;
}

export interface StudentGradeExtended extends StudentGradeData {
  parcial: number | null;
  parcialConfig: ParcialConfig;
  evaluationFields: EvaluationField[];
  evaluations: Record<string, number>;
}

// Detailed evaluation for students to see
export interface EvaluationDetail {
  id: string;
  nombre_campo: string;
  descripcion?: string;
  peso: number;
  nota: number | null;
  es_parcial: boolean;
  orden: number;
}

// Student grade with evaluation details
export interface StudentGradeWithDetails extends StudentGrade {
  evaluaciones: EvaluationDetail[];
}

export interface StudentCourse {
  id: string;
  cursoId: string;
  nombre: string;
  codigo: string;
  ciclo: string;
  profesorNombre: string;
  profesorApellido: string;
  notaFinal: number;
  condicion: GradeCondition;
  estado: string;
}

export interface StudentEnrollment {
  id: string;
  cicloAcademico: string;
  año: number;
  fechaMatricula: string;
  estado: string;
  cursos: string[];
}

export interface CurriculumCourse {
  id: string;
  nombre: string;
  codigo: string;
  ciclo: string;
  estado: 'sobresaliente' | 'aprobado' | 'en_proceso' | 'desaprobado' | 'cursando' | 'pendiente';
  nota: number | null;
}

export interface PendingCourse {
  id: string;
  nombre: string;
  codigo: string;
  ciclo: string;
}
