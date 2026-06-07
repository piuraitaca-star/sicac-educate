import { FormatNote } from "@/models/interfaces/notas";

export function formatNotaToLetra(nota: number | null): FormatNote {
  if (nota === null) return { letra: "-", className: "text-muted-foreground" };
  if (nota >= 16) return { letra: "S", className: "text-lime-600" };      // Sobresaliente
  if (nota >= 14) return { letra: "A", className: "text-green-600" };     // Aprobado
  if (nota >= 11) return { letra: "B", className: "text-orange-600" };    // En proceso
  return { letra: "C", className: "text-red-600" };                        // Desaprobado
}
