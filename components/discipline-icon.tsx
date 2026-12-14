import {
  BookOpen,
  Brain,
  Compass,
  Cpu,
  Crown,
  Feather,
  GraduationCap,
  Lamp,
  Mountain,
  Puzzle,
  Sparkles,
  Target,
  Users,
  Waves,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Brain,
  Compass,
  Cpu,
  Crown,
  Feather,
  GraduationCap,
  Lamp,
  Mountain,
  Puzzle,
  Sparkles,
  Target,
  Users,
  Waves,
  BookOpen,
};

export function DisciplineIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon className={className} aria-hidden />;
}
