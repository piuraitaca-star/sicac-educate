import supabase from "@/integrations/supabase/client";
import { AttendanceRecord, StudentCourse } from "@/models/interfaces/courses";

import { Student } from "@/models/interfaces/users";
import { NewCourseData } from "@/models/schemas/gestionSchemas";
import { format } from "date-fns";
import { UpdateCourseDto } from "@/models/dto/courses/update-courses.dto";
import { CreateCourseDto } from "@/models/dto/courses/create-courses.dto";

export async function getTeacherCourses(teacherId: string) {
  try {
    const { data: teacherCourses, error } = await supabase.rpc("get_teacher_courses", {
      teacher_id: teacherId,
    });

    if (error) throw `Error fetching courses: ${error.message}`;
    
    // Get ciclo for each course
    if (teacherCourses && teacherCourses.length > 0) {
      const courseIds = teacherCourses.map((c: { curso_id: string }) => c.curso_id);
      const { data: coursesWithCiclo } = await supabase
        .from("cursos")
        .select("id, ciclo")
        .in("id", courseIds);
      
      const cicloMap = new Map(coursesWithCiclo?.map(c => [c.id, c.ciclo]) || []);
      
      return teacherCourses.map((course: { curso_id: string; curso_nombre: string; curso_codigo: string; estudiantes_count: number }) => ({
        ...course,
        curso_ciclo: cicloMap.get(course.curso_id) || null
      }));
    }
    
    return teacherCourses;
  } catch (error) {
    return [];
  }
}

export async function getCourseStudents(selectedCourseId: string): Promise<Student[]> {
  try {
    if (!selectedCourseId) return [];

    const { data: courses, error } = await supabase
      .from("matriculas")
      .select(`
        id_estudiante,
        estudiantes (
          id,
          nombre,
          apellido
        )
      `)
      .contains("id_curso", [selectedCourseId])
      .eq("estado", "activo");

    if (error) throw `Error fetching students: ${error.message}`;

    const studentsData = courses.map((m) => ({
      id: m.estudiantes.id,
      nombre: m.estudiantes.nombre,
      apellido: m.estudiantes.apellido,
    } as Student));

    return studentsData;
  } catch (error) {
    return [];
  }
}

export async function getCoursesWithProfessor() {
  try {
    // First get all courses
    const { data: courses, error } = await supabase
      .from("cursos")
      .select("*")
      .order("nombre");

    if (error) throw `Error fetching courses: ${error.message}`;
    
    if (!courses || courses.length === 0) return [];
    
    // Get unique professor IDs
    const profesorIds = [...new Set(courses.map(c => c.profesor_id).filter(Boolean))];
    
    // Fetch professors if there are any
    let profesorMap = new Map();
    if (profesorIds.length > 0) {
      const { data: profesores } = await supabase
        .from("usuarios")
        .select("user_id, nombre, apellido")
        .in("user_id", profesorIds);
      
      if (profesores) {
        profesorMap = new Map(profesores.map(p => [p.user_id, { nombre: p.nombre, apellido: p.apellido }]));
      }
    }
    
    // Map courses with profesor info
    return courses.map(course => ({
      ...course,
      profesor: course.profesor_id ? profesorMap.get(course.profesor_id) || null : null
    }));
  } catch (error) {
    return [];
  }
}

export async function getAllCourses() {
  try {
    const { data } = await supabase
      .from("cursos")
      .select("id, nombre, codigo, ciclo")
      .order("nombre");
    return data || [];
  } catch (error) {
    throw `Error fetching all courses: ${(error as Error).message}`;
  }
}

export async function createTeacherCourse(values: NewCourseData) {
  try {
    const [año, ciclo] = values.ciclo.split("-");
    const añoNum = parseInt(año);

    if (!añoNum || !ciclo) throw 'Formato de año/ciclo inválido. Use el formato: 2024-I';

    const { data, error } = await supabase
      .from("cursos")
      .insert([
        {
          nombre: values.nombre_curso,
          descripcion: values.description || null,
          codigo: values.codigo,
          ciclo: values.ciclo as string,
          profesor_id: values.profesor_id,
        }
      ])
      .select()
      .single();

    if (error) throw `Error creating teacher course: ${error.message}`;
  } catch (error) {
    console.log(`Error creating course: ${error.message}`)
  }
}

