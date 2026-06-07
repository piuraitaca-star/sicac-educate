export interface AcademicCycle {
  id: string;
  nombre: string;
  año: number;
  numero_ciclo: string;
  activo: boolean;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  created_at: string;
  updated_at: string;
}
