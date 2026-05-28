import { GradeCondition } from "@/models/types/enums";

// Períodos académicos (combinación de año + ciclo)
export const PERIODO_OPTIONS = ["2025-I", "2025-II", "2025-III", "2025-IV"];

// Ciclos/Niveles (números romanos)
export const CICLO_OPTIONS = ['I', 'II', 'III', 'IV'];

// Alias para compatibilidad
export const ROMAN_OPTIONS = CICLO_OPTIONS;

export const GradeConditions: GradeCondition[] = [
  "aprobado",
  "desaprobado",
  "en proceso",
  "sobresaliente",
  "retirado"
]
