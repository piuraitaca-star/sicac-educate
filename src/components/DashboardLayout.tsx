import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/Sidebar/AppSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BottomNav } from "@/components/BottomNav";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background overflow-x-hidden">
        {/* Desktop Sidebar - hidden on mobile */}
        <aside className="hidden md:block">
          <AppSidebar />
        </aside>
        
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 flex items-center justify-between border-b border-border bg-card px-4 sm:px-6">
            <div className="flex items-center min-w-0">
              <SidebarTrigger className="mr-4 md:flex hidden flex-shrink-0" />
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-semibold text-foreground truncate">SICAC</h1>
                <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block truncate">Sistema Integral de Control Académico</p>
              </div>
            </div>
            <ThemeToggle />
          </header>

          {/* Main content with bottom padding for mobile nav */}
          <main className="flex-1 p-3 sm:p-4 md:p-6 pb-20 md:pb-6 overflow-y-auto overflow-x-hidden">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </SidebarProvider>
  );
}