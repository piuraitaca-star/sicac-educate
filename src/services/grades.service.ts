import supabase from "@/integrations/supabase/client";
import { format } from "date-fns";
import type { StudentGradeData } from "@/models/interfaces/panel-estudiante";
export type { StudentGradeData } from "@/models/interfaces/panel-estudiante";

/**
 * Calcula la nota final usando ponderaciones:
 * Nota Final = Σ(Nota_i × Peso_i)
 * Los pesos deben sumar 100%
 */
export function calculateFinalGrade(
  evaluations: { nota: number; peso: number }[]
): number {
  if (!evaluations || evaluations.length === 0) return 0;
  
  const totalWeight = evaluations.reduce((sum, e) => sum + e.peso, 0);
  if (totalWeight === 0) return 0;
  
  const weightedSum = evaluations.reduce((sum, e) => sum + (e.nota * e.peso), 0);
  // Normalizar si los pesos no suman exactamente 100
  const normalizedGrade = (weightedSum / totalWeight) * 100;
  
  return Number(Math.min(20, Math.max(0, normalizedGrade / 5)).toFixed(2)); // Escala 0-20
}

/**
 * Calcula la nota final simple (para compatibilidad con el sistema actual)
 * La asistencia NO se suma como nota, se usa como criterio de aprobación
 */
export function calculateSimpleFinalGrade(nota: number): number {
  return Number(Math.min(20, Math.max(0, nota)).toFixed(2));
}

/**
 * Determina la condición académica basada en la nota final y asistencia
 * La asistencia menor a 70% resulta en desaprobación automática (criterio independiente)
 * 
 * Estados:
 * - 0-10: Desaprobado
 * - 11-13: En proceso
 * - 14-15: Aprobado
 * - 16-20: Sobresaliente
 */
export function determineCondition(
  notaFinal: number, 
  estado: string,
  asistenciaPromedio?: number
): 'aprobado' | 'desaprobado' | 'en proceso' | 'sobresaliente' | 'retirado' {
  if (estado === 'retirado') return 'retirado';
  
  // Si la asistencia es 0%, desaprobado automático
  if (asistenciaPromedio !== undefined && asistenciaPromedio === 0) {
    return 'desaprobado';
  }
  
  // Lógica de 4 estados basada en la nota (cuando asistencia > 0%)
  // 16-20: Sobresaliente
  if (notaFinal >= 16) return 'sobresaliente';
  // 14-15: Aprobado
  if (notaFinal >= 14) return 'aprobado';
  // 11-13: En proceso
  if (notaFinal >= 11) return 'en proceso';
  // 0-10: Desaprobado
  return 'desaprobado';
}

/**
 * Calcula el porcentaje de asistencia correctamente:
 * %Asistencia = (DíasAsistidos + DíasJustificados) / TotalDíasClase * 100
 */
export function calculateAttendancePercentage(
  diasPresente: number,
  diasJustificados: number,
  totalDiasClase: number
): number {
  if (totalDiasClase === 0) return 0;
  
  const diasContados = diasPresente + diasJustificados;
  const porcentaje = (diasContados / totalDiasClase) * 100;
  
  return Number(Math.min(100, Math.max(0, porcentaje)).toFixed(2));
}

/**
 * Obtiene los estudiantes de un curso con sus notas y asistencia
 */
export interface StudentGradeDataWithDetails extends StudentGradeData {
  historial_nota_id?: string;
  evaluaciones_detalle?: {
    id: string;
    nombre_campo: string;
    descripcion: string | null;
    peso: number;
    nota: number | null;
    es_parcial: boolean;
    orden: number;
  }[];
}

