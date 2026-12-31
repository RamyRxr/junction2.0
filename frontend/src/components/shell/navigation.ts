import {
  Building2, ChartNoAxesColumn, ClipboardPen, LayoutGrid, Settings, TableProperties, TriangleAlert, Waves,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/domain/types";
import type { MessageKey } from "@/i18n/fr";

export interface NavItem {
  href: string;
  label: MessageKey;
  icon: LucideIcon;
  roles?: readonly Role[];
}

const ITEMS: readonly NavItem[] = [
  { href: "/", label: "nav.dashboard", icon: LayoutGrid },
  { href: "/basins", label: "nav.basins", icon: Waves },
  { href: "/alerts", label: "nav.alerts", icon: TriangleAlert },
  { href: "/data-entry", label: "nav.entry", icon: ClipboardPen, roles: ["ADMIN", "TECHNICIAN", "FARMER"] },
  { href: "/sensor-data", label: "nav.sensors", icon: TableProperties },
  { href: "/reports", label: "nav.reports", icon: ChartNoAxesColumn },
  { href: "/centres", label: "nav.centres", icon: Building2, roles: ["ADMIN"] },
  { href: "/settings", label: "nav.settings", icon: Settings },
];

export const navigationFor = (role: Role) =>
  ITEMS.filter((item) => !item.roles || item.roles.includes(role));

export const isActive = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
