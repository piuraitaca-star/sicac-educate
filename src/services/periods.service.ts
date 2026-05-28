import supabase from "@/integrations/supabase/client";
import { PeriodData, StudentData } from "@/models/interfaces/gestion-academica";

export async function getPeriods(): Promise<PeriodData[]> {
  try {
    const { data, error } = await supabase
      .from('matriculas')
      .select('ciclo_academico, año')
      .order('año', { ascending: false })
      .order('ciclo_academico', { ascending: false });

    if (error) return [];

    if (data) {
      const uniquePeriods: PeriodData[] = Array.from(
        new Set(data.map((item: any) => `${item.año}-${item.ciclo_academico}`))
      ).map(period => {
        const [año, ciclo] = String(period).split('-');
        return { value: period, label: `${año} - ${ciclo}` };
      });
      return uniquePeriods;
    }

  } catch (error) {
    throw `Error al obtener los periodos ${(error as Error).message}`;
  }
}

export async function getStudentsByPeriod(año: string, ciclo: string): Promise<StudentData[] | null> {
  try {
    const { data: matriculasData, error: matriculasError } = await supabase
      .from('matriculas')
      .select('id_estudiante')
      .eq('año', parseInt(año))
      .eq('ciclo_academico', ciclo);

    if (matriculasError) throw matriculasError;

    if (matriculasData && matriculasData.length > 0) {
      const studentIds = matriculasData.map(matricula => matricula.id_estudiante);

      const { data: studentsData, error: studentsError } = await supabase
        .from('estudiantes')
        .select('id, nombre, apellido, dni, estado')
        .in('id', studentIds);

      if (studentsError) throw studentsError;

      const studentsMap = new Map<string, StudentData>();
      studentsData?.forEach(student => {
        if (!studentsMap.has(student.id)) {
          studentsMap.set(student.id, {
            id: student.id,
            nombre: student.nombre,
            apellido: student.apellido,
            dni: student.dni,
            estado: student.estado
          });
        }
      });

      const studentData = Array.from(studentsMap.values());
      return studentData;
    }
  } catch (error) {
    throw `Error al obtener a los estudiantes: ${(error as Error).message}`;
  }
}

export function getEstadoBadgeVariant(estado: string) {
  const variantsMap = {
    "activo": "default",
    "graduado": "secondary",
    "retirado": "destructive",
    "reserva matricula": "outline",
    "en_pausa": "outline"
  }
  return variantsMap[estado] || "outline";
}
