import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, ShoppingCart, CreditCard, Package, Receipt, BarChart3, Bell, Settings, LogOut } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, group: "Overview", roles: ["admin", "coordinator", "salesperson"] },
  { to: "/sales", label: "Sales", icon: ShoppingCart, group: "Trade", roles: ["admin", "coordinator", "salesperson"] },
  { to: "/credit", label: "Credit", icon: CreditCard, group: "Trade", roles: ["admin", "coordinator", "salesperson"] },
  { to: "/inventory", label: "Inventory", icon: Package, group: "Trade", roles: ["admin", "coordinator", "salesperson"] },
  { to: "/expenses", label: "Expenses", icon: Receipt, group: "Books", roles: ["admin", "coordinator"] },
  { to: "/reports", label: "Reports", icon: BarChart3, group: "Books", roles: ["admin"] },
  { to: "/notifications", label: "Notifications", icon: Bell, group: "System", roles: ["admin", "coordinator", "salesperson"] },
  { to: "/settings", label: "Settings", icon: Settings, group: "System", roles: ["admin"] },
] as const;

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const { role } = useCan();
  const { currentUser, businessName, notifications, signOut } = useApp();
  const pathname = useRouterState({ select: r => r.location.pathname });
  const unread = notifications.filter(n => !n.read).length;

  const visible = NAV.filter(n => (n.roles as readonly string[]).includes(role));
  const groups = Array.from(new Set(visible.map(n => n.group)));

  return (
    <aside className={cn(
      "shrink-0 h-screen sticky top-0 bg-sidebar text-sidebar-foreground flex flex-col transition-[width] duration-300",
      collapsed ? "w-[72px]" : "w-64"
    )}>
      <div className={cn("flex items-center gap-3 px-4 pt-5 pb-4", collapsed && "justify-center px-0")}>
        <BrandMark size={collapsed ? "sm" : "md"} />
        {!collapsed && (
          <div className="min-w-0">
            <div className="font-display font-semibold text-[15px] leading-tight truncate">{businessName}</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-sidebar-primary/90">Merchandise</div>
          </div>
        )}
      </div>
      <div className={cn("mx-4 gold-rule opacity-60", collapsed && "mx-3")} />

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {groups.map(group => (
          <div key={group} className="space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-sidebar-foreground/40">
                {group}
              </div>
            )}
            {visible.filter(n => n.group === group).map(item => {
              const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all",
                    collapsed && "justify-center px-0",
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[3px] rounded-r-full bg-sidebar-primary" />}
                  <Icon className={cn("h-[18px] w-[18px] shrink-0", active && "text-sidebar-primary")} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {item.to === "/notifications" && unread > 0 && (
                    <span className={cn(
                      "ml-auto rounded-full bg-destructive text-destructive-foreground text-[10px] px-1.5 py-0.5 leading-none",
                      collapsed && "absolute top-1 right-2 ml-0"
                    )}>
                      {unread}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3">
        <div className={cn(
          "rounded-2xl bg-sidebar-accent/70 p-3 flex items-center gap-2.5 text-sm",
          collapsed && "bg-transparent p-0 justify-center"
        )}>
          {!collapsed && (
            <>
              <div className="h-9 w-9 rounded-full bg-sidebar-primary/20 text-sidebar-primary grid place-items-center text-xs font-semibold">
                {currentUser.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium leading-tight">{currentUser.name}</div>
                <div className="truncate text-[11px] text-sidebar-foreground/55 capitalize">{currentUser.role}</div>
              </div>
            </>
          )}
          <button onClick={signOut} aria-label="Sign out" className="text-sidebar-foreground/60 hover:text-sidebar-primary transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
