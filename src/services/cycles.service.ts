import supabase from "@/integrations/supabase/client";
import { AcademicCycle } from "@/models/interfaces/cycles";
import { CreateCycleData } from "@/models/dto/periods/create-cycle.dto";

export interface PromotionValidationResult {
  canBePromoted: boolean;
  reason: string | null;
  coursesInProgress: number;
  coursesRetiredOrFailed: number;
}

/**
 * Validates if a student can be promoted to a new period based on their current course states.
 * 
 * Rules:
 * - Cannot promote if has any course "en proceso" (in progress)
 * - Cannot promote if has more than 1 course "retirado" or "desaprobado"
 * - Can promote if all courses are "aprobado" or "sobresaliente"
 * - Can promote if has at most 1 "retirado" or "desaprobado" course
 */
export async function validateStudentPromotion(
  studentId: string,
  currentPeriod: string
): Promise<PromotionValidationResult> {
  try {
    // Parse period to get año and ciclo
    const [añoStr, ciclo] = currentPeriod.split('-');
    const año = parseInt(añoStr);

    // Get the active matricula for this student in the current period
    const { data: matricula, error: matriculaError } = await supabase
      .from('matriculas')
      .select('id, id_curso')
      .eq('id_estudiante', studentId)
      .eq('año', año)
      .eq('ciclo_academico', ciclo)
      .eq('estado', 'activo')
      .maybeSingle();

    if (matriculaError) {
      throw new Error(`Error al obtener matrícula: ${matriculaError.message}`);
    }

    // If no active matricula or no courses enrolled, can be promoted
    if (!matricula || !matricula.id_curso || matricula.id_curso.length === 0) {
      return {
        canBePromoted: true,
        reason: null,
        coursesInProgress: 0,
        coursesRetiredOrFailed: 0,
      };
    }

    const enrolledCourseIds = matricula.id_curso as string[];

    // Get historial_notas for these courses in the current period
    const { data: grades, error: gradesError } = await supabase
      .from('historial_notas')
      .select('id, id_curso, condicion, curso_nombre')
      .eq('id_estudiante', studentId)
      .eq('ciclo', currentPeriod);

    if (gradesError) {
      throw new Error(`Error al obtener historial de notas: ${gradesError.message}`);
    }

    // Create a map of course_id -> condicion
    const gradesByCoursId = new Map<string, string | null>();
    (grades || []).forEach((grade) => {
      if (grade.id_curso) {
        gradesByCoursId.set(grade.id_curso, grade.condicion);
      }
    });

    // Count courses in different states
    let coursesInProgress = 0;
    let coursesRetiredOrFailed = 0;

    for (const courseId of enrolledCourseIds) {
      const condicion = gradesByCoursId.get(courseId);
      
      // If course has no grade record or condicion is null/"en proceso", it's in progress
      if (!condicion || condicion === 'en proceso') {
        coursesInProgress++;
      } else if (condicion === 'retirado' || condicion === 'desaprobado') {
        coursesRetiredOrFailed++;
      }
      // "aprobado" and "sobresaliente" are fine
    }

    // Apply business rules
    if (coursesInProgress > 0) {
      return {
        canBePromoted: false,
        reason: `No se puede promover: el estudiante tiene ${coursesInProgress} curso(s) aún "En curso"`,
        coursesInProgress,
        coursesRetiredOrFailed,
      };
    }

    if (coursesRetiredOrFailed > 1) {
      return {
        canBePromoted: false,
        reason: `No se puede promover: el estudiante tiene ${coursesRetiredOrFailed} cursos retirados/desaprobados (máximo permitido: 1)`,
        coursesInProgress,
        coursesRetiredOrFailed,
      };
    }

    return {
      canBePromoted: true,
      reason: null,
      coursesInProgress,
      coursesRetiredOrFailed,
    };
  } catch (error) {
    throw new Error(`Error validando promoción: ${(error as Error).message}`);
  }
}

/**
 * Gets the current active period for a student
 */
