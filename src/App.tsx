import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import ProtectedRoute from "@/components/ProtectedRoute";
import RoleProtectedRoute from "@/components/RoleProtectedRoute";
import Index from "./pages/index/Index";
import Auth from "./pages/Auth";
import Perfil from "./pages/Perfil";
import ResetPassword from "./pages/ResetPassword";
import GestionAcademica from "./pages/gestion-academica/GestionAcademica";
import GestionEstudianteDetalle from "./pages/estudiantes-detalles/GestionEstudianteDetalle";
import PanelProfesores from "./pages/panel-profesores/PanelProfesores";
import LineaTiempo from "./pages/LineaTiempo";
import PanelAdmin from "./pages/panel-admin/PanelAdmin";
import NotFound from "./pages/NotFound";

// Student Panel
import StudentPanelLayout from "./components/StudentPanelLayout";
import StudentDashboard from "./pages/panel-estudiante/Dashboard";
import MisNotas from "./pages/panel-estudiante/MisNotas";
import MisCursos from "./pages/panel-estudiante/MisCursos";
import MisMatriculas from "./pages/panel-estudiante/MisMatriculas";
import MallaCurricular from "./pages/panel-estudiante/MallaCurricular";

// Reports
import ReportesLayout from "./pages/reportes/ReportesLayout";
import RendimientoPage from "./pages/reportes/RendimientoPage";
import TopEstudiantesPage from "./pages/reportes/TopEstudiantesPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Index />
              </ProtectedRoute>
            } />
            <Route path="/gestion-academica" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["gestion_academica"]}>
                  <GestionAcademica />
                </RoleProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="/gestion-estudiante/estudiante/:studentId" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["gestion_academica"]}>
                  <GestionEstudianteDetalle />
                </RoleProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="/gestion-estudiante/estudiante/:studentId/linea-tiempo" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["gestion_academica"]}>
                  <LineaTiempo />
                </RoleProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="/panel-profesores" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["profesor"]}>
                  <PanelProfesores />
                </RoleProtectedRoute>
              </ProtectedRoute>
            } />
            <Route path="/perfil" element={
              <ProtectedRoute>
                <Perfil />
              </ProtectedRoute>
            } />
            <Route path="/panel-admin" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["admin"]}>
                  <PanelAdmin />
                </RoleProtectedRoute>
              </ProtectedRoute>
            } />

            {/* Student Panel Routes */}
            <Route path="/panel-estudiante" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["estudiante"]}>
                  <StudentPanelLayout />
                </RoleProtectedRoute>
              </ProtectedRoute>
            }>
              <Route index element={<StudentDashboard />} />
              <Route path="notas" element={<MisNotas />} />
              <Route path="cursos" element={<MisCursos />} />
              <Route path="matriculas" element={<MisMatriculas />} />
              <Route path="malla" element={<MallaCurricular />} />
            </Route>

            {/* Reports Routes - Only gestion_academica */}
            <Route path="/reportes" element={
              <ProtectedRoute>
                <RoleProtectedRoute allowedRoles={["gestion_academica"]}>
                  <ReportesLayout />
                </RoleProtectedRoute>
              </ProtectedRoute>
            } >
              <Route index element={<Navigate to="top-estudiantes" replace />} />
              <Route path="rendimiento-academico" element={<RendimientoPage />} />
              <Route path="top-estudiantes" element={<TopEstudiantesPage />} />
            </Route>

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
