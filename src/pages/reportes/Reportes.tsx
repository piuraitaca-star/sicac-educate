import { useState } from "react";
import { BarChart3, TrendingUp, Trophy, Download, FileText, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useToast } from "@/hooks/use-toast";
import { useCycles } from "@/hooks/useCycles";
import RendimientoAcademico from "./components/RendimientoAcademico";
import TopAlumnos from "./components/TopAlumnos";
import * as exportService from "@/services/exports.service";

const Reportes = () => {
  const { toast } = useToast();
  const { defaultCycle } = useCycles();
  const [activeTab, setActiveTab] = useState("rendimiento");

  const exportToPDF = () => {
    toast({ 
      title: "Exportando PDF...", 
      description: "Esta funcionalidad estará disponible próximamente" 
    });
  };

  const exportToExcel = async () => {
    if (!defaultCycle) {
      toast({ 
        title: "Error", 
        description: "No hay períodos académicos disponibles.",
        variant: "destructive"
      });
      return;
    }
    try {
      await exportService.exportReportToExcel(defaultCycle);
      toast({ 
        title: "Excel generado", 
        description: "El archivo se descargó correctamente." 
      });
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "No se pudo generar el archivo Excel.",
        variant: "destructive"
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Reportes y estadísticas</h1>
              <p className="text-muted-foreground">Análisis integral del desempeño académico - SICAC</p>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-background z-50">
              <DropdownMenuItem onClick={exportToPDF}>
                <FileText className="h-4 w-4 mr-2" />
                Exportar como PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportToExcel}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Exportar como Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="rendimiento" className="gap-2">
              <TrendingUp className="h-4 w-4" />
              <span className="hidden sm:inline">Rendimiento Académico</span>
              <span className="sm:hidden">Rendimiento</span>
            </TabsTrigger>
            <TabsTrigger value="top-alumnos" className="gap-2">
              <Trophy className="h-4 w-4" />
              <span className="hidden sm:inline">Top Alumnos</span>
              <span className="sm:hidden">Top 10</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="rendimiento" className="mt-6">
            <RendimientoAcademico />
          </TabsContent>

          <TabsContent value="top-alumnos" className="mt-6">
            <TopAlumnos />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Reportes;
