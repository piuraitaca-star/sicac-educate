import { UserRole } from "../types/enums";

export interface SidebarRole {
  title: string;
  url: string;
  icon: React.ComponentType<any>;
  roles: UserRole[];
}
