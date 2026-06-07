import { Outlet } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";

const StudentPanelLayout = () => {
  return (
    <DashboardLayout>
      <div className="flex-1 min-w-0">
        <Outlet />
      </div>
    </DashboardLayout>
  );
};

export default StudentPanelLayout;
