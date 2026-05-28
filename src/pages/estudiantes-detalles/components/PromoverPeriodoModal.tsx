import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowUpCircle, Loader2, AlertCircle, Ban } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import * as cyclesService from "@/services/cycles.service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AcademicCycle } from "@/models/interfaces/cycles";
import { PromotionValidationResult } from "@/services/cycles.service";

interface PromoverPeriodoModalProps {
  studentId: string;
  studentName: string;
  onSuccess: () => void;
}

export default function PromoverPeriodoModal({ 
  studentId, 
  studentName, 
  onSuccess 
}: PromoverPeriodoModalProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [selectedCycle, setSelectedCycle] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingCycles, setLoadingCycles] = useState(false);
  const [validationResult, setValidationResult] = useState<PromotionValidationResult | null>(null);
  const [validatingPromotion, setValidatingPromotion] = useState(true);
  const [currentPeriod, setCurrentPeriod] = useState<string | null>(null);

  // Validate promotion eligibility on mount
  useEffect(() => {
    validatePromotion();
  }, [studentId]);

  // Load cycles when modal opens
  useEffect(() => {
    if (isOpen) {
      loadCycles();
    }
  }, [isOpen]);

  const validatePromotion = async () => {
    setValidatingPromotion(true);
    try {
      // First get the current period for the student
      const period = await cyclesService.getStudentCurrentPeriod(studentId);
      setCurrentPeriod(period);

      if (!period) {
        // No active matricula, can be promoted (new student)
        setValidationResult({
          canBePromoted: true,
          reason: null,
          coursesInProgress: 0,
          coursesRetiredOrFailed: 0,
        });
      } else {
        // Validate based on current period courses
        const result = await cyclesService.validateStudentPromotion(studentId, period);
        setValidationResult(result);
      }
    } catch (error) {
      console.error('Error validating promotion:', error);
      // On error, default to allowing promotion to avoid blocking
      setValidationResult({
        canBePromoted: true,
        reason: null,
        coursesInProgress: 0,
        coursesRetiredOrFailed: 0,
      });
    } finally {
      setValidatingPromotion(false);
    }
  };

  const loadCycles = async () => {
    setLoadingCycles(true);
    try {
      const data = await cyclesService.getActiveCycles();
      // Filter out current period from available cycles
      const availableCycles = currentPeriod 
        ? data.filter(c => c.nombre !== currentPeriod)
        : data;
      setCycles(availableCycles);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los ciclos disponibles",
        variant: "destructive",
      });
    } finally {
      setLoadingCycles(false);
    }
  };

  const handlePromote = async () => {
    if (!selectedCycle) {
      toast({
        title: "Error",
        description: "Selecciona un ciclo de destino",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await cyclesService.promoteStudentToCycle(studentId, selectedCycle);
      
      toast({
        title: "Estudiante promovido",
        description: `${studentName} ha sido promovido al ciclo ${selectedCycle}`,
      });

      setIsOpen(false);
      setSelectedCycle("");
      // Refresh validation after promotion
      await validatePromotion();
      onSuccess();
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

  const canPromote = validationResult?.canBePromoted ?? false;
  const isButtonDisabled = validatingPromotion || !canPromote;

  // Render button with tooltip if cannot promote
  const renderButton = () => {
    const button = (
      <Button 
        variant="outline" 
        className="flex items-center gap-2"
        disabled={isButtonDisabled}
      >
        {validatingPromotion ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : canPromote ? (
          <ArrowUpCircle className="h-4 w-4" />
        ) : (
          <Ban className="h-4 w-4 text-destructive" />
        )}
        Promover de Período
      </Button>
    );

    if (!canPromote && !validatingPromotion && validationResult?.reason) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              {button}
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p>{validationResult.reason}</p>
              {currentPeriod && (
                <p className="text-xs text-muted-foreground mt-1">
                  Período actual: {currentPeriod}
                </p>
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return button;
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild disabled={isButtonDisabled}>
        {renderButton()}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Promover de Período</DialogTitle>
          <DialogDescription>
            Selecciona el nuevo ciclo académico para {studentName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {currentPeriod && (
            <div className="text-sm text-muted-foreground">
              Período actual: <span className="font-medium text-foreground">{currentPeriod}</span>
            </div>
          )}

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Esta acción creará una nueva matrícula para el estudiante en el ciclo seleccionado.
            </AlertDescription>
          </Alert>

          {validationResult && validationResult.coursesRetiredOrFailed === 1 && (
            <Alert variant="default" className="border-amber-500 bg-amber-50 dark:bg-amber-950/30">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-700 dark:text-amber-400">
                El estudiante tiene 1 curso retirado/desaprobado. Podrá ser promovido pero deberá recuperar este curso.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Ciclo de destino</Label>
            {loadingCycles ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : cycles.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No hay ciclos activos disponibles
              </p>
            ) : (
              <Select value={selectedCycle} onValueChange={setSelectedCycle}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un ciclo" />
                </SelectTrigger>
                <SelectContent>
                  {cycles.map((cycle) => (
                    <SelectItem key={cycle.id} value={cycle.nombre}>
                      {cycle.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handlePromote}
              disabled={loading || !selectedCycle}
              className="flex-1"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Promover
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