export async function getExistingAttendance(
  selectedCourseId: string,
  selectedDate: Date,
  teacherId: string
) {
  try {
    const dateString = format(selectedDate, "yyyy-MM-dd");
    const { data: existingAttendance, error: errorAttendance } = await supabase
      .from("asistencias")
      .select("id_estudiante, estado")
      .eq("id_curso", selectedCourseId)
      .eq("fecha", dateString)
      .eq("profesor_id", teacherId);

    if (errorAttendance) throw `Error fetching attendance: ${errorAttendance.message}`;
    return existingAttendance;
  } catch (error) {
    return [];
  }
}

export async function saveCourseAttendance(
  selectedCourseId: string,
  selectedDate: Date,
  teacherId: string,
  attendanceRecords: AttendanceRecord[]
) {
  try {
    if (!selectedCourseId || !teacherId) {
      throw "Curso y profesor son requeridos";
    }
    if (!attendanceRecords || attendanceRecords.length === 0) {
      throw "Debe registrar al menos una asistencia";
    }

    const dateString = format(selectedDate, "yyyy-MM-dd");
    const { error: deleteError } = await supabase
      .from("asistencias")
      .delete()
      .eq("id_curso", selectedCourseId)
      .eq("fecha", dateString)
      .eq("profesor_id", teacherId);

    if (deleteError) throw `Error al eliminar registros previos: ${deleteError.message}`;

    const newRecord = attendanceRecords.map((record) => ({
      id_estudiante: record.id_estudiante,
      id_curso: selectedCourseId,
      fecha: dateString,
      profesor_id: teacherId,
      estado: record.estado,
      observaciones: null
    }));

    const { error: insertError } = await supabase
      .from("asistencias")
      .insert(newRecord);

    if (insertError) throw `Error al guardar asistencias: ${insertError.message}`;
  } catch (error) {
    throw error;
  }
}

export async function getAvailableCoursesForTeacher(teacherId: string) {
  try {
    // Get all courses that are NOT assigned to this teacher
    const { data, error } = await supabase
      .from("cursos")
      .select("id, nombre, codigo, ciclo")
      .is("profesor_id", null)
      .order("nombre");

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error fetching available courses:", error);
    return [];
  }
}

export async function assignCourseToTeacher(courseId: string, teacherId: string) {
  try {
    const { error } = await supabase
      .from("cursos")
      .update({ profesor_id: teacherId })
      .eq("id", courseId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error assigning course:", error);
    throw error;
  }
}

export async function removeCourseFromTeacher(courseId: string) {
  try {
    const { error } = await supabase
      .from("cursos")
      .update({ profesor_id: null })
      .eq("id", courseId);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error removing course:", error);
    throw error;
  }
}

export async function updateStudentCourse(
  selectedCourse: StudentCourse,
  {
    nombre,
    codigo,
    descripcion,
    ciclo
  }: UpdateCourseDto
) {
  try {
    const { error } = await supabase
      .from("cursos")
      .update({
        nombre,
        codigo,
        descripcion: descripcion || null,
        ciclo: ciclo || null
      })
      .eq("id", selectedCourse.id);
    if (error) throw `Error al actualizar el curso: ${selectedCourse.nombre}`;
    return true;
  } catch (error) {
    
  }
}

export async function createStudentCourse({
  nombre,
  codigo,
  descripcion,
  ciclo
}: CreateCourseDto) {
  try {
    const { error } = await supabase
      .from("cursos")
      .insert({
        nombre,
        codigo,
        descripcion: descripcion || null,
        ciclo: ciclo || null
      });
    if (error) throw `Error al crear el curso: ${error.message}`;
    return true;
  } catch (error) {
    throw error;
  }
}

export async function removeStudentCourse(selectedCourse: StudentCourse) {
  try {
    const { error } = await supabase
      .from("cursos")
      .delete()
      .eq("id", selectedCourse.id);
    if (error) `Error al eliminar el curso: ${selectedCourse.nombre}`;
    return true;
  } catch (error) {
    throw error;
  }
}
