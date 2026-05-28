import { EstadoAsistencia, StudentStatus } from "../types/enums";

export interface StudentProps {
  id: string;
  nombre: string;
  apellido: string;
}

export interface Student extends StudentProps {
  dni: string;
  email?: string;
  telefono?: string;
  fecha_nacimiento?: string;
  estado: StudentStatus;
}

export interface StudentRendimiento extends Student {
  fechaInscripcion: string | null;
  cursosActuales: string[];
  cursosAprobados: number;
  cursosDesaprobados: number;
  promedioGeneral: number;
  asistenciaSesiones: {
    session: string;
    estado: EstadoAsistencia;
  }[];
}

export interface TopStudent extends Student {
  promedioNotas: number;
  porcentajeAsistencia: number;
  puntajeFinal: number;
}

export interface Course {
  id: string;
  nombre: string;
  codigo: string;
  ciclo: number;
}
