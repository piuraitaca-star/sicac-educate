import supabase from "@/integrations/supabase/client";
import { GestionMetrics } from "@/models/interfaces/metrics";

export async function getTeacherMetrics(teacherId: string, coursesId?: string[]) {
  try {
    const { data: avgData, error: avgError } = await supabase.rpc("get_attendance_average", {
      teacher_id: teacherId,
    });

    if (avgError) throw `Error fetching average attendance: ${avgError.message}`;

    // If no courses, return 0 students
    if (!coursesId || coursesId.length === 0) {
      return { totalStudents: 0, attendanceAverage: avgData || 0 };
    }

    // Get all active enrollments
    const { data: matriculas, error: studentError } = await supabase
      .from("matriculas")
      .select("id_estudiante, id_curso")
      .eq("estado", "activo");

    if (studentError) throw `Error fetching active students: ${studentError.message}`;

    // Count unique students enrolled in the teacher's courses
    const uniqueStudentIds = new Set<string>();
    matriculas?.forEach(matricula => {
      // id_curso is an array of course IDs
      const enrolledCourses = matricula.id_curso || [];
      // Check if student is enrolled in any of the teacher's courses
      const isEnrolledInTeacherCourse = enrolledCourses.some((courseId: string) => 
        coursesId.includes(courseId)
      );
      if (isEnrolledInTeacherCourse && matricula.id_estudiante) {
        uniqueStudentIds.add(matricula.id_estudiante);
      }
    });

    return { 
      totalStudents: uniqueStudentIds.size,
      attendanceAverage: avgData || 0
    }
  } catch (error) {
    return { totalStudents: 0, attendanceAverage: 0 }
  }
}

export async function getPeriodMetrics(): Promise<GestionMetrics> {
  try {
    const { count: totalStudents } = await supabase
      .from('estudiantes')
      .select('*', { count: 'exact', head: true });

    const { count: activeCourses } = await supabase
      .from('cursos')
      .select('*', { count: 'exact', head: true });

    const { count: graduates } = await supabase
      .from('estudiantes')
      .select('*', { count: 'exact', head: true })
      .eq('estado', 'graduado');

    const currentYear = new Date().getFullYear();
    const { count: newEnrollments } = await supabase
      .from('matriculas')
      .select('*', { count: 'exact', head: true })
      .eq('año', currentYear);

    return {
      totalStudents: totalStudents || 0,
      activeCourses: activeCourses || 0,
      graduates: graduates || 0,
      newEnrollments: newEnrollments || 0,
    };
  } catch (error) {
    throw `Error al obtener las metricas de periodo ${(error as Error).message}`;
  }
}
