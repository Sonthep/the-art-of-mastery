"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Dumbbell, LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Repeat, Search, Sun, X } from "lucide-react";
import { setTheme } from "@/lib/actions/preferences";
import { cn } from "@/lib/utils/cn";
import { MasteryEmblem } from "@/components/brand/sacred-geometry";
import { CommandPalette } from "./command-palette";
import { NAV_SECTIONS, isActive } from "./nav";

interface ShellContextValue {
  focusMode: boolean;
  setFocusMode: (v: boolean) => void;
  openSearch: () => void;
}

const ShellContext = createContext<ShellContextValue>({
  focusMode: false,
  setFocusMode: () => {},
  openSearch: () => {},
});

export function useShell(): ShellContextValue {
  return useContext(ShellContext);
}

const SIDEBAR_KEY = "aom.sidebar.collapsed";

export function AppShell({
  children,
  initialTheme,
  userEmail,
  canSignOut = false,
}: {
  children: ReactNode;
  initialTheme: "dark" | "light";
  userEmail: string;
  /** Password mode only: show a sign-out button (Cloudflare Access sessions are ended at the edge). */
  canSignOut?: boolean;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [theme, setThemeState] = useState(initialTheme);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(SIDEBAR_KEY) === "1");
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setFocusMode(false);
  }, [pathname]);

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setCollapsed((c) => {
        window.localStorage.setItem(SIDEBAR_KEY, c ? "0" : "1");
        return !c;
      });
    } else {
      setMobileOpen((o) => !o);
    }
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (key === "b") {
        e.preventDefault();
        toggleSidebar();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleSidebar]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next === "dark");
    void setTheme(next);
  }

  const openSearch = useCallback(() => setPaletteOpen(true), []);

  const nav = (compact: boolean) => (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4" aria-label="Main">
      {NAV_SECTIONS.map((section) => (
        <div key={section.title}>
          {!compact ? (
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/65">{section.title}</p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={compact ? `${item.labelTh} · ${item.label}` : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-all",
                      active
                        ? "bg-accent/12 font-medium text-text"
                        : "text-muted hover:bg-elevated/70 hover:text-text",
                      compact && "justify-center px-0",
                    )}
                  >
                    {active && !compact ? (
                      <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-accent" aria-hidden />
                    ) : null}
                    <Icon
                      className={cn(
                        "size-4 shrink-0 transition-colors",
                        active ? "text-accent" : "text-muted/85 group-hover:text-text",
                      )}
                    />
                    {!compact ? (
                      <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
                        <span className="truncate">{item.labelTh}</span>
                        <span className="truncate text-[10.5px] font-normal text-muted/60">{item.label}</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const brand = (compact: boolean) => (
    <Link href="/" className={cn("group flex items-center gap-2.5", compact && "justify-center")}>
      <MasteryEmblem className="size-8 shrink-0 transition-transform duration-300 group-hover:rotate-30" />
      {!compact ? (
        <span className="leading-tight">
          <span className="block font-serif text-[14.5px] font-semibold tracking-wide text-text">The Art of Mastery</span>
          <span className="block text-[10px] tracking-[0.14em] text-muted">ศาสตร์แห่งความเชี่ยวชาญ</span>
        </span>
      ) : null}
    </Link>
  );

  return (
    <ShellContext.Provider value={{ focusMode, setFocusMode, openSearch }}>
      <div className="flex min-h-dvh">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border/80 bg-surface/90 backdrop-blur-md transition-[width] duration-200 lg:flex",
            collapsed ? "w-16" : "w-68",
            focusMode && "lg:hidden",
          )}
        >
          <div className={cn("flex h-15 items-center border-b border-border/70 px-4", collapsed && "justify-center px-0")}>
            {brand(collapsed)}
          </div>
          {nav(collapsed)}
          <div className={cn("flex items-center gap-1 border-t border-border/70 p-3", collapsed ? "flex-col" : "justify-between")}>
            {!collapsed ? (
              <span className="truncate rounded-md bg-elevated/60 px-2 py-1 text-[11px] text-muted" title={userEmail}>
                {userEmail}
              </span>
            ) : null}
            <div className={cn("flex gap-1", collapsed && "flex-col")}>
              {canSignOut ? <SignOutButton /> : null}
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-elevated hover:text-text"
                aria-label="Toggle theme"
                title="สลับธีม"
              >
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
              <button
                type="button"
                onClick={toggleSidebar}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-elevated hover:text-text"
                aria-label="Toggle sidebar"
                title="ย่อ/ขยายแถบข้าง (Ctrl+B)"
              >
                {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="surface-elevated absolute inset-y-0 left-0 flex w-72 flex-col border-r border-border bg-surface">
              <div className="flex h-15 items-center justify-between border-b border-border/70 px-4">
                {brand(false)}
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-2 text-muted hover:bg-elevated hover:text-text"
                  aria-label="Close menu"
                >
                  <X className="size-4" />
                </button>
              </div>
              {nav(false)}
              <div className="flex items-center justify-between border-t border-border/70 p-3">
                <span className="truncate text-[11px] text-muted">{userEmail}</span>
                <div className="flex items-center gap-1">
                  {canSignOut ? <SignOutButton /> : null}
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="rounded-lg p-2 text-muted hover:bg-elevated hover:text-text"
                    aria-label="Toggle theme"
                  >
                    {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </button>
                </div>
              </div>
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className={cn(
              "no-print sticky top-0 z-30 flex h-15 items-center justify-between gap-3 border-b border-border/75 bg-bg/80 px-4 backdrop-blur-md sm:px-6",
              focusMode && "hidden",
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-elevated hover:text-text lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </button>
              <button
                type="button"
                onClick={openSearch}
                className="flex h-9.5 w-full max-w-md items-center gap-2.5 rounded-xl border border-border/90 bg-surface/90 px-3.5 text-left text-sm text-muted shadow-xs transition-all hover:border-accent/45 hover:text-text"
              >
                <Search className="size-4 shrink-0 text-accent/80" />
                <span className="flex-1 truncate">ค้นหาบทเรียน แนวคิด หัวข้อ…</span>
                <kbd className="hidden rounded-md border border-border bg-elevated/80 px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                href="/training"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-border/80 bg-surface/80 px-3 text-xs font-medium text-muted transition-colors hover:border-accent/40 hover:text-text"
              >
                <Dumbbell className="size-3.5 text-accent" />
                สนามฝึก
              </Link>
              <Link
                href="/review"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-border/80 bg-surface/80 px-3 text-xs font-medium text-muted transition-colors hover:border-accent/40 hover:text-text"
              >
                <Repeat className="size-3.5 text-accent" />
                ทบทวน
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-lg p-2 text-muted transition-colors hover:bg-elevated hover:text-text lg:hidden"
                aria-label="Toggle theme"
                title="สลับธีม"
              >
                {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </button>
            </div>
          </header>
          <main className="flex-1">{children}</main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        className={cn(
          "no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border/80 bg-surface/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden",
          focusMode && "hidden",
        )}
        aria-label="Quick"
      >
        {[
          NAV_SECTIONS[0]!.items[0]!,
          NAV_SECTIONS[0]!.items[1]!,
          NAV_SECTIONS[1]!.items[0]!,
          NAV_SECTIONS[1]!.items[2]!,
          NAV_SECTIONS[2]!.items[2]!,
        ].map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-accent" : "text-muted",
              )}
            >
              {active ? <span className="absolute top-0 h-0.5 w-8 rounded-b-full bg-accent" aria-hidden /> : null}
              <Icon className="size-4.5" />
              {item.labelTh}
            </Link>
          );
        })}
      </nav>
      <div className="h-18 lg:hidden" aria-hidden />

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </ShellContext.Provider>
  );
}

function SignOutButton() {
  return (
    <form method="post" action="/logout">
      <button
        type="submit"
        className="rounded-lg p-2 text-muted transition-colors hover:bg-elevated hover:text-text"
        aria-label="Sign out"
        title="ออกจากระบบ"
      >
        <LogOut className="size-4" />
      </button>
    </form>
  );
}
