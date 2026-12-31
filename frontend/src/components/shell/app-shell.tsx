"use client";

import { LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/common/logo";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useAuth, useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";
import { CriticalNotifier } from "./critical-notifier";
import { ThemeAndLanguage } from "./theme-and-language";
import { isActive, navigationFor, type NavItem } from "./navigation";

const TAB_COUNT = 4;

function useOpenAlertCount() {
  const { alerts, acknowledged } = useFarmData();
  return alerts.filter((alert) => alert.closedAt === null && !acknowledged.has(alert.id)).length;
}

function AlertCount({ item, count }: { item: NavItem; count: number }) {
  if (item.href !== "/alerts" || count === 0) return null;
  return (
    <span className="tabular ms-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#ffd9d5] px-1.5 text-xs font-semibold text-[#8c1d17]">
      {count}
    </span>
  );
}

function AccountFooter() {
  const { t } = usePreferences();
  const { logout } = useAuth();
  const user = useCurrentUser();
  return (
    <div className="border-t border-deep-raised pt-3">
      <ThemeAndLanguage className="mb-2" />
      <div className="flex items-center gap-2 ps-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-deep-foreground">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-sm text-deep-muted">{t(`role.${user.role}`)}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          aria-label={t("nav.logout")}
          className="grid size-10 place-items-center rounded-md text-deep-muted hover:bg-deep-raised hover:text-deep-foreground"
        >
          <LogOut className="size-4 rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  );
}

function NavList({ items, onNavigate }: { items: readonly NavItem[]; onNavigate?: () => void }) {
  const { t } = usePreferences();
  const pathname = usePathname();
  const count = useOpenAlertCount();
  return (
    <ul className="grid gap-0.5">
      {items.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-md px-3 text-[0.9375rem] transition-colors",
                active
                  ? "bg-deep-raised font-medium text-deep-foreground"
                  : "text-deep-muted hover:bg-deep-raised/60 hover:text-deep-foreground"
              )}
            >
              <item.icon className={cn("size-[1.125rem]", active && "text-aqua")} aria-hidden="true" />
              {t(item.label)}
              <AlertCount item={item} count={count} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function MobileTabs({ items }: { items: readonly NavItem[] }) {
  const { t } = usePreferences();
  const pathname = usePathname();
  const count = useOpenAlertCount();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const tabs = items.slice(0, TAB_COUNT);
  const rest = items.slice(TAB_COUNT);
  const tab = "relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium -outline-offset-4";

  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-40 flex bg-deep pb-[env(safe-area-inset-bottom)] text-deep-muted lg:hidden print:hidden"
    >
      {tabs.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(tab, active && "text-deep-foreground")}
          >
            <item.icon className={cn("size-5", active && "text-aqua")} aria-hidden="true" />
            <span className="max-w-full truncate px-1">{t(item.label)}</span>
            {item.href === "/alerts" && count > 0 && (
              <span className="tabular absolute start-1/2 top-1.5 ms-2 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-[#ffd9d5] px-1 text-[0.6875rem] font-semibold text-[#8c1d17]">
                {count}
              </span>
            )}
          </Link>
        );
      })}
      <Dialog open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DialogTrigger className={tab}>
          <Menu className="size-5" aria-hidden="true" />
          {t("nav.menu")}
        </DialogTrigger>
        <DialogContent
          closeLabel={t("common.close")}
          aria-describedby={undefined}
          className="top-auto bottom-0 max-w-full translate-y-0 rounded-b-none border-0 bg-deep text-deep-foreground"
        >
          <DialogHeader>
            <DialogTitle>{t("nav.menu")}</DialogTitle>
          </DialogHeader>
          <NavList items={rest} onNavigate={() => setIsMenuOpen(false)} />
          <AccountFooter />
        </DialogContent>
      </Dialog>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  const items = navigationFor(useCurrentUser().role);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] print:block">
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t("app.skip")}
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col bg-deep p-3 lg:flex print:hidden">
        <Link href="/" className="mb-6 rounded-md px-3 pt-3">
          <Logo />
        </Link>
        <nav aria-label={t("nav.main")} className="flex-1 overflow-y-auto">
          <NavList items={items} />
        </nav>
        <AccountFooter />
      </aside>
      <div className="flex h-14 items-center justify-between bg-deep px-4 lg:hidden print:hidden">
        <Link href="/" className="rounded-md">
          <Logo />
        </Link>
        <span className="text-sm text-deep-muted">{t("app.demo")}</span>
      </div>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 outline-none sm:px-6 lg:px-8 lg:pt-8 lg:pb-12"
      >
        {children}
      </main>
      <CriticalNotifier />
      <MobileTabs items={items} />
    </div>
  );
}
