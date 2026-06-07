import supabase from "@/integrations/supabase/client";
import * as z from "zod";

import { Student, StudentRendimiento, TopStudent } from "@/models/interfaces/gestion-estudiante";
import { NewStudentData } from "@/models/schemas/gestionSchemas";
import { CourseHistory } from "@/models/interfaces/courses";
import { getAllCycles } from "@/services/cycles.service";
import { CurriculumCourse, EvaluationDetail, PendingCourse, StudentCourse, StudentDashboardData, StudentEnrollment, StudentGrade, StudentGradeWithDetails } from "@/models/interfaces/panel-estudiante";
import { UUID } from "crypto";

export async function createStudent(values: NewStudentData) {
  try {
    const [año, ciclo] = values.año_ciclo.split('-');
    const añoNum = parseInt(año);

    if (!añoNum || !ciclo) {
      throw new Error('Formato de año/ciclo inválido. Use el formato: 2024-I');
    }

    // First, create the student
    const { data: studentData, error: studentError } = await supabase
      .from('estudiantes')
      .insert([
        {
          nombre: values.nombres,
          apellido: values.apellidos,
          dni: values.dni,
          fecha_nacimiento: values.fecha_nacimiento,
          telefono: values.telefono || null,
          email: values.email || null,
          direccion: values.direccion || null,
          ocupacion: values.ocupacion || null,
        }
      ])
      .select()
      .single();

    if (studentError) throw studentError;

    await createRegistration(
      studentData.id,
      añoNum,
      ciclo
    );
  } catch (error) {
    console.error('Error creating student:', error);
  }
}

export async function createRegistration(
  studentId: string,
  year: number,
  cycle: string
) {
  try {
    const { error: matriculaError } = await supabase
      .from("matriculas")
      .insert([
        {
          id_estudiante: studentId,
          año: year,
          ciclo_academico: cycle,
          estado: 'activo',
        }
      ]);
    if (matriculaError) throw matriculaError;
  } catch (error) {
    console.error('Error creating registration to student:', error);
  }
}

export async function getAllStudents(selectedPeriod: string): Promise<StudentRendimiento[]> {
  try {
    // Parse the period to get year and cycle
    const [periodYear, periodCycle] = selectedPeriod.split('-');
    
    // Get matriculas for the selected period first
    const { data: matriculas, error: matriculasError } = await supabase
      .from("matriculas")
      .select("*")
      .eq("año", parseInt(periodYear))
      .eq("ciclo_academico", periodCycle);
    if (matriculasError) throw `Error fetching matriculas data: ${matriculasError.message}`;
    
    // Get only students that have matriculas in this period
    const studentIdsInPeriod = matriculas?.map(m => m.id_estudiante).filter(Boolean) || [];
    
    if (studentIdsInPeriod.length === 0) {
      return [];
    }
    
    // Get students for this period only
    const { data: students, error: studentsError } = await supabase
      .from('estudiantes')
      .select('*')
      .in('id', studentIdsInPeriod)
      .order('apellido', { ascending: true });
    if (studentsError) throw `Error fetching students: ${studentsError.message}`;

    // Get all grades for the selected period
    const { data: historial, error: historialError } = await supabase
      .from("historial_notas")
      .select("*")
      .eq("ciclo", selectedPeriod);
    if (historialError) throw `Error fetching grades data: ${historialError.message}`;

    // Get all attendance records for students in this period
    const { data: attendanceData, error: attendanceError } = await supabase
      .from("asistencias")
      .select("*")
      .in("id_estudiante", studentIdsInPeriod)
      .order("fecha", { ascending: false });
    if (attendanceError) throw `Error fetching attendance data: ${attendanceError.message}`;

    // Get courses
    const { data: courses, error: coursesError } = await supabase
      .from("cursos")
      .select("id, nombre");
    if (coursesError) throw `Error fetching courses: ${coursesError.message}`;
    const coursesMap = new Map(courses?.map((course) => [course.id, course.nombre]) || []);

    // Process students data
    const processedStudents = students?.map((student) => {
      const studentGrades = historial?.filter((record) => record.id_estudiante === student.id) || [];
      const studentMatricula = matriculas?.find((m) => m.id_estudiante === student.id);
      const studentAttendance = attendanceData?.filter((att) => att.id_estudiante === student.id) || [];

      const approvedCourses = studentGrades.filter((g) => g.condicion === 'aprobado');
      const desaprobados = studentGrades.filter((g) => g.condicion === 'desaprobado');

      const notas_validas = studentGrades.filter((g) => g.nota !== null)
        .map((g => g.nota));
      const promedio_general = notas_validas.length > 0
        ? (notas_validas.reduce((a, b) => a + b, 0) / notas_validas.length)
        : 0;

      const actualCourses = studentMatricula?.id_curso
        ?.map((id) => coursesMap.get(id))
        .filter(Boolean) || [];

      // Group attendance by session number
      const attendanceBySession = studentAttendance.slice(0, 10)
        .map((att, i) => ({
          session: `session_${i + 1}`,
          estado: att.estado
        }));

      return {
        ...student,
        fechaInscripcion: student.created_at,
        cursosActuales: actualCourses,
        cursosAprobados: approvedCourses.length,
        cursosDesaprobados: desaprobados.length,
        promedioGeneral: promedio_general,
        asistenciaSesiones: attendanceBySession
      }
    });
    return processedStudents || [];
  } catch (error) {
    throw error;
  }
}

