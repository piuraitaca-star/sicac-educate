import * as z from "zod";

export const createTeacherSchema = z.object({
  nombre: z.string().min(1, "El nombre es obligatorio"),
  apellido: z.string().min(1, "El apellido es obligatorio"),
  email: z.string().email("Email inválido").min(1, "El email es obligatorio"),
  dni: z.string().optional(),
  telefono: z.string().optional(),
});

export const createStudentAccountSchema = z.object({
  nombres: z.string().min(1, "Los nombres son obligatorios"),
  apellidos: z.string().min(1, "Los apellidos son obligatorios"),
  email: z.string().email("Email inválido"),
  dni: z.string().min(8, "El DNI debe tener al menos 8 dígitos"),
  fecha_nacimiento: z.string().min(1, "La fecha de nacimiento es obligatoria"),
  año_ciclo: z.string().min(1, "El ciclo es obligatorio"),
  telefono: z.string().optional(),
  direccion: z.string().optional(),
  ocupacion: z.string().optional(),
});

export type CreateTeacherData = z.infer<typeof createTeacherSchema>;
export type CreateStudentAccountData = z.infer<typeof createStudentAccountSchema>;
