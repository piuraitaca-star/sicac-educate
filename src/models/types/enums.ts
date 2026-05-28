import { Database } from "@/integrations/supabase/types";

export type EstadoAsistencia = Database["public"]["Enums"]["attendance_status"];
export type UserRole = Database["public"]["Enums"]["user_role"];
export type StudentStatus = Database["public"]["Enums"]["student_status"];
export type GradeCondition = Database["public"]["Enums"]["grade_condition"];
