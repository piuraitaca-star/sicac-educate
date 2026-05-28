import { UserRole } from "../../types/enums";

export interface CreateAccountData {
  email: string;
  nombre: string;
  apellido: string;
  role: Omit<UserRole, "gestion_academica">;
  dni?: string;
  fecha_nacimiento?: string;
  telefono?: string;
  direccion?: string;
  ocupacion?: string;
  año_ciclo?: string; // e.g., "2025-I" - used for automatic matricula creation
  cursos?: string[];  // Array of course IDs to enroll student
}

export interface CreateAccountResponse {
  success: boolean;
  userId?: string;
  emailSent?: boolean;
  message?: string;
  error?: string;
}
