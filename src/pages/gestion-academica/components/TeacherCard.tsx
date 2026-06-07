import { Teacher } from "@/models/interfaces/gestion-academica";
import { Users, Eye, GripVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from "@/lib/utils";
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
import { deleteUserAccount } from "@/services/user.service";
import { toast } from "sonner";

interface TeacherCardProps {
  teacher: Teacher;
  onViewDetails: (teacher: Teacher) => void;
  isDraggable?: boolean;
  onDeleted?: () => void;
}

function LoadingList() {
  return (
    <div className="text-center py-8">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
      <p className="text-muted-foreground mt-2">Cargando profesores...</p>
    </div>
  );
}

function NotFoundTeacher() {
  return (
    <div className="text-center py-8 text-muted-foreground">
      <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
      <p>No se encontraron profesores que coincidan con la búsqueda</p>
    </div>
  );
}

function TeacherCard({ teacher, onViewDetails, isDraggable = false, onDeleted }: TeacherCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: teacher.id, disabled: !isDraggable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleDelete = async () => {
    if (!teacher.user_id) {
      toast.error("Este profesor no tiene cuenta de usuario asociada");
      return;
    }

    setIsDeleting(true);
    try {
      const result = await deleteUserAccount(teacher.user_id);
      if (result.success) {
        toast.success("Profesor eliminado correctamente");
        onDeleted?.();
      } else {
        toast.error(result.error || "Error al eliminar el profesor");
      }
    } catch (error) {
      toast.error("Error al eliminar el profesor");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors w-full min-w-0",
        isDragging && "cursor-grabbing"
      )}
    >
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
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
          <Avatar className="h-10 w-10 sm:h-12 sm:w-12 border-2 border-border flex-shrink-0">
            <AvatarImage src="" alt={`${teacher.nombre} ${teacher.apellido}`} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs sm:text-sm">
              {teacher.nombre?.charAt(0)}{teacher.apellido?.charAt(0)}
            </AvatarFallback>
          </Avatar>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex-wrap items-center gap-2">
            <h4 className="font-medium">{teacher.nombre}, {teacher.apellido}</h4>
            <p className="text-xs text-muted-foreground truncate">{teacher.email}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(teacher)}
          className="gap-2 flex-1 sm:flex-none text-xs sm:text-sm"
        >
          <Eye className="h-4 w-4" />
          <span className="hidden sm:inline">Ver detalles</span>
          <span className="sm:hidden">Detalles</span>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 px-2 sm:px-3">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar profesor?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción eliminará permanentemente a <strong>{teacher.nombre} {teacher.apellido}</strong> y todos sus datos asociados. Esta acción no se puede deshacer.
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

TeacherCard.Loading = LoadingList;
TeacherCard.NotFound = NotFoundTeacher;

export default TeacherCard;
