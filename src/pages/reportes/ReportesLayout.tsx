import { Outlet, useLocation, Navigate } from "react-router-dom";
import { 
  BarChart3, 
  Download,
  FileText,
  FileSpreadsheet
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { DashboardLayout } from "@/components/DashboardLayout";
import { useUserRole } from "@/hooks/useUserRole";
import { useToast } from "@/hooks/use-toast";
import { useCycles } from "@/hooks/useCycles";
import * as exportService from "@/services/exports.service";

const ReportesLayout = () => {
  const { role, loading } = useUserRole();
  const { toast } = useToast();
  const { defaultCycle } = useCycles();
  const location = useLocation();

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
        description: "No hay ciclos académicos disponibles.",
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

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Redirect to appropriate default route based on role
  if (location.pathname === '/reportes') {
    if (role === 'gestion_academica') {
      return <Navigate to="/reportes/rendimiento-academico" replace />;
    }
    return <Navigate to="/reportes/top-estudiantes" replace />;
  }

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
              <h1 className="text-2xl font-bold">Reportes y Estadísticas</h1>
              <p className="text-muted-foreground">Análisis integral del desempeño académico - SICAC</p>
            </div>
          </div>
          
          {role === 'gestion_academica' && (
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
          )}
        </div>

        {/* Main Content */}
        <Outlet />
      </div>
    </DashboardLayout>
  );
};

export default ReportesLayout;
