import { UserRole } from "../types/enums";

interface BaseUser {
  id: string;
  user_id?: string;
  email?: string;
  rol?: UserRole;
  update_at?: string | null;
  created_at?: string | null;
}

export interface User extends BaseUser {
  nombre: string;
  apellido: string;
}

export interface Profile extends BaseUser {
  avatar_url?: string;
  telefono?: string;
  bio?: string;
}

export interface Student extends User {
  dni: string;
  telefono?: string;
  fecha_nacimiento?: string;
  ocupacion?: string;
  estado: "activo" | "en pausa" | "graduado" | "reserva de matricula" | "retirado";
}
