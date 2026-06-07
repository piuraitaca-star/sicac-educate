import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, Search } from "lucide-react";

const Notas = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <BookOpen className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Registrar Notas</h1>
          <p className="text-muted-foreground">Gestión de calificaciones por curso</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">Búsqueda de Curso</CardTitle>
            <CardDescription>
              Buscar curso por código o nombre
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="buscar-curso">Código o Nombre del Curso</Label>
              <div className="flex gap-2">
                <Input
                  id="buscar-curso"
                  placeholder="Ej: PRACTICA I, CP-P1"
                  className="flex-1"
                />
                <Button size="icon" variant="secondary">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ciclo">Nivel</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="I">I</SelectItem>
                    <SelectItem value="II">II</SelectItem>
                    <SelectItem value="III">III</SelectItem>
                    <SelectItem value="IV">IV</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="modalidad">Modalidad</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="presencial">Presencial</SelectItem>
                    <SelectItem value="semipresencial">Semipresencial</SelectItem>
                    <SelectItem value="distancia">Distancia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Button className="w-full">
              Buscar Curso
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">Curso Seleccionado</CardTitle>
            <CardDescription>
              Información del curso actual
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="font-medium">Código:</span>
                <span className="text-muted-foreground">-</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Nombre:</span>
                <span className="text-muted-foreground">-</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Especialidad:</span>
                <span className="text-muted-foreground">-</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Nivel:</span>
                <span className="text-muted-foreground">-</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Modalidad:</span>
                <span className="text-muted-foreground">-</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">Lista de Estudiantes</CardTitle>
          <CardDescription>
            Registro de notas por estudiante
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Selecciona un curso para mostrar la lista de estudiantes</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Notas;