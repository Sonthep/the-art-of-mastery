import {
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarCheck,
  Dumbbell,
  Gem,
  Landmark,
  LayoutDashboard,
  Library,
  Network,
  NotebookPen,
  Puzzle,
  Repeat,
  Route,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  labelTh: string;
  icon: LucideIcon;
}

export const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Home",
    items: [
      { href: "/sanctuary", label: "Sanctuary", labelTh: "วิหารแห่งปัญญา", icon: Landmark },
      { href: "/dashboard", label: "Dashboard", labelTh: "แดชบอร์ด", icon: LayoutDashboard },
    ],
  },
  {
    title: "Learn",
    items: [
      { href: "/curriculum", label: "Curriculum", labelTh: "หลักสูตร", icon: BookOpen },
      { href: "/paths", label: "Learning Paths", labelTh: "เส้นทางการเรียน", icon: Route },
      { href: "/integration", label: "Integration", labelTh: "แบบฝึกบูรณาการ", icon: Puzzle },
    ],
  },
  {
    title: "Train",
    items: [
      { href: "/training", label: "Training Ground", labelTh: "สนามฝึก", icon: Dumbbell },
      { href: "/planner", label: "Daily Planner", labelTh: "แผนประจำวัน", icon: CalendarCheck },
      { href: "/review", label: "Review", labelTh: "ทบทวน", icon: Repeat },
    ],
  },
  {
    title: "Know",
    items: [
      { href: "/library", label: "Knowledge Library", labelTh: "คลังความรู้", icon: Library },
      { href: "/map", label: "Knowledge Map", labelTh: "แผนที่ความรู้", icon: Network },
      { href: "/journal", label: "Journal", labelTh: "บันทึก", icon: NotebookPen },
      { href: "/portfolio", label: "Portfolio", labelTh: "ผลงาน", icon: Gem },
      { href: "/references", label: "References", labelTh: "แหล่งอ้างอิง", icon: BookMarked },
    ],
  },
  {
    title: "Grow",
    items: [
      { href: "/progress", label: "Progress", labelTh: "ความก้าวหน้า", icon: BarChart3 },
      { href: "/settings", label: "Settings", labelTh: "ตั้งค่า", icon: Settings },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export const MOBILE_QUICK_HREFS = ["/dashboard", "/sanctuary", "/curriculum", "/training", "/journal"] as const;

export function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/" || pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  if (href === "/") return pathname === "/" || pathname === "/dashboard";
  if (href === "/curriculum") return pathname.startsWith("/curriculum") || pathname.startsWith("/lessons");
  return pathname === href || pathname.startsWith(`${href}/`);
}