export async function getCourseStudentsWithGrades(courseId: string): Promise<StudentGradeDataWithDetails[]> {
  try {
    // Obtener datos del curso incluyendo sesiones programadas
    const { data: courseData, error: courseError } = await supabase
      .from('cursos')
      .select('sesiones_programadas')
      .eq('id', courseId)
      .single();

    if (courseError) {
      console.error('Error fetching course data:', courseError);
    }

    // Usar sesiones programadas del curso, o default de 16
    const sesionesProgramadas = courseData?.sesiones_programadas || 16;

    // Obtener estudiantes matriculados en el curso
    const { data: matriculas, error: matriculasError } = await supabase
      .from('matriculas')
      .select('id_estudiante')
      .contains('id_curso', [courseId])
      .eq('estado', 'activo');

    if (matriculasError) throw matriculasError;
    if (!matriculas || matriculas.length === 0) return [];

    const studentIds = matriculas.map(m => m.id_estudiante);

    // Obtener datos de estudiantes
    const { data: students, error: studentsError } = await supabase
      .from('estudiantes')
      .select('id, nombre, apellido, estado')
      .in('id', studentIds);

    if (studentsError) throw studentsError;

    // Obtener notas del historial con detalles de evaluación
    const { data: grades, error: gradesError } = await supabase
      .from('historial_notas')
      .select('id, id_estudiante, nota, condicion')
      .eq('id_curso', courseId)
      .in('id_estudiante', studentIds);

    if (gradesError) throw gradesError;

    // Obtener detalles de evaluación para todas las notas
    const gradeIds = grades?.map(g => g.id) || [];
    let evaluacionesMap: Record<string, {
      id: string;
      historial_nota_id: string;
      nombre_campo: string;
      descripcion: string | null;
      peso: number;
      nota: number | null;
      es_parcial: boolean | null;
      orden: number | null;
      created_at: string | null;
      updated_at: string | null;
    }[]> = {};
    
    if (gradeIds.length > 0) {
      const { data: evaluacionesData, error: evalError } = await supabase
        .from('evaluaciones_detalle')
        .select('*')
        .in('historial_nota_id', gradeIds)
        .order('orden');
      
      if (!evalError && evaluacionesData) {
        evaluacionesData.forEach(e => {
          if (!evaluacionesMap[e.historial_nota_id]) {
            evaluacionesMap[e.historial_nota_id] = [];
          }
          evaluacionesMap[e.historial_nota_id].push(e);
        });
      }
    }

    // Calcular asistencia por estudiante
    const studentsWithData = await Promise.all(
      students.map(async (student) => {
        // Obtener asistencias del estudiante
        const { data: asistencias } = await supabase
          .from('asistencias')
          .select('estado')
          .eq('id_estudiante', student.id)
          .eq('id_curso', courseId);

        const presentes = asistencias?.filter(a => a.estado === 'presente').length || 0;
        const justificados = asistencias?.filter(a => a.estado === 'ausente_justificado').length || 0;
        
        // Calcular asistencia usando las sesiones programadas del curso
        const asistenciaPromedio = calculateAttendancePercentage(presentes, justificados, sesionesProgramadas);

        // Buscar nota existente
        const gradeRecord = grades?.find(g => g.id_estudiante === student.id);
        const nota = gradeRecord?.nota || null;
        const notaFinal = nota !== null ? calculateSimpleFinalGrade(nota) : 0;

        return {
          id: student.id,
          nombre: student.nombre,
          apellido: student.apellido,
          nota,
          asistencia_promedio: asistenciaPromedio,
          nota_final: notaFinal,
          condicion: gradeRecord?.condicion || null,
          estado: student.estado,
          historial_nota_id: gradeRecord?.id,
          evaluaciones_detalle: gradeRecord?.id ? evaluacionesMap[gradeRecord.id] || [] : []
        };
      })
    );

    return studentsWithData;
  } catch (error) {
    console.error('Error fetching course students with grades:', error);
    throw error;
  }
}

interface EvaluationDetailInput {
  nombre_campo: string;
  descripcion?: string;
  peso: number;
  nota: number;
  es_parcial: boolean;
  orden: number;
}

/**
 * Guarda o actualiza las notas de los estudiantes (legacy)
 */
