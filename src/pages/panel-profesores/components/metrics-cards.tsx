import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TeacherMetrics } from "@/models/interfaces/courses";
import { BookOpen } from "lucide-react";

interface MetricCardProps {
  title: string;
  description: string;
  total: number;
}

interface MetricCardsProps {
  metrics: TeacherMetrics;
  loading?: boolean;
}

function MetricCard({ title, description, total }: MetricCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <BookOpen className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{total}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

function MetricCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Skeleton className="h-4 w-24" />
        <BookOpen className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-16 mb-2" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  );
}

function MetricCards({ metrics, loading = false }: MetricCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCardSkeleton />
        <MetricCardSkeleton />
        <MetricCardSkeleton />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <MetricCard
        title="Mis cursos"
        description="Cursos asignados"
        total={metrics.totalCourses}
      />
      <MetricCard
        title="Mis estudiantes"
        description="Total de estudiantes"
        total={metrics.totalStudents}
      />
      <MetricCard
        title="Asistencia promedio"
        description="Promedio general"
        total={metrics.attendanceAverage}
      />
    </div>
  );
}

MetricCards.Card = MetricCard;

export default MetricCards;
