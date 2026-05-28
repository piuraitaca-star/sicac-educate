import supabase from "@/integrations/supabase/client";

import { TeacherControlCourses as Teacher } from "@/models/interfaces/gestion-academica";

export async function getTeachersToControlCourses(): Promise<Teacher[]> {
  try {
    const { data: teachers, error } = await supabase
      .from("usuarios")
      .select("user_id, nombre, apellido")
      .eq("rol", "profesor")
      .order("apellido");
    if (error) throw `Error fetching teachers: ${error.message}`;
    return teachers;
  } catch (error) {
    throw error;
  }
}
