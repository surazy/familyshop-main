import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Package, CreditCard, BarChart3, Plus, Bell, ShoppingCart } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/app-types";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; badge?: "notifications" };

const TABS: Record<Role, NavItem[]> = {
  admin: [
    { to: "/", label: "Home", icon: LayoutDashboard },
    { to: "/inventory", label: "Stock", icon: Package },
    { to: "/credit", label: "Credit", icon: CreditCard },
    { to: "/reports", label: "Reports", icon: BarChart3 },
  ],
  coordinator: [
    { to: "/", label: "Home", icon: LayoutDashboard },
    { to: "/inventory", label: "Stock", icon: Package },
    { to: "/credit", label: "Credit", icon: CreditCard },
    { to: "/sales", label: "Sales", icon: ShoppingCart },
  ],
  salesperson: [
    { to: "/", label: "Home", icon: LayoutDashboard },
    { to: "/credit", label: "Credit", icon: CreditCard },
    { to: "/notifications", label: "Alerts", icon: Bell, badge: "notifications" },
    { to: "/inventory", label: "Stock", icon: Package },
  ],
};

export function MobileNav() {
  const { role } = useCan();
  const { notifications } = useApp();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: r => r.location.pathname });
  const unread = notifications.filter(n => !n.read).length;

  const items = TABS[role] ?? TABS.salesperson;
  // Split 4 items: 2 left, FAB, 2 right
  const left = items.slice(0, 2);
  const right = items.slice(2);

  const renderItem = (item: NavItem) => {
    const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
    const Icon = item.icon;
    const showBadge = item.badge === "notifications" && unread > 0;
    return (
      <Link
        key={item.to}
        to={item.to}
        className={cn(
          "group relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-fluid-nav font-medium transition-colors min-w-0",
          active ? "text-primary" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <span
          className={cn(
            "relative grid h-7 w-7 place-items-center rounded-lg transition-all",
            active
              ? "bg-primary/12 text-primary"
              : "text-muted-foreground group-hover:bg-muted"
          )}
        >
          <Icon className={cn("h-[15px] w-[15px]", active && "stroke-[2.4]")} />
          {showBadge && (
            <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] leading-[14px] text-center font-semibold">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </span>
        <span className={cn("truncate max-w-full leading-none", active && "font-semibold")}>{item.label}</span>
        {active && <span className="absolute -top-px h-[2px] w-6 rounded-full bg-accent" />}
      </Link>
    );
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 no-print"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="relative glass shadow-[0_-8px_24px_-14px_rgba(0,0,0,0.35)]">
        {/* Center quick action — New Sale */}
        <button
          type="button"
          onClick={() => navigate({ to: "/sales" })}
          aria-label="New Sale"
          className="absolute left-1/2 -translate-x-1/2 -top-6 grid h-12 w-12 place-items-center rounded-2xl glass-fab text-primary-foreground outline outline-4 outline-background"
        >
          <Plus className="h-5 w-5 stroke-[2.6]" />
        </button>

        <div
          className="grid items-stretch"
          style={{ gridTemplateColumns: `repeat(${left.length}, minmax(0, 1fr)) 64px repeat(${right.length}, minmax(0, 1fr))` }}
        >
          {left.map(renderItem)}
          <div aria-hidden className="pointer-events-none" />
          {right.map(renderItem)}
        </div>
      </div>
    </nav>
  );
}
