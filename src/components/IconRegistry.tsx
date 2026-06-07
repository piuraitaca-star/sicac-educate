import { 
  School, 
  Users, 
  BookMarked, 
  FileText, 
  BookOpen, 
  ClipboardList, 
  Map, 
  BarChart3, 
  TrendingUp, 
  Trophy, 
  UserCircle,
  Shield
} from 'lucide-react';

export const IconRegistry: Record<string, React.ElementType> = {
  School,
  Users,
  BookMarked,
  FileText,
  BookOpen,
  ClipboardList,
  Map,
  BarChart3,
  TrendingUp,
  Trophy,
  UserCircle,
  Shield
};

export function getIcon(iconName: string) {
  const Icon = IconRegistry[iconName];
  return Icon || BookOpen; // Fallback
}
