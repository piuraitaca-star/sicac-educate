import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Search, Filter, Calendar, Users, BookOpen } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useCycles } from "@/hooks/useCycles";

import * as studentService from "@/services/students.service";
import { StudentRendimiento } from "@/models/interfaces/gestion-estudiante";
import { cn, getStudentStatusClass } from "@/lib/utils";

// Format attendance data for display
const formatAttendanceData = (asistenciaSesiones: { session: string; estado: string }[]) => {
  const presente = asistenciaSesiones.filter(s => s.estado === "presente").length;
  const justificado = asistenciaSesiones.filter(s => s.estado === "ausente_justificado").length;
  const ausente = asistenciaSesiones.filter(s => s.estado === "ausente" || s.estado === "ausente_injustificado").length;
  const total = asistenciaSesiones.length;
  
  return { presente, justificado, ausente, total };
};

const RendimientoAcademico = () => {
  const { cycleOptions, defaultCycle } = useCycles();
  const [students, setStudents] = useState<StudentRendimiento[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [estadoCursoFilter, setEstadoCursoFilter] = useState<string>("all");
  const [estadoAlumnoFilter, setEstadoAlumnoFilter] = useState<string>("all");

  // Set default period when cycles load
  useEffect(() => {
    if (defaultCycle && !selectedPeriod) {
      setSelectedPeriod(defaultCycle);
    }
  }, [defaultCycle, selectedPeriod]);

  useEffect(() => {
    if (selectedPeriod) loadStudentsData();
  }, [selectedPeriod]);

  const loadStudentsData = async () => {
    setLoading(true);
    const processedStudents = await studentService.getAllStudents(selectedPeriod);
    if (processedStudents) setStudents(processedStudents);
    setLoading(false);
  }

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = searchTerm === "" || 
        student.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.apellido.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (student.dni && student.dni.includes(searchTerm));

      const matchesEstadoAlumno = estadoAlumnoFilter === "all" || student.estado === estadoAlumnoFilter;

      const matchesEstadoCurso = estadoCursoFilter === "all" ||
        (estadoCursoFilter === "aprobados" && student.cursosAprobados > 0) ||
        (estadoCursoFilter === "desaprobados" && student.cursosDesaprobados > 0) ||
        (estadoCursoFilter === "en_curso" && student.cursosActuales.length > 0);

      return matchesSearch && matchesEstadoAlumno && matchesEstadoCurso;
    });
  }, [students, searchTerm, estadoAlumnoFilter, estadoCursoFilter]);

  const chartData = filteredStudents.slice(0, 15).map(s => ({
    name: `${s.apellido.split(' ')[0]} ${s.nombre.charAt(0)}.`,
    promedio: parseFloat(s.promedioGeneral.toFixed(2))
  }));

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                Buscar
              </Label>
              <Input
                placeholder="Nombre, apellido o DNI..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Período
              </Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger><SelectValue placeholder="Seleccionar período" /></SelectTrigger>
                <SelectContent>
                  {cycleOptions.map((ciclo) => (
                    <SelectItem key={ciclo} value={ciclo}>{ciclo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                Estado Curso
              </Label>
              <Select value={estadoCursoFilter} onValueChange={setEstadoCursoFilter}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="aprobados">Aprobados</SelectItem>
                  <SelectItem value="desaprobados">Desaprobados</SelectItem>
                  <SelectItem value="en_curso">En curso</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Estado Alumno
              </Label>
              <Select value={estadoAlumnoFilter} onValueChange={setEstadoAlumnoFilter}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="activo">Activo</SelectItem>
                  <SelectItem value="retirado">Retirado</SelectItem>
                  <SelectItem value="reserva de matricula">Reserva</SelectItem>
                  <SelectItem value="graduado">Graduado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Tabla de estudiantes */}
        <Card className="lg:col-span-2 xl:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Seguimiento de estudiantes ({filteredStudents.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center h-48">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <table className="w-full text-sm min-w-[500px]">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-3 px-2 font-medium">Estudiante</th>
                      <th className="text-left py-3 px-2 font-medium">Estado</th>
                      <th className="text-center py-3 px-2 font-medium">Asistencia</th>
                      <th className="text-center py-3 px-2 font-medium">Cursos</th>
                      <th className="text-center py-3 px-2 font-medium">Promedio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.slice(0, 20).map((student) => (
                      <tr key={student.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-2">
                          <div>
                            <p className="font-medium">{student.apellido}, {student.nombre}</p>
                            <p className="text-xs text-muted-foreground">{student.dni || "Sin DNI"}</p>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <Badge
                            className={cn(
                              "capitalize border-none text-sm",
                              getStudentStatusClass(student.estado!)
                            )}
                          >
                            {student.estado || "N/A"}
                          </Badge>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex flex-col items-center gap-0.5">
                            {student.asistenciaSesiones.length > 0 ? (
                              (() => {
                                const { presente, ausente, total } = formatAttendanceData(student.asistenciaSesiones);
                                return (
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className="text-green-600">{presente}✓</span>
                                    <span className="text-red-600">{ausente}✗</span>
                                    <span className="text-muted-foreground">/{total}</span>
                                  </div>
                                );
                              })()
                            ) : (
                              <span className="text-muted-foreground text-xs">Sin datos</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-xs">
                              <span className="text-green-600">{student.cursosAprobados} ✓</span>
                              {" / "}
                              <span className="text-red-600">{student.cursosDesaprobados} ✗</span>
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-center">
                          <span className={`font-semibold ${
                            student.promedioGeneral >= 14 ? "text-green-600" :
                            student.promedioGeneral >= 11 ? "text-yellow-600" : "text-red-600"
                          }`}>
                            {student.promedioGeneral.toFixed(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredStudents.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No se encontraron estudiantes con los filtros seleccionados
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfica de rendimiento */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Promedio por Estudiante</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 60, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" domain={[0, 20]} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={55} />
                  <Tooltip 
                    formatter={(value: number) => [`${value.toFixed(2)}`, "Promedio"]}
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
                  />
                  <Bar dataKey="promedio" radius={[0, 4, 4, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.promedio >= 14 ? "hsl(142, 71%, 45%)" : 
                              entry.promedio >= 11 ? "hsl(48, 96%, 53%)" : "hsl(0, 77%, 61%)"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-4 text-xs">
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
                <span>≥14 (Bueno)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
                <span>11-13 (Regular)</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-primary"></span>
                <span>&lt;11 (Bajo)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RendimientoAcademico;