export async function getStudentCurrentPeriod(studentId: string): Promise<string | null> {
  const { data: activeMatricula, error } = await supabase
    .from('matriculas')
    .select('*')
    .eq('id_estudiante', studentId)
    .eq('estado', 'activo')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !activeMatricula) {
    return null;
  }

  return `${activeMatricula.año}-${activeMatricula.ciclo_academico}`;
}

export async function getAllCycles(): Promise<AcademicCycle[]> {
  const { data, error } = await supabase
    .from('ciclos_academicos')
    .select('*')
    .order('año', { ascending: false })
    .order('numero_ciclo', { ascending: true });

  if (error) throw new Error(`Error al obtener ciclos: ${error.message}`);
  return data || [];
}

export async function getActiveCycles(): Promise<AcademicCycle[]> {
  const { data, error } = await supabase
    .from('ciclos_academicos')
    .select('*')
    .eq('activo', true)
    .order('año', { ascending: false })
    .order('numero_ciclo', { ascending: true });

  if (error) throw new Error(`Error al obtener ciclos activos: ${error.message}`);
  return data || [];
}

export async function createCycle(cycleData: CreateCycleData): Promise<AcademicCycle> {
  // Validate format
  const validRomanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  if (!validRomanNumerals.includes(cycleData.numero_ciclo)) {
    throw new Error('El número de ciclo debe ser un número romano válido (I, II, III, IV, V, VI)');
  }

  const nombre = `${cycleData.año}-${cycleData.numero_ciclo}`;

  const { data, error } = await supabase
    .from('ciclos_academicos')
    .insert({
      nombre,
      año: cycleData.año,
      numero_ciclo: cycleData.numero_ciclo,
      activo: cycleData.activo ?? true,
      fecha_inicio: cycleData.fecha_inicio || null,
      fecha_fin: cycleData.fecha_fin || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`El ciclo ${nombre} ya existe`);
    }
    throw new Error(`Error al crear ciclo: ${error.message}`);
  }

  return data;
}

export async function updateCycle(id: string, updates: Partial<CreateCycleData>): Promise<AcademicCycle> {
  const updateData: Record<string, any> = {};
  
  if (updates.activo !== undefined) updateData.activo = updates.activo;
  if (updates.fecha_inicio !== undefined) updateData.fecha_inicio = updates.fecha_inicio;
  if (updates.fecha_fin !== undefined) updateData.fecha_fin = updates.fecha_fin;

  const { data, error } = await supabase
    .from('ciclos_academicos')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(`Error al actualizar ciclo: ${error.message}`);
  return data;
}

export async function toggleCycleStatus(id: string, activo: boolean): Promise<void> {
  const { error } = await supabase
    .from('ciclos_academicos')
    .update({ activo })
    .eq('id', id);

  if (error) throw new Error(`Error al cambiar estado del ciclo: ${error.message}`);
}

export async function deleteCycle(id: string): Promise<void> {
  const { error } = await supabase
    .from('ciclos_academicos')
    .delete()
    .eq('id', id);

  if (error) throw new Error(`Error al eliminar ciclo: ${error.message}`);
}

// Promote student to a new cycle
export async function promoteStudentToCycle(
  studentId: string,
  targetCycleNombre: string,
  courseIds?: string[]
): Promise<void> {
  // Parse cycle name to get año and ciclo
  const [año, ciclo] = targetCycleNombre.split('-');
  const añoNum = parseInt(año);

  if (!añoNum || !ciclo) {
    throw new Error('Formato de ciclo inválido');
  }

  // Check if student already has a matricula in target cycle
  const { data: existingMatricula } = await supabase
    .from('matriculas')
    .select('id')
    .eq('id_estudiante', studentId)
    .eq('año', añoNum)
    .eq('ciclo_academico', ciclo)
    .maybeSingle();

  if (existingMatricula) {
    throw new Error(`El estudiante ya tiene una matrícula en el ciclo ${targetCycleNombre}`);
  }

  // Create new matricula
  const { error } = await supabase
    .from('matriculas')
    .insert({
      id_estudiante: studentId,
      año: añoNum,
      ciclo_academico: ciclo,
      estado: 'activo',
      id_curso: courseIds || [],
    });

  if (error) throw new Error(`Error al promover estudiante: ${error.message}`);
}