export async function getStudentData(studentId: string) {
  try {
    const { data, error } = await supabase
      .from('estudiantes')
      .select('*')
      .eq('id', studentId)
      .single();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching student:', error);
  }
}

export async function getStudentCourseHistory(studentId: string) {
  try {
    const { data, error } = await supabase
      .from('historial_notas')
      .select('*')
      .eq('id_estudiante', studentId)
      .order('año', { ascending: true })
      .order('temporada', { ascending: true });

    if (error) throw error;
    return data;
  } catch (error) {
    throw new Error('Error fetching course history: ' + error.message);
  }
}

export interface AvailableCoursesResult {
  courses: Course[];
  currentPeriod: string | null;
  hasActiveMatricula: boolean;
}

interface Course {
  id: string;
  nombre: string;
  codigo: string;
  ciclo: string | null;
  descripcion?: string | null;
  ocupacion?: string | null;
  profesor_id?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export async function getStudentAvailableCourses(studentId: string): Promise<AvailableCoursesResult> {
  try {
    // Obtener la matrícula activa MÁS RECIENTE del estudiante
    const { data: activeMatriculas, error: matriculaError } = await supabase
      .from('matriculas')
      .select('*')
      .eq('id_estudiante', studentId)
      .eq('estado', 'activo')
      .order('created_at', { ascending: false })
      .limit(1);

    if (matriculaError) throw matriculaError;
    
    // Si no hay matrícula activa, retornar vacío con información
    if (!activeMatriculas || activeMatriculas.length === 0) {
      return { courses: [], currentPeriod: null, hasActiveMatricula: false };
    }

    const activeMatricula = activeMatriculas[0];
    const currentPeriod = `${activeMatricula.año}-${activeMatricula.ciclo_academico}`;

    // Obtener cursos SOLO del período actual
    const { data: allCourses, error: coursesError } = await supabase
      .from('cursos')
      .select('*')
      .eq('ciclo', currentPeriod)
      .order('nombre', { ascending: true });

    if (coursesError) throw coursesError;

    // Obtener cursos aprobados
    const { data: approvedCourses, error: approvedError } = await supabase
      .from('historial_notas')
      .select('id_curso')
      .eq('id_estudiante', studentId)
      .eq('condicion', 'aprobado');

    if (approvedError) throw approvedError;

    const approvedCourseIds = new Set(approvedCourses?.map(ac => ac.id_curso) || []);
    const enrolledCourseIds = new Set(activeMatricula.id_curso || []);

    // Filtrar: excluir aprobados y ya inscritos
    const availableCoursesData = (allCourses?.filter(course =>
      !approvedCourseIds.has(course.id) && !enrolledCourseIds.has(course.id)
    ) || []) as Course[];

    return { 
      courses: availableCoursesData, 
      currentPeriod, 
      hasActiveMatricula: true 
    };
  } catch (error) {
    throw new Error('Error fetching available courses: ' + (error as Error).message);
  }
}

// Get courses student is currently enrolled in
export async function getStudentEnrolledCourses(studentId: string) {
  try {
    // Obtener la matrícula activa más reciente
    const { data: activeMatriculas, error: matriculaError } = await supabase
      .from('matriculas')
      .select('*')
      .eq('id_estudiante', studentId)
      .eq('estado', 'activo')
      .order('created_at', { ascending: false })
      .limit(1);

    if (matriculaError) throw matriculaError;

    if (!activeMatriculas || activeMatriculas.length === 0 || 
        !activeMatriculas[0].id_curso || activeMatriculas[0].id_curso.length === 0) {
      return [];
    }

    const activeMatricula = activeMatriculas[0];

    // Obtener detalles de los cursos inscritos
    const { data: courses, error: coursesError } = await supabase
      .from('cursos')
      .select('id, nombre, codigo, ciclo')
      .in('id', activeMatricula.id_curso)
      .order('nombre');

    if (coursesError) throw coursesError;

    return courses || [];
  } catch (error) {
    throw new Error('Error fetching enrolled courses: ' + (error as Error).message);
  }
}

export async function updateStudentData(studentId: string, updatedData: Student) {
  try {
    // Update student profile
    const { error: updateError } = await supabase
      .from('estudiantes')
      .update({
        nombre: updatedData.nombre,
        apellido: updatedData.apellido,
        telefono: updatedData.telefono,
        email: updatedData.email,
        fecha_nacimiento: updatedData.fecha_nacimiento,
      })
      .eq('id', studentId);

    if (updateError) throw updateError;
  } catch (error) {
    console.error('Error saving changes:', error);
  }
}

export async function enrollStudentInCourses(
  studentId: string,
  courseIds: string[],
) {
  try {
    // Obtener la matrícula activa más reciente
    const { data: activeMatriculas, error: fetchError } = await supabase
      .from("matriculas")
      .select("*")
      .eq("id_estudiante", studentId)
      .eq("estado", "activo")
      .order('created_at', { ascending: false })
      .limit(1);

    if (fetchError) {
      throw new Error(`Error al buscar matrícula: ${fetchError.message}`);
    }

    if (!activeMatriculas || activeMatriculas.length === 0) {
      throw new Error('No se encontró una matrícula activa. El estudiante debe ser promovido a un período primero.');
    }

    const existingMatricula = activeMatriculas[0];

    // Update existing matricula with new courses
    const existingCourses = existingMatricula.id_curso || [];
    const updatedCourses = [...existingCourses, ...courseIds];

    const { error: updateCourseError } = await supabase
      .from("matriculas")
      .update({ id_curso: updatedCourses })
      .eq("id", existingMatricula.id);
      
    if (updateCourseError) throw updateCourseError;
  } catch (error) {
    throw `Error enrolling student in courses: ${(error as Error).message}`;
  }
}

export function getDate(fecha_nacimiento: string) {
  const newDate = new Date(fecha_nacimiento + "T00:00:00");
  return newDate.toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

export async function getStudentTimeLine(studentId: string) {
  try {
    // Obtener información del estudiante
    const { data: studentData, error: studentError } = await supabase
      .from("estudiantes")
      .select("nombre, apellido")
      .eq("id", studentId)
      .single();
    if (studentError) throw studentError;

    // Obtener historial de notas del estudiante
    const { data: historial_notas, error } = await supabase
      .from("historial_notas")
      .select("*")
      .eq("id_estudiante", studentId)
      .order("año", { ascending: true });
    if (error) throw error;

    // Obtener ciclos académicos de la base de datos
    const cycles = await getAllCycles();
    const cycleOptions = cycles.map(c => c.nombre);

    // Agrupar por período usando ciclos dinámicos
    const periodsMap = new Map<string, CourseHistory[]>();
    historial_notas?.forEach((record) => {
      const periodKey = record.ciclo;
      if (!periodsMap.has(periodKey)) periodsMap.set(periodKey, []);

      periodsMap.get(periodKey)?.push({
        id: record.id,
        curso_nombre: record.curso_nombre,
        nota: record.nota,
        condicion: record.condicion,
        ciclo: record.ciclo
      });
    });

    // Crear array de períodos con cursos ordenados según ciclos dinámicos
    const timelineData = cycleOptions
      .filter((ciclo) => periodsMap.has(ciclo))
      .map((ciclo) => ({
        value: ciclo,
        label: ciclo,
        courses: periodsMap.get(ciclo) || []
      }));

    return { studentData, timelineData };
  } catch (error) {
    return { error };
  }
}

export async function getTopStudents(selectedPeriod: string): Promise<Omit<TopStudent, "dni">[]> {
  try {
    // Get all students
    const { data: estudiantesData, error: estudiantesError } = await supabase
      .from("estudiantes")
      .select("id, nombre, apellido, estado");

    if (estudiantesError) throw estudiantesError;

    // Get grades for selected period
    const { data: historialData, error: historialError } = await supabase
      .from("historial_notas")
      .select("id_estudiante, nota")
      .eq("ciclo", selectedPeriod);

    if (historialError) throw historialError;

    // Get attendance for all students
    const { data: asistenciasData, error: asistenciasError } = await supabase
      .from("asistencias")
      .select("id_estudiante, estado");

    if (asistenciasError) throw asistenciasError;

    // Calculate scores for each student
    const studentsWithScores = estudiantesData?.map(estudiante => {
      const studentGrades = historialData?.filter(h => h.id_estudiante === estudiante.id) || [];
      const notasValidas = studentGrades.filter(g => g.nota !== null).map(g => g.nota as number);
      const promedioNotas = notasValidas.length > 0
        ? notasValidas.reduce((a, b) => a + b, 0) / notasValidas.length
        : 0;

      const studentAttendance = asistenciasData?.filter(a => a.id_estudiante === estudiante.id) || [];
      const totalAsistencias = studentAttendance.length;
      const presentes = studentAttendance.filter(a => a.estado === "presente").length;
      const porcentajeAsistencia = totalAsistencias > 0 ? (presentes / totalAsistencias) * 100 : 0;

      // Puntaje final: 70% notas + 30% asistencia
      const puntajeFinal = (promedioNotas / 20 * 100 * 0.7) + (porcentajeAsistencia * 0.3);

      return {
        ...estudiante,
        promedioNotas,
        porcentajeAsistencia,
        puntajeFinal
      };
    }) || [];

    // Sort by score and take top 10
    const sortedStudents = studentsWithScores
      .filter(s => s.promedioNotas > 0 || s.porcentajeAsistencia > 0)
      .sort((a, b) => b.puntajeFinal - a.puntajeFinal)
      .slice(0, 10);
    return sortedStudents;
  } catch (error) {
    throw `Error fetching top students: ${(error as Error).message}`;
  }
}

// Get student ID from user ID
export async function getStudentIdByUserId(userId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('estudiantes')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;
  return data.id;
}

// Get student basic info
export async function getStudentInfo(studentId: string) {
  const { data, error } = await supabase
    .from('estudiantes')
    .select('*')
    .eq('id', studentId)
    .single();

  if (error) throw error;
  return data;
}

// Get dashboard summary data
export async function getStudentDashboardData(userId: string): Promise<StudentDashboardData | null> {
  const studentId = await getStudentIdByUserId(userId);
  if (!studentId) return null;

  const student = await getStudentInfo(studentId);
  if (!student) return null;

  // Get grades for average
  const { data: grades } = await supabase
    .from('historial_notas')
    .select('nota, condicion')
    .eq('id_estudiante', studentId);

  // Get current enrollments
  const { data: enrollments } = await supabase
    .from('matriculas')
    .select('id_curso')
    .eq('id_estudiante', studentId)
    .eq('estado', 'activo');

  // Get attendance
  const { data: attendance } = await supabase
    .from('asistencias')
    .select('estado')
    .eq('id_estudiante', studentId);

  const validGrades = grades?.filter(g => g.nota !== null) || [];
  const promedioGeneral = validGrades.length > 0
    ? validGrades.reduce((sum, g) => sum + (g.nota || 0), 0) / validGrades.length
    : 0;

  const cursosAprobados = grades?.filter(g => g.condicion === 'aprobado').length || 0;

  const totalAttendance = attendance?.length || 0;
  const presentAttendance = attendance?.filter(a => a.estado === 'presente').length || 0;
  const porcentajeAsistencia = totalAttendance > 0 ? (presentAttendance / totalAttendance) * 100 : 0;

  // Count current courses from active enrollments (filter out empty arrays)
  const cursosActuales = enrollments?.reduce((count, e) => {
    const courseIds = e.id_curso || [];
    return count + courseIds.length;
  }, 0) || 0;

  return {
    studentId,
    nombre: student.nombre,
    apellido: student.apellido,
    estado: student.estado || 'activo',
    promedioGeneral,
    cursosActuales,
    cursosAprobados,
    porcentajeAsistencia
  };
}

// Get student grades with evaluation details
export async function getStudentGrades(userId: string): Promise<StudentGradeWithDetails[]> {
  const studentId = await getStudentIdByUserId(userId);
  if (!studentId) return [];

  const { data, error } = await supabase
    .from('historial_notas')
    .select('*')
    .eq('id_estudiante', studentId)
    .order('año', { ascending: false });

  if (error || !data) return [];

  // Get all historial IDs to fetch evaluations in bulk
  const historialIds = data.map(g => g.id);
  
  // Fetch evaluation details for all grades
  const { data: allEvaluations } = await supabase
    .from('evaluaciones_detalle')
    .select('*')
    .in('historial_nota_id', historialIds)
    .order('orden');

  return data.map(grade => {
    const evaluaciones: EvaluationDetail[] = (allEvaluations || [])
      .filter(e => e.historial_nota_id === grade.id)
      .map(e => ({
        id: e.id,
        nombre_campo: e.nombre_campo,
        descripcion: e.descripcion || undefined,
        peso: e.peso,
        nota: e.nota,
        es_parcial: e.es_parcial,
        orden: e.orden
      }));

    return {
      id: grade.id,
      cursoNombre: grade.curso_nombre,
      cursoCodigo: grade.ciclo,
      nota: grade.nota,
      condicion: grade.condicion,
      ciclo: grade.ciclo,
      temporada: grade.temporada,
      año: grade.año,
      evaluaciones
    };
  });
}

// Get student courses with professor info
export async function getStudentCourses(userId: string): Promise<StudentCourse[]> {
  const studentId = await getStudentIdByUserId(userId);
  if (!studentId) return [];

  // Get active enrollments
  const { data: enrollments } = await supabase
    .from('matriculas')
    .select('id_curso, estado')
    .eq('id_estudiante', studentId)
    .eq('estado', 'activo');

  if (!enrollments || enrollments.length === 0) return [];

  // Get all course IDs from active enrollments
  const courseIds = enrollments.flatMap(e => e.id_curso || []);

  if (courseIds.length === 0) return [];

  // Get courses with professor info
  const { data: courses, error: coursesError } = await supabase
    .from('cursos')
    .select(`
      id,
      nombre,
      codigo,
      ciclo,
      profesor_id
    `)
    .in('id', courseIds);

  if (coursesError) {
    console.error('Error fetching courses:', coursesError);
    return [];
  }

  if (!courses || courses.length === 0) {
    console.warn('No courses found for IDs:', courseIds);
    return [];
  }

  // Get grades for these courses
  const { data: grades } = await supabase
    .from('historial_notas')
    .select('id_curso, nota, condicion')
    .eq('id_estudiante', studentId)
    .in('id_curso', courseIds);

  // Get professor names
  const profesorIds = courses.map(c => c.profesor_id).filter(Boolean);
  const { data: profesores } = profesorIds.length > 0
    ? await supabase
      .from('usuarios')
      .select('user_id, nombre, apellido')
      .in('user_id', profesorIds)
    : { data: [] };

  return courses.map(course => {
    const grade = grades?.find(g => g.id_curso === course.id);
    const profesor = profesores?.find(p => p.user_id === course.profesor_id);
    const enrollment = enrollments.find(e => e.id_curso?.includes(course.id));

    return {
      id: course.id,
      cursoId: course.id,
      nombre: course.nombre,
      codigo: course.codigo,
      ciclo: course.ciclo || '',
      profesorNombre: profesor?.nombre || 'Sin asignar',
      profesorApellido: profesor?.apellido || '',
      notaFinal: grade?.nota || null,
      condicion: grade?.condicion || null,
      estado: enrollment?.estado || 'activo'
    };
  });
}

// Get student enrollments history
export async function getStudentEnrollments(userId: string): Promise<StudentEnrollment[]> {
  const studentId = await getStudentIdByUserId(userId);
  if (!studentId) return [];

  const { data: enrollments, error } = await supabase
    .from('matriculas')
    .select('*')
    .eq('id_estudiante', studentId)
    .order('año', { ascending: false });

  if (error || !enrollments) return [];

  // Get course names for each enrollment
  const allCourseIds = enrollments.flatMap(e => e.id_curso || []);

  if (allCourseIds.length === 0) {
    // Return enrollments even if no courses yet
    return enrollments.map(enrollment => ({
      id: enrollment.id,
      cicloAcademico: enrollment.ciclo_academico,
      año: enrollment.año,
      fechaMatricula: enrollment.fecha_matricula || '',
      estado: enrollment.estado || 'activo',
      cursos: []
    }));
  }

  const { data: courses } = await supabase
    .from('cursos')
    .select('id, nombre')
    .in('id', allCourseIds);

  return enrollments.map(enrollment => {
    const courseNames = (enrollment.id_curso || []).map(id => {
      const course = courses?.find(c => c.id === id);
      return course?.nombre || 'Curso desconocido';
    });

    return {
      id: enrollment.id,
      cicloAcademico: enrollment.ciclo_academico,
      año: enrollment.año,
      fechaMatricula: enrollment.fecha_matricula || '',
      estado: enrollment.estado || 'activo',
      cursos: courseNames
    };
  });
}

// Get curriculum with student progress
export async function getStudentCurriculum(userId: string): Promise<CurriculumCourse[]> {
  const studentId = await getStudentIdByUserId(userId);

  // Get student's active enrollment to determine current period
  const { data: activeEnrollment } = await supabase
    .from('matriculas')
    .select('*')
    .eq('id_estudiante', studentId || '')
    .eq('estado', 'activo')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const currentPeriod = activeEnrollment 
    ? `${activeEnrollment.año}-${activeEnrollment.ciclo_academico}` 
    : null;

  // Get courses ONLY from current period (if enrolled) or all courses if not enrolled
  const coursesQuery = supabase
    .from('cursos')
    .select('id, nombre, codigo, ciclo')
    .order('ciclo');

  if (currentPeriod) {
    coursesQuery.eq('ciclo', currentPeriod);
  }

  const { data: allCourses } = await coursesQuery;

  if (!allCourses) return [];

  if (!studentId) {
    // Return all courses as pending if no student linked
    return allCourses.map(course => ({
      id: course.id,
      nombre: course.nombre,
      codigo: course.codigo,
      ciclo: course.ciclo || '',
      estado: 'pendiente' as const,
      nota: null
    }));
  }

  // Get student's grades with course info
  const { data: grades } = await supabase
    .from('historial_notas')
    .select('id_curso, nota, condicion')
    .eq('id_estudiante', studentId);

  // Get approved course IDs
  const approvedGradesCourseIds = grades
    ?.filter(g => g.condicion === 'aprobado' || g.condicion === 'sobresaliente')
    .map(g => g.id_curso)
    .filter(Boolean) || [];

  // Get the CODES of approved courses (to match across periods)
  let approvedCourseCodes = new Set<string>();
  if (approvedGradesCourseIds.length > 0) {
    const { data: approvedCourses } = await supabase
      .from('cursos')
      .select('codigo')
      .in('id', approvedGradesCourseIds);
    
    approvedCourseCodes = new Set(approvedCourses?.map(c => c.codigo) || []);
  }

  // Get current enrollment course IDs
  const currentCourseIds = activeEnrollment?.id_curso || [];
  const currentCourseIdsSet = new Set(currentCourseIds);

  // Create a map of course codes to their best grade across all periods
  const courseCodeGradeMap = new Map<string, { nota: number | null; condicion: string | null }>();
  
  if (grades && grades.length > 0) {
    // Get all course codes for grades
    const gradeCourseIds = grades.map(g => g.id_curso).filter(Boolean);
    const { data: gradeCourses } = await supabase
      .from('cursos')
      .select('id, codigo')
      .in('id', gradeCourseIds);
    
    const courseIdToCode = new Map(gradeCourses?.map(c => [c.id, c.codigo]) || []);
    
    grades.forEach(grade => {
      const codigo = courseIdToCode.get(grade.id_curso || '');
      if (codigo) {
        const existing = courseCodeGradeMap.get(codigo);
        // Prioritize approved/sobresaliente grades
        if (!existing || 
            grade.condicion === 'sobresaliente' || 
            (grade.condicion === 'aprobado' && existing.condicion !== 'sobresaliente')) {
          courseCodeGradeMap.set(codigo, { nota: grade.nota, condicion: grade.condicion });
        }
      }
    });
  }

  return allCourses.map(course => {
    const isCursando = currentCourseIdsSet.has(course.id);
    const gradeInfo = courseCodeGradeMap.get(course.codigo);
    const isApprovedByCode = approvedCourseCodes.has(course.codigo);

    let estado: 'sobresaliente' | 'aprobado' | 'en_proceso' | 'desaprobado' | 'cursando' | 'pendiente' = 'pendiente';

    // Check by course CODE if it was approved in any period
    if (isApprovedByCode) {
      if (gradeInfo?.condicion === 'sobresaliente') {
        estado = 'sobresaliente';
      } else {
        estado = 'aprobado';
      }
    } else if (gradeInfo?.condicion === 'en proceso') {
      estado = 'en_proceso';
    } else if (gradeInfo?.condicion === 'desaprobado') {
      estado = 'desaprobado';
    } else if (isCursando) {
      estado = 'cursando';
    }

    return {
      id: course.id,
      nombre: course.nombre,
      codigo: course.codigo,
      ciclo: course.ciclo || '',
      estado,
      nota: gradeInfo?.nota || null
    };
  });
}

// Get pending courses for student (courses not approved/sobresaliente and not currently enrolled)
// Now identifies courses by CODE, not by ID, so approved courses in one period are excluded in all periods
export async function getStudentPendingCourses(userId: string): Promise<PendingCourse[]> {
  const studentId = await getStudentIdByUserId(userId);

  // If no student linked, return empty array
  if (!studentId) {
    console.warn('getStudentPendingCourses: No studentId found for userId:', userId);
    return [];
  }

  // Get student's active enrollment to determine current period
  const { data: activeEnrollment } = await supabase
    .from('matriculas')
    .select('*')
    .eq('id_estudiante', studentId)
    .eq('estado', 'activo')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // If no active enrollment, return empty (student needs to be enrolled in a period first)
  if (!activeEnrollment) {
    console.warn('getStudentPendingCourses: No active enrollment for studentId:', studentId);
    return [];
  }

  const currentPeriod = `${activeEnrollment.año}-${activeEnrollment.ciclo_academico}`;

  // Get courses ONLY from the student's current period
  const { data: allCourses } = await supabase
    .from('cursos')
    .select('id, nombre, codigo, ciclo')
    .eq('ciclo', currentPeriod)
    .order('nombre');

  if (!allCourses || allCourses.length === 0) return [];

  // Get ONLY approved/sobresaliente grades (these courses are completed)
  const { data: approvedGrades } = await supabase
    .from('historial_notas')
    .select('id_curso')
    .eq('id_estudiante', studentId)
    .in('condicion', ['aprobado', 'sobresaliente']);

  const approvedCourseIds = approvedGrades?.map(g => g.id_curso).filter(Boolean) || [];

  // Get the CODES of approved courses (to match across periods)
  let approvedCourseCodes = new Set<string>();
  if (approvedCourseIds.length > 0) {
    const { data: approvedCourses } = await supabase
      .from('cursos')
      .select('codigo')
      .in('id', approvedCourseIds);
    
    approvedCourseCodes = new Set(approvedCourses?.map(c => c.codigo) || []);
  }

  // Get current enrollment course IDs
  const currentCourseIds = new Set(activeEnrollment.id_curso || []);

  // Filter to get pending courses:
  // - Course CODE not approved/sobresaliente in ANY period
  // - NOT currently enrolled (by ID, since we're in the same period)
  return allCourses
    .filter(course => 
      !approvedCourseCodes.has(course.codigo) && 
      !currentCourseIds.has(course.id)
    )
    .map(course => ({
      id: course.id,
      nombre: course.nombre,
      codigo: course.codigo,
      ciclo: course.ciclo || ''
    }));
}

