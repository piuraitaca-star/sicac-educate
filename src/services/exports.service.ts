import supabase from "@/integrations/supabase/client";
import * as XLSX from "xlsx";

export async function exportReportToExcel(period: string) {
  try {
    const { data: students } = await supabase.from("estudiantes").select("id, nombre, apellido, estado");
    const { data: sessions } = await supabase.from("asistencias").select("fecha").order("fecha");

    const uniqueDates = Array.from(new Set((sessions || []).map(s => s.fecha))).sort();

    const header = [
      "N°", "APELLIDO", "NOMBRE", "Estado alumno", ...uniqueDates.map((d, i) => `S${i + 1}\n${d}`)
    ];

    const rows = await Promise.all((students || []).map(async (student, idx) => {
      // Obtener asistencias de este estudiante
      const { data: asist } = await supabase.from("asistencias").select("fecha, estado").eq("id_estudiante", student.id);
      // Mapear estado por fecha
      const estadoPorFecha = {};
      (asist || []).forEach(a => { estadoPorFecha[a.fecha] = a.estado; });
      return [
        idx + 1,
        student.apellido,
        student.nombre,
        student.estado,
        ...uniqueDates.map(date => estadoPorFecha[date] || "")
      ];
    }));

    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Asistencia");

    XLSX.writeFile(wb, `reporte_${period}.xlsx`);
  } catch (error) {
    throw `Error exporting to Excel: ${error}`;
  }
}
