import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Camera,
  FileVideo,
  Settings,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import NotificationToast from "./NotificationToast";

const NAV = [
  { to: "/",         label: "Мониторинг",     icon: LayoutDashboard },
  { to: "/cameras",  label: "Камеры",          icon: Camera },
  { to: "/events",   label: "Архив событий",   icon: FileVideo },
  { to: "/settings", label: "Настройки",       icon: Settings },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Сайдбар ── */}
      <aside className="flex w-56 flex-shrink-0 flex-col border-r border-border bg-card">
        {/* Лого */}
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border">
          <Shield className="h-5 w-5 text-primary" />
          <span className="text-sm font-bold tracking-widest text-foreground">
            SENTINEL<span className="text-primary">.VMS</span>
          </span>
        </div>

        {/* Навигация */}
        <nav className="flex-1 space-y-0.5 p-2 pt-3">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active =
              to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);
            return (
              <NavLink
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {label}
              </NavLink>
            );
          })}
        </nav>

        {/* Версия внизу */}
        <div className="px-5 py-3 border-t border-border">
          <p className="text-xs text-muted-foreground">v1.0.0 MVP</p>
        </div>
      </aside>

      {/* ── Контент ── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>

      {/* ── Уведомления ── */}
      <NotificationToast />
    </div>
  );
}