export async function saveStudentGrades(
  courseId: string,
  profesorId: string,
  grades: { studentId: string; nota: number; asistenciaPromedio: number; estado: string }[]
) {
  try {
    const año = new Date().getFullYear();
    const ciclo = format(new Date(), 'yyyy-I');

    for (const grade of grades) {
      const notaFinal = calculateSimpleFinalGrade(grade.nota);
      const condicion = determineCondition(notaFinal, grade.estado, grade.asistenciaPromedio);

      const { data: student } = await supabase
        .from('estudiantes')
        .select('nombre, apellido')
        .eq('id', grade.studentId)
        .single();

      const { data: curso } = await supabase
        .from('cursos')
        .select('nombre, ciclo')
        .eq('id', courseId)
        .single();

      if (!student || !curso) continue;

      const { data: existing } = await supabase
        .from('historial_notas')
        .select('id')
        .eq('id_estudiante', grade.studentId)
        .eq('id_curso', courseId)
        .eq('año', año)
        .maybeSingle();

      const gradeData = {
        id_estudiante: grade.studentId,
        id_curso: courseId,
        profesor_id: profesorId,
        nota: notaFinal,
        condicion,
        año,
        ciclo: curso.ciclo || ciclo,
        temporada: format(new Date(), 'yyyy-I'),
        nombre_estudiante: student.nombre,
        apellidos_estudiante: student.apellido,
        curso_nombre: curso.nombre,
        estado: grade.estado as 'activo' | 'en pausa' | 'graduado' | 'reserva de matricula' | 'retirado'
      };

      if (existing) {
        await supabase
          .from('historial_notas')
          .update(gradeData)
          .eq('id', existing.id);
      } else {
        await supabase
          .from('historial_notas')
          .insert([gradeData]);
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Error saving grades:', error);
    throw error;
  }
}

/**
 * Guarda las notas de los estudiantes con evaluaciones detalladas
 */
export async function saveStudentGradesWithDetails(
  courseId: string,
  profesorId: string,
  grades: {
    studentId: string;
    nota: number;
    asistenciaPromedio: number;
    estado: string;
    evaluaciones: EvaluationDetailInput[];
  }[]
) {
  try {
    const año = new Date().getFullYear();
    const ciclo = format(new Date(), 'yyyy-I');

    for (const grade of grades) {
      const notaFinal = calculateSimpleFinalGrade(grade.nota);
      const condicion = determineCondition(notaFinal, grade.estado, grade.asistenciaPromedio);

      const { data: student } = await supabase
        .from('estudiantes')
        .select('nombre, apellido')
        .eq('id', grade.studentId)
        .single();

      const { data: curso } = await supabase
        .from('cursos')
        .select('nombre, ciclo')
        .eq('id', courseId)
        .single();

      if (!student || !curso) continue;

      // Check for existing record
      const { data: existing } = await supabase
        .from('historial_notas')
        .select('id')
        .eq('id_estudiante', grade.studentId)
        .eq('id_curso', courseId)
        .eq('año', año)
        .maybeSingle();

      const gradeData = {
        id_estudiante: grade.studentId,
        id_curso: courseId,
        profesor_id: profesorId,
        nota: notaFinal,
        condicion,
        año,
        ciclo: curso.ciclo || ciclo,
        temporada: format(new Date(), 'yyyy-I'),
        nombre_estudiante: student.nombre,
        apellidos_estudiante: student.apellido,
        curso_nombre: curso.nombre,
        estado: grade.estado as 'activo' | 'en pausa' | 'graduado' | 'reserva de matricula' | 'retirado'
      };

      let historialNotaId: string;

      if (existing) {
        await supabase
          .from('historial_notas')
          .update(gradeData)
          .eq('id', existing.id);
        historialNotaId = existing.id;
      } else {
        const { data: inserted, error: insertError } = await supabase
          .from('historial_notas')
          .insert([gradeData])
          .select('id')
          .single();
        
        if (insertError || !inserted) {
          console.error('Error inserting grade:', insertError);
          continue;
        }
        historialNotaId = inserted.id;
      }

      // Delete existing evaluation details
      await supabase
        .from('evaluaciones_detalle')
        .delete()
        .eq('historial_nota_id', historialNotaId);

      // Insert new evaluation details
      if (grade.evaluaciones.length > 0) {
        const evaluacionesData = grade.evaluaciones.map(e => ({
          historial_nota_id: historialNotaId,
          nombre_campo: e.nombre_campo,
          descripcion: e.descripcion || null,
          peso: e.peso,
          nota: e.nota,
          es_parcial: e.es_parcial,
          orden: e.orden
        }));

        const { error: evalError } = await supabase
          .from('evaluaciones_detalle')
          .insert(evaluacionesData);

        if (evalError) {
          console.error('Error inserting evaluations:', evalError);
        }
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Error saving grades with details:', error);
    throw error;
  }
}

/**
 * Obtiene los detalles de evaluación de una nota
 */
export async function getGradeEvaluationDetails(historialNotaId: string) {
  const { data, error } = await supabase
    .from('evaluaciones_detalle')
    .select('*')
    .eq('historial_nota_id', historialNotaId)
    .order('orden');

  if (error) {
    console.error('Error fetching evaluation details:', error);
    return [];
  }

  return data || [];
}
