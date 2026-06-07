import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Plus, Loader2, Trash2, Search, ArrowUpAZ, ArrowDownAZ, Filter } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import * as cyclesService from "@/services/cycles.service";
import { AcademicCycle } from "@/models/interfaces/cycles";

const ROMAN_OPTIONS = ['I', 'II', 'III', 'IV'];

type SortOrder = "asc" | "desc";
type StatusFilter = "all" | "active" | "inactive";

export default function CiclosAcademicos() {
  const { toast } = useToast();
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [fechaInicioFilter, setFechaInicioFilter] = useState("");
  const [fechaFinFilter, setFechaFinFilter] = useState("");

  // Form state
  const [año, setAño] = useState(new Date().getFullYear().toString());
  const [numeroCiclo, setNumeroCiclo] = useState('I');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  useEffect(() => {
    loadCycles();
  }, []);

  const loadCycles = async () => {
    try {
      const data = await cyclesService.getAllCycles();
      setCycles(data);
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Filtered and sorted cycles
  const filteredCycles = useMemo(() => {
    let result = [...cycles];
    
    // Filter by search term (nombre)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(c => c.nombre.toLowerCase().includes(term));
    }
    
    // Filter by status
    if (statusFilter === "active") {
      result = result.filter(c => c.activo);
    } else if (statusFilter === "inactive") {
      result = result.filter(c => !c.activo);
    }
    
    // Filter by fecha_inicio
    if (fechaInicioFilter) {
      result = result.filter(c => c.fecha_inicio && c.fecha_inicio >= fechaInicioFilter);
    }
    
    // Filter by fecha_fin
    if (fechaFinFilter) {
      result = result.filter(c => c.fecha_fin && c.fecha_fin <= fechaFinFilter);
    }
    
    // Sort by nombre (A-Z or Z-A)
    result.sort((a, b) => {
      const comparison = a.nombre.localeCompare(b.nombre, "es");
      return sortOrder === "asc" ? comparison : -comparison;
    });
    
    return result;
  }, [cycles, searchTerm, sortOrder, statusFilter, fechaInicioFilter, fechaFinFilter]);

  const clearFilters = () => {
    setSearchTerm("");
    setSortOrder("desc");
    setStatusFilter("all");
    setFechaInicioFilter("");
    setFechaFinFilter("");
  };

  const hasActiveFilters = searchTerm || statusFilter !== "all" || fechaInicioFilter || fechaFinFilter;

  const handleCreate = async () => {
    setCreating(true);
    try {
      await cyclesService.createCycle({
        nombre: `${año}-${numeroCiclo}`,
        año: parseInt(año),
        numero_ciclo: numeroCiclo,
        activo: true,
        fecha_inicio: fechaInicio || undefined,
        fecha_fin: fechaFin || undefined,
      });

      toast({
        title: "Periodo creado",
        description: `El periodo ${año}-${numeroCiclo} ha sido creado correctamente`,
      });

      setIsDialogOpen(false);
      resetForm();
      loadCycles();
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      await cyclesService.toggleCycleStatus(id, !currentStatus);
      toast({
        title: "Estado actualizado",
        description: `El período ha sido ${!currentStatus ? 'activado' : 'desactivado'}`,
      });
      loadCycles();
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string, nombre: string) => {
    if (!confirm(`¿Estás seguro de eliminar el periodo ${nombre}?`)) return;

    try {
      await cyclesService.deleteCycle(id);
      toast({
        title: "Periodo eliminado",
        description: `El periodo ${nombre} ha sido eliminado`,
      });
      loadCycles();
    } catch (error) {
      toast({
        title: "Error",
        description: (error as Error).message,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setAño(new Date().getFullYear().toString());
    setNumeroCiclo('I');
    setFechaInicio('');
    setFechaFin('');
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('es-PE');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Gestión de periodos</h2>
            <p className="text-muted-foreground">Administra los períodos académicos</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Nuevo periodo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Crear nuevo periodo académico</DialogTitle>
              <DialogDescription>
                Ingresa los datos del nuevo período académico
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="año">Año</Label>
                  <Input
                    id="año"
                    type="number"
                    min="2020"
                    max="2100"
                    value={año}
                    onChange={(e) => setAño(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ciclo">Número</Label>
                  <Select value={numeroCiclo} onValueChange={setNumeroCiclo}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROMAN_OPTIONS.map((roman) => (
                        <SelectItem key={roman} value={roman}>
                          {roman}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="p-3 bg-muted rounded-lg text-center">
                <span className="text-sm text-muted-foreground">Vista previa: </span>
                <span className="font-semibold">{año}-{numeroCiclo}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fechaInicio">Fecha de inicio (opcional)</Label>
                  <Input
                    id="fechaInicio"
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fechaFin">Fecha de fin (opcional)</Label>
                  <Input
                    id="fechaFin"
                    type="date"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                  />
                </div>
              </div>

              <Button 
                onClick={handleCreate} 
                disabled={creating || !año} 
                className="w-full"
              >
                {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear periodo
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{cycles.length}</p>
              <p className="text-xs text-muted-foreground">Total Períodos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {cycles.filter(c => c.activo).length}
              </p>
              <p className="text-xs text-muted-foreground">Activos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-muted-foreground">
                {cycles.filter(c => !c.activo).length}
              </p>
              <p className="text-xs text-muted-foreground">Inactivos</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              {/* Search */}
              <div className="relative flex-1 min-w-0 sm:min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar período..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>

              {/* Sort Order */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="gap-2"
              >
                {sortOrder === "asc" ? (
                  <>
                    <ArrowUpAZ className="h-4 w-4" />
                    A-Z
                  </>
                ) : (
                  <>
                    <ArrowDownAZ className="h-4 w-4" />
                    Z-A
                  </>
                )}
              </Button>

              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
                <SelectTrigger className="w-[140px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Activos</SelectItem>
                  <SelectItem value="inactive">Inactivos</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Filters */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                <Label htmlFor="fechaInicioFilter" className="text-sm whitespace-nowrap">Desde:</Label>
                <Input
                  id="fechaInicioFilter"
                  type="date"
                  value={fechaInicioFilter}
                  onChange={(e) => setFechaInicioFilter(e.target.value)}
                  className="w-full sm:w-auto min-w-0"
                />
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                <Label htmlFor="fechaFinFilter" className="text-sm whitespace-nowrap">Hasta:</Label>
                <Input
                  id="fechaFinFilter"
                  type="date"
                  value={fechaFinFilter}
                  onChange={(e) => setFechaFinFilter(e.target.value)}
                  className="w-full sm:w-auto min-w-0"
                />
              </div>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="w-full sm:w-auto">
                  Limpiar filtros
                </Button>
              )}
            </div>

            {/* Results count */}
            {hasActiveFilters && (
              <p className="text-sm text-muted-foreground">
                Mostrando {filteredCycles.length} de {cycles.length} períodos
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Periodos existentes</CardTitle>
          <CardDescription>
            {cycles.length} periodos registrados
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredCycles.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {cycles.length === 0 
                ? "No hay periodos registrados. Crea el primero."
                : "No se encontraron resultados con los filtros aplicados."}
            </div>
          ) : (
            <>
              {/* Mobile: cards */}
              <div className="block md:hidden space-y-3">
                {filteredCycles.map((cycle) => (
                  <Card key={cycle.id} className="bg-muted/30 border-border w-full">
                    <CardContent className="p-3 relative">
                      {/* Estado badge top-right */}
                      <div className="absolute right-3 top-3">
                        <Badge className={cycle.activo ? "bg-green-500 text-white" : "bg-red-500 text-white"}>
                          {cycle.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex-1 text-left min-w-0">
                          <h3 className="font-semibold text-sm truncate">{cycle.nombre}</h3>
                          <p className="text-xs text-muted-foreground">Año: {cycle.año}</p>
                          <p className="text-sm text-muted-foreground truncate">Inicio: {formatDate(cycle.fecha_inicio)}</p>
                          <p className="text-sm text-muted-foreground truncate">Fin: {formatDate(cycle.fecha_fin)}</p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="sm" variant="outline">Acciones</Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="w-44">
                              <DropdownMenuItem onClick={() => handleToggleStatus(cycle.id, cycle.activo)}>
                                {cycle.activo ? 'Desactivar' : 'Activar'}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(cycle.id, cycle.nombre)} className="text-destructive">
                                Eliminar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div>
                          <Badge variant="outline" className="text-xs">Periodo: {cycle.nombre.split("-")[1]}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop: table */}
              <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
                <Table className="min-w-[600px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Periodo</TableHead>
                      <TableHead>Año</TableHead>
                      <TableHead>Número</TableHead>
                      <TableHead>Fecha Inicio</TableHead>
                      <TableHead>Fecha Fin</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCycles.map((cycle) => (
                      <TableRow key={cycle.id}>
                        <TableCell className="font-medium">{cycle.nombre}</TableCell>
                        <TableCell>{cycle.año}</TableCell>
                        <TableCell className="font-medium">{cycle.nombre.split("-")[1]}</TableCell>
                        <TableCell>{formatDate(cycle.fecha_inicio)}</TableCell>
                        <TableCell>{formatDate(cycle.fecha_fin)}</TableCell>
                        <TableCell>
                          <Badge
                            className={cycle.activo ? "bg-green-500 hover:bg-green-600 text-white" : "bg-red-500 text-white"}>
                            {cycle.activo ? "Activo" : "Inactivo"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-3">
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={cycle.activo}
                                onCheckedChange={() => handleToggleStatus(cycle.id, cycle.activo)}
                              />
                              <span className="text-xs text-muted-foreground">
                                {cycle.activo ? "Activo" : "Inactivo"}
                              </span>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(cycle.id, cycle.nombre)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
