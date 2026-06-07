import * as z from "zod";

export const newStudentSchema = z.object({
  nombres: z.string().min(1, 'Los nombres son obligatorios'),
  apellidos: z.string().min(1, 'Los apellidos son obligatorios'),
  dni: z.string().min(8, 'El DNI debe tener al menos 8 dígitos'),
  fecha_nacimiento: z.string().min(1, 'La fecha de nacimiento es obligatoria'),
  año_ciclo: z.enum(["2025-I", "2025-II", "2025-III", "2025-IV"], {
    required_error: "El ciclo es obligatorio"
  }),
  telefono: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  direccion: z.string().optional(),
  ocupacion: z.string().optional(),
});

export const newCourseSchema = z.object({
  nombre_curso: z.string().min(1, "El nombre del curso es obligatorio"),
  description: z.string().optional(),
  ciclo: z.string().min(1, "El ciclo es obligatorio"),
  codigo: z.string().min(1, "El código del curso es obligatorio"),
  profesor_id: z.string().min(1, "El profesor es obligatorio"),
});

export type NewStudentData = z.infer<typeof newStudentSchema>;
export type NewCourseData = z.infer<typeof newCourseSchema>;
