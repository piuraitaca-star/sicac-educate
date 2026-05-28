import { StudentStatus } from "@/models/types/enums";
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getStudentStatusClass(status: StudentStatus): string {
  return status === "activo" ? "bg-green-500 hover:bg-green-600"
    : status === "en pausa" ? "bg-yellow-500 hover:bg-yellow-600"
      : status === "retirado" ? "bg-red-500 hover:bg-red-600"
        : status === "reserva de matricula" ? "bg-orange-500 hover:bg-orange-600"
          : status === "graduado" && "bg-blue-500 hover:bg-blue-600";
}
