import { useState, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  FileSpreadsheet, 
  Upload, 
  Download, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Loader2,
  FileDown,
  Users,
  GraduationCap
} from "lucide-react";
import { cn } from "@/lib/utils";
import * as XLSX from "xlsx";
import { useToast } from "@/hooks/use-toast";
import supabase from "@/integrations/supabase/client";

type ImportType = "estudiantes" | "profesores";

interface ImportResult {
  total: number;
  success: number;
  errors: { row: number; email: string; reason: string }[];
}

interface ImportExcelModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: ImportType;
  onSuccess?: () => void;
}

const STUDENT_TEMPLATE_COLUMNS = [
  "Nombres",
  "Apellidos", 
  "Email",
  "DNI",
  "Fecha de nacimiento",
  "Año/ciclo de inicio",
  "Telefono",
  "Direccion"
];

const TEACHER_TEMPLATE_COLUMNS = [
  "Nombres",
  "Apellidos",
  "Email",
  "DNI",
  "Telefono"
];

export function ImportExcelModal({ open, onOpenChange, type, onSuccess }: ImportExcelModalProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<any[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);

  const resetState = useCallback(() => {
    setFile(null);
    setParsedData(null);
    setImporting(false);
    setImportProgress(0);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleClose = () => {
    resetState();
    onOpenChange(false);
  };

  const downloadTemplate = () => {
    const columns = type === "estudiantes" ? STUDENT_TEMPLATE_COLUMNS : TEACHER_TEMPLATE_COLUMNS;
    
    // Create example data
    const exampleData = type === "estudiantes" 
      ? [{
          "Nombres": "Juan Carlos",
          "Apellidos": "Pérez García",
          "Email": "juan.perez@ejemplo.com",
          "DNI": "12345678",
          "Fecha de nacimiento": "15/03/1990",
          "Año/ciclo de inicio": "2026 - I",
          "Telefono": "987654321",
          "Direccion": "Av. Principal 123"
        }]
      : [{
          "Nombres": "María Elena",
          "Apellidos": "González López",
          "Email": "maria.gonzalez@ejemplo.com",
          "DNI": "87654321",
          "Telefono": "912345678"
        }];

    const ws = XLSX.utils.json_to_sheet(exampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, type === "estudiantes" ? "Estudiantes" : "Profesores");
    
    // Set column widths
    ws['!cols'] = columns.map(() => ({ wch: 20 }));
    
    XLSX.writeFile(wb, `plantilla_${type}.xlsx`);
    
    toast({
      title: "Plantilla descargada",
      description: `Se ha descargado la plantilla de ${type}`,
    });
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv"
    ];
    
    if (!validTypes.includes(selectedFile.type) && 
        !selectedFile.name.endsWith('.xlsx') && 
        !selectedFile.name.endsWith('.xls') &&
        !selectedFile.name.endsWith('.csv')) {
      toast({
        title: "Archivo no válido",
        description: "Solo se permiten archivos Excel (.xlsx, .xls) o CSV (.csv)",
        variant: "destructive"
      });
      return;
    }

    setFile(selectedFile);
    parseFile(selectedFile);
  };

  const parseFile = (file: File) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet);
        
        if (jsonData.length === 0) {
          toast({
            title: "Archivo vacío",
            description: "El archivo no contiene datos",
            variant: "destructive"
          });
          return;
        }

        setParsedData(jsonData);
        toast({
          title: "Archivo procesado",
          description: `Se encontraron ${jsonData.length} registros para importar`,
        });
      } catch (error) {
        toast({
          title: "Error al leer archivo",
          description: "No se pudo procesar el archivo. Verifica el formato.",
          variant: "destructive"
        });
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      parseFile(droppedFile);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const startImport = async () => {
    if (!parsedData || parsedData.length === 0) return;

    setImporting(true);
    setImportProgress(0);
    
    const batchSize = 5; // Process 5 at a time
    const totalRecords = parsedData.length;
    let successCount = 0;
    const errors: ImportResult["errors"] = [];

    try {
      for (let i = 0; i < totalRecords; i += batchSize) {
        const batch = parsedData.slice(i, Math.min(i + batchSize, totalRecords));
        
        // Process batch in parallel
        const batchResults = await Promise.allSettled(
          batch.map(async (row, batchIndex) => {
            const rowNumber = i + batchIndex + 2; // +2 for 1-based index and header row
            return processRow(row, rowNumber);
          })
        );

        // Count successes and collect errors
        batchResults.forEach((result, batchIndex) => {
          const rowNumber = i + batchIndex + 2;
          if (result.status === "fulfilled" && result.value.success) {
            successCount++;
          } else {
            const email = batch[batchIndex]?.Email || batch[batchIndex]?.email || "N/A";
            const reason = result.status === "rejected" 
              ? result.reason?.message || "Error desconocido"
              : result.value?.error || "Error desconocido";
            errors.push({ row: rowNumber, email, reason });
          }
        });

        // Update progress
        setImportProgress(Math.round(((i + batch.length) / totalRecords) * 100));
        
        // Small delay between batches to avoid rate limiting
        if (i + batchSize < totalRecords) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      setResult({
        total: totalRecords,
        success: successCount,
        errors
      });

      if (successCount > 0) {
        toast({
          title: "Importación completada",
          description: `${successCount} de ${totalRecords} registros importados exitosamente`,
        });
        onSuccess?.();
      }

    } catch (error) {
      toast({
        title: "Error en importación",
        description: "Ocurrió un error durante la importación",
        variant: "destructive"
      });
    } finally {
      setImporting(false);
    }
  };

  const processRow = async (row: any, rowNumber: number): Promise<{ success: boolean; error?: string }> => {
    // Normalize column names (handle different cases)
    const normalizedRow: any = {};
    Object.keys(row).forEach(key => {
      normalizedRow[key.toLowerCase().trim()] = row[key];
    });

    const nombres = normalizedRow.nombres || normalizedRow.nombre;
    const apellidos = normalizedRow.apellidos || normalizedRow.apellido;
    const email = normalizedRow.email || normalizedRow.correo;
    const dni = normalizedRow.dni?.toString();
    const telefono = normalizedRow.telefono || normalizedRow.teléfono;

    // Validate required fields
    if (!nombres?.toString().trim()) {
      return { success: false, error: "Nombre es requerido" };
    }
    if (!apellidos?.toString().trim()) {
      return { success: false, error: "Apellido es requerido" };
    }
    if (!email?.toString().trim()) {
      return { success: false, error: "Email es requerido" };
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { success: false, error: "Email inválido" };
    }

    try {
      if (type === "estudiantes") {
        // Support multiple column name formats for periodo
        const periodo = normalizedRow["año/ciclo de inicio"] || normalizedRow["año/ciclo"] || 
                       normalizedRow.periodo || normalizedRow.período || "2026-I";
        const fechaNacimiento = normalizedRow["fecha de nacimiento"] || normalizedRow.fecha_nacimiento;
        const direccion = normalizedRow.direccion || normalizedRow.dirección;

        // Normalize periodo format: "2026 - I" -> "2026-I"
        const normalizedPeriodo = periodo.toString().replace(/\s*-\s*/g, '-').trim();

        // Parse date if provided - handle multiple formats
        let formattedDate = null;
        if (fechaNacimiento) {
          const dateValue = fechaNacimiento;
          
          if (typeof dateValue === 'number') {
            // Excel date serial number
            const excelDate = new Date((dateValue - 25569) * 86400 * 1000);
            formattedDate = excelDate.toISOString().split('T')[0];
          } else {
            const dateStr = dateValue.toString().trim();
            
            if (dateStr.includes('/')) {
              const parts = dateStr.split('/');
              if (parts.length === 3) {
                let day: string, month: string, year: string;
                
                // Detect format: M/D/YY or DD/MM/YYYY
                if (parts[2].length <= 2) {
                  // Format: M/D/YY (e.g., 7/25/00)
                  month = parts[0].padStart(2, '0');
                  day = parts[1].padStart(2, '0');
                  year = parseInt(parts[2]) > 50 ? `19${parts[2]}` : `20${parts[2].padStart(2, '0')}`;
                } else {
                  // Format: DD/MM/YYYY (e.g., 25/08/2005)
                  day = parts[0].padStart(2, '0');
                  month = parts[1].padStart(2, '0');
                  year = parts[2];
                }
                
                formattedDate = `${year}-${month}-${day}`;
              }
            }
          }
        }

        // Clean phone number - remove spaces
        const cleanPhone = telefono?.toString().replace(/\s+/g, '').trim() || null;

        const { data, error } = await supabase.functions.invoke("bulk-import", {
          body: {
            type: "estudiante",
            data: {
              nombre: nombres.toString().trim(),
              apellido: apellidos.toString().trim(),
              email: email.toString().trim().toLowerCase(),
              dni: dni?.replace(/\s+/g, '').trim() || null,
              fecha_nacimiento: formattedDate,
              telefono: cleanPhone,
              direccion: direccion?.toString().trim() || null,
              año_ciclo: normalizedPeriodo,
            }
          }
        });

        if (error) throw new Error(error.message);
        if (!data?.success) throw new Error(data?.error || "Error desconocido");
        
        return { success: true };

      } else {
        // Profesor
        const { data, error } = await supabase.functions.invoke("bulk-import", {
          body: {
            type: "profesor",
            data: {
              nombre: nombres.toString().trim(),
              apellido: apellidos.toString().trim(),
              email: email.toString().trim().toLowerCase(),
              dni: dni?.trim() || null,
              telefono: telefono?.toString().trim() || null,
            }
          }
        });

        if (error) throw new Error(error.message);
        if (!data?.success) throw new Error(data?.error || "Error desconocido");
        
        return { success: true };
      }
    } catch (error: any) {
      return { success: false, error: error.message || "Error al procesar" };
    }
  };

  const downloadErrorReport = () => {
    if (!result?.errors.length) return;

    const errorData = result.errors.map(e => ({
      "Fila": e.row,
      "Email": e.email,
      "Error": e.reason
    }));

    const ws = XLSX.utils.json_to_sheet(errorData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Errores");
    XLSX.writeFile(wb, `errores_importacion_${type}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Importar {type === "estudiantes" ? "Estudiantes" : "Profesores"} desde Excel
          </DialogTitle>
          <DialogDescription>
            Sube un archivo Excel con los datos para crear múltiples cuentas a la vez
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Download Template */}
          <Card className="border-dashed">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <FileDown className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Plantilla de Excel</p>
                    <p className="text-sm text-muted-foreground">
                      Descarga la plantilla con el formato correcto
                    </p>
                  </div>
                </div>
                <Button variant="outline" onClick={downloadTemplate} className="gap-2">
                  <Download className="h-4 w-4" />
                  Descargar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* File Upload Area */}
          {!result && (
            <Card 
              className={cn(
                "border-2 border-dashed transition-colors cursor-pointer",
                file ? "border-green-500 bg-green-50 dark:bg-green-950/20" : "border-muted-foreground/25 hover:border-primary"
              )}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
            >
              <CardContent className="pt-6 pb-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <div className="flex flex-col items-center justify-center text-center">
                  {file ? (
                    <>
                      <CheckCircle2 className="h-10 w-10 text-green-500 mb-2" />
                      <p className="font-medium text-green-700 dark:text-green-400">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {parsedData?.length || 0} registros encontrados
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="h-10 w-10 text-muted-foreground mb-2" />
                      <p className="font-medium">Arrastra tu archivo aquí o haz clic para seleccionar</p>
                      <p className="text-sm text-muted-foreground">
                        Formatos permitidos: .xlsx, .xls, .csv
                      </p>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Preview Data */}
          {parsedData && !result && !importing && (
            <Card>
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 mb-3">
                  {type === "estudiantes" ? (
                    <GraduationCap className="h-4 w-4 text-primary" />
                  ) : (
                    <Users className="h-4 w-4 text-primary" />
                  )}
                  <span className="font-medium">Vista previa ({parsedData.length} registros)</span>
                </div>
                <ScrollArea className="h-40 rounded-md border">
                  <div className="p-2 space-y-1">
                    {parsedData.slice(0, 10).map((row, i) => (
                      <div key={i} className="text-sm px-2 py-1 rounded bg-muted/50">
                        {row.Nombres || row.nombres || row.Nombre || row.nombre}{" "}
                        {row.Apellidos || row.apellidos || row.Apellido || row.apellido} - {" "}
                        <span className="text-muted-foreground">
                          {row.Email || row.email || row.Correo || row.correo}
                        </span>
                      </div>
                    ))}
                    {parsedData.length > 10 && (
                      <p className="text-sm text-muted-foreground text-center py-2">
                        ... y {parsedData.length - 10} registros más
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {/* Import Progress */}
          {importing && (
            <Card>
              <CardContent className="pt-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="font-medium">Importando...</span>
                    <span className="text-muted-foreground">{importProgress}%</span>
                  </div>
                  <Progress value={importProgress} className="h-2" />
                  <p className="text-sm text-muted-foreground">
                    Por favor no cierres esta ventana hasta que la importación termine
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-4">
              <Card className={cn(
                "border-2",
                result.errors.length === 0 ? "border-green-500" : "border-yellow-500"
              )}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      {result.errors.length === 0 ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-yellow-500" />
                      )}
                      <span className="font-medium">Resultados de la importación</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold">{result.total}</p>
                      <p className="text-sm text-muted-foreground">Total</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600">{result.success}</p>
                      <p className="text-sm text-muted-foreground">Exitosos</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-red-600">{result.errors.length}</p>
                      <p className="text-sm text-muted-foreground">Errores</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Errors List */}
              {result.errors.length > 0 && (
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="font-medium">Errores ({result.errors.length})</span>
                      </div>
                      <Button size="sm" variant="outline" onClick={downloadErrorReport} className="gap-2">
                        <Download className="h-3 w-3" />
                        Descargar reporte
                      </Button>
                    </div>
                    <ScrollArea className="h-40 rounded-md border">
                      <div className="p-2 space-y-1">
                        {result.errors.map((error, i) => (
                          <div key={i} className="text-sm px-2 py-1 rounded bg-red-50 dark:bg-red-950/20 flex items-start gap-2">
                            <Badge variant="outline" className="shrink-0">Fila {error.row}</Badge>
                            <span className="text-muted-foreground">{error.email}</span>
                            <span className="text-red-600 dark:text-red-400">{error.reason}</span>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" onClick={handleClose}>
            {result ? "Cerrar" : "Cancelar"}
          </Button>
          {parsedData && !result && (
            <Button onClick={startImport} disabled={importing} className="gap-2">
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Importando...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Importar {parsedData.length} registros
                </>
              )}
            </Button>
          )}
          {result && (
            <Button onClick={resetState} className="gap-2">
              <Upload className="h-4 w-4" />
              Importar otro archivo
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
