import { StudentStatus } from "../types/enums";
import { User } from "./users";

export interface StudentData extends User {
  dni: string;
  estado: StudentStatus;
}

export interface PeriodData {
  value: string;
  label: string;
}

export interface TeacherControlCourses {
  user_id: string;
  nombre: string;
  apellido: string;
}

export interface Teacher extends User {
  students?: StudentData[];
}
