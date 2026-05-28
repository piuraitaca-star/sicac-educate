import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Download, Users, BookOpen, Eye, Mail, Phone, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import supabase from "@/integrations/supabase/client";
import * as XLSX from "xlsx";
import { TeacherDetailModal } from "./TeacherDetailModal";
import { ImportExcelModal } from "@/components/ImportExcelModal";

interface TeacherRow {
  id: string;
  user_id: string | null;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  bio: string | null;
  courses_count?: number;
  students_count?: number;
}

export default function ControlProfesores() {
  const { toast } = useToast();
  
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  useEffect(() => {
    loadTeachers();
  }, []);

  const loadTeachers = async () => {
    setLoading(true);
    
    // Get all professors
    const { data: usuarios, error } = await supabase
      .from("usuarios")
      .select("*")
      .eq("rol", "profesor")
      .order("apellido");
    
    if (error) {
      toast({ title: "Error", description: "No se pudieron cargar los profesores", variant: "destructive" });
      setLoading(false);
      return;
    }

    // Get courses with student counts for each teacher
    const teachersWithStats = await Promise.all(
      (usuarios || []).map(async (teacher) => {
        const { data: courses } = await supabase
          .from("cursos")
          .select("id")
          .eq("profesor_id", teacher.user_id);

        const coursesCount = courses?.length || 0;

        // Get unique students from matriculas for these courses
        let studentsCount = 0;
        if (courses && courses.length > 0) {
          const courseIds = courses.map(c => c.id);
          const { data: matriculas } = await supabase
            .from("matriculas")
            .select("id_estudiante, id_curso")
            .eq("estado", "activo");
          
          const uniqueStudents = new Set<string>();
          matriculas?.forEach(m => {
            if (m.id_curso?.some((id: string) => courseIds.includes(id))) {
              if (m.id_estudiante) uniqueStudents.add(m.id_estudiante);
            }
          });
          studentsCount = uniqueStudents.size;
        }

        return {
          ...teacher,
          courses_count: coursesCount,
          students_count: studentsCount
        };
      })
    );
    
    setTeachers(teachersWithStats);
    setLoading(false);
  };

  const filteredTeachers = useMemo(() => {
    return teachers.filter(teacher => {
      return !searchTerm || 
        teacher.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.apellido?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        teacher.email?.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [teachers, searchTerm]);

  const handleExport = () => {
    const dataToExport = filteredTeachers.map(t => ({
      Apellido: t.apellido,
      Nombre: t.nombre,
      Email: t.email,
      Teléfono: t.telefono || "",
      Cursos: t.courses_count || 0,
      Estudiantes: t.students_count || 0,
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Profesores");
    XLSX.writeFile(wb, `profesores_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    toast({ title: "Exportado", description: `${dataToExport.length} profesores exportados` });
  };

  const handleViewDetails = (teacher: TeacherRow) => {
    setSelectedTeacher(teacher);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5" />
            Profesores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Button onClick={handleExport} variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Exportar
            </Button>
            <Button onClick={() => setIsImportModalOpen(true)} variant="outline" className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Importar Excel
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-2xl font-bold">{teachers.length}</p>
                <p className="text-xs text-muted-foreground">Total Profesores</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">
                  {teachers.reduce((sum, t) => sum + (t.courses_count || 0), 0)}
                </p>
                <p className="text-xs text-muted-foreground">Cursos Asignados</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-2xl font-bold">
                  {teachers.reduce((sum, t) => sum + (t.students_count || 0), 0)}
                </p>
                <p className="text-xs text-muted-foreground">Estudiantes Totales</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Profesor</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead className="text-center">Cursos</TableHead>
                    <TableHead className="text-center">Estudiantes</TableHead>
                    <TableHead className="w-20">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTeachers.map(teacher => (
                    <TableRow key={teacher.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{teacher.apellido}, {teacher.nombre}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm space-y-1">
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span>{teacher.email}</span>
                          </div>
                          {teacher.telefono && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              <span>{teacher.telefono}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{teacher.courses_count || 0}</Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline">{teacher.students_count || 0}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleViewDetails(teacher)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredTeachers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No se encontraron profesores
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal */}
      <ImportExcelModal
        open={isImportModalOpen}
        onOpenChange={setIsImportModalOpen}
        type="profesores"
        onSuccess={loadTeachers}
      />

      {selectedTeacher && (
        <TeacherDetailModal
          open={isModalOpen}
          onOpenChange={(open) => {
            setIsModalOpen(open);
            if (!open) loadTeachers();
          }}
          teacher={{
            id: selectedTeacher.id,
            user_id: selectedTeacher.user_id || "",
            nombre: selectedTeacher.nombre,
            apellido: selectedTeacher.apellido,
            email: selectedTeacher.email,
            rol: "profesor" as const,
          }}
        />
      )}
    </div>
  );
}
