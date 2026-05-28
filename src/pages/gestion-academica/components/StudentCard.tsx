import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, getStudentStatusClass } from "@/lib/utils";
import { StudentData } from "@/models/interfaces/gestion-academica";
import { StudentStatus } from "@/models/types/enums";
import { Filter, Users, GripVertical, Trash2 } from "lucide-react";
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteUserAccount } from "@/services/user.service";
import { toast } from "sonner";
import supabase from "@/integrations/supabase/client";

interface StudentListProps {
  student: StudentData;
  style_variant: "default" | "secondary" | "outline" | "destructive";
  handleStudentDetails: (student: string) => void;
  isDraggable?: boolean;
  onDeleted?: () => void;
  onStatusChanged?: () => void;
}

interface NotFoundListProps { searchTerm: string; }

const STATUS_OPTIONS: { value: StudentStatus; label: string }[] = [
  { value: "activo", label: "Activo" },
  { value: "reserva de matricula", label: "Reserva de matrícula" },
  { value: "en pausa", label: "En pausa" },
  { value: "retirado", label: "Retirado" },
  { value: "graduado", label: "Graduado" },
];

function LoadingList() {
  return (
    <div className="text-center py-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
      <p className="text-muted-foreground mt-2">Cargando estudiantes...</p>
    </div>
  );
}

function NotFoundList({ searchTerm }: NotFoundListProps) {
  return (
    <div className="text-center py-8 text-muted-foreground">
      <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
      <p>
        {searchTerm ? "No se encontraron estudiantes que coincidan con la búsqueda"
          : "No hay estudiantes inscritos en este período"}
      </p>
    </div>
  );
}

function NotFoundPeriod() {
  return (
    <div className="text-center py-8 text-muted-foreground">
      <Filter className="h-12 w-12 mx-auto mb-3 opacity-50" />
      <p>Selecciona un período académico para ver los estudiantes</p>
    </div>
  );
}

function StudentCard({ student, style_variant, handleStudentDetails, isDraggable = false, onDeleted, onStatusChanged }: StudentListProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: student.id, disabled: !isDraggable });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };

  const transformStatusToUpperCase = (status: string) => {
    const reg = /\b\w/;
    const statusReplace = status.replace("_", " ");
    return statusReplace.replace(reg, (l) => l.toUpperCase());
  }

  const handleDelete = async () => {
    if (!student.user_id) {
      toast.error("Este estudiante no tiene cuenta de usuario asociada");
      return;
    }
    
    setIsDeleting(true);
    try {
      const result = await deleteUserAccount(student.user_id);
      if (result.success) {
        toast.success("Estudiante eliminado correctamente");
        onDeleted?.();
      } else {
        toast.error(result.error || "Error al eliminar el estudiante");
      }
    } catch (error) {
      toast.error("Error al eliminar el estudiante");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (newStatus: StudentStatus) => {
    if (newStatus === student.estado) return;
    
    setIsUpdatingStatus(true);
    try {
      const { error } = await supabase
        .from("estudiantes")
        .update({ estado: newStatus })
        .eq("id", student.id);

      if (error) throw error;
      
      toast.success(`Estado actualizado a "${transformStatusToUpperCase(newStatus)}"`);
      onStatusChanged?.();
    } catch (error) {
      toast.error("Error al actualizar el estado");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const StatusBadge = ({ className }: { className?: string }) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button 
          type="button"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className="focus:outline-none"
        >
          <Badge 
            className={cn(
              "border-none cursor-pointer hover:opacity-80 transition-opacity",
              getStudentStatusClass(student.estado!),
              isUpdatingStatus && "opacity-50",
              className
            )}
          >
            {isUpdatingStatus ? "..." : transformStatusToUpperCase(student.estado!) || "Activo"}
          </Badge>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-50 bg-popover">
        {STATUS_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => handleStatusChange(option.value)}
            className={cn(
              "cursor-pointer",
              student.estado === option.value && "bg-muted font-medium"
            )}
          >
            <Badge className={cn("border-none mr-2", getStudentStatusClass(option.value))}>
              {option.label}
            </Badge>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors w-full min-w-0",
        isDragging && "cursor-grabbing"
      )}
    >
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0 w-full sm:w-auto">
        {isDraggable && (
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing flex-shrink-0"
          >
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </div>
        )}
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
          <Users className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex-wrap items-center gap-2">
            <h4 className="font-medium truncate">{student.apellido}, {student.nombre}</h4>
            <StatusBadge className="text-xs whitespace-nowrap flex-shrink-0 sm:hidden" />
          </div>
          <p className="text-sm text-muted-foreground truncate mt-1">DNI: {student.dni}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 w-full sm:w-auto">
        <StatusBadge className="text-xs sm:text-sm whitespace-nowrap hidden sm:inline-flex" />
        <Button variant="outline" size="sm" onClick={() => handleStudentDetails(student.id)} className="text-xs sm:text-sm whitespace-nowrap flex-1 sm:flex-none">Detalles</Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 px-2 sm:px-3">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar estudiante?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción eliminará permanentemente a <strong>{student.nombre} {student.apellido}</strong> y todos sus datos asociados. Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {isDeleting ? "Eliminando..." : "Eliminar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

StudentCard.Loading = LoadingList;
StudentCard.NotFound = NotFoundList;
StudentCard.PeriodError = NotFoundPeriod;

export default StudentCard;
