import { createFileRoute } from "@tanstack/react-router";
import { useApp } from "@/contexts/AppContext";
import { PageHeader, SectionCard } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { formatEC } from "@/lib/ethiopian-date";
import { AlertTriangle, Bell, CheckCheck, CreditCard, Package, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
});


const ICONS = {
  low_stock: AlertTriangle,
  out_of_stock: Package,
  overdue: CreditCard,
  large_sale: ShoppingCart,
  transfer: Package,
  expense: Bell,
  info: Bell,
} as const;

function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" subtitle="System alerts and reminders"
        actions={<Button variant="outline" size="sm" onClick={markAllNotificationsRead} className="gap-2"><CheckCheck className="h-4 w-4" />Mark all read</Button>} />

      <SectionCard>
        <div className="divide-y -my-2">
          {notifications.map(n => {
            const Icon = ICONS[n.type] ?? Bell;
            return (
              <button key={n.id} onClick={() => markNotificationRead(n.id)} className={cn(
                "w-full text-left flex items-start gap-3 py-3 px-1 hover:bg-muted/30 rounded-md",
                !n.read && "bg-accent/5"
              )}>
                <div className={cn("h-9 w-9 rounded-md grid place-items-center shrink-0",
                  n.type === "out_of_stock" || n.type === "overdue" ? "bg-destructive/15 text-destructive" :
                  n.type === "low_stock" ? "bg-[color:var(--color-warning)]/15 text-[color:var(--color-warning)]" :
                  "bg-muted text-foreground")}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-medium truncate">{n.title}</div>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                  </div>
                  <div className="text-sm text-muted-foreground">{n.message}</div>
                  <div className="text-xs text-muted-foreground mt-1">{formatEC(n.date, { withTime: true })}</div>
                </div>
              </button>
            );
          })}
          {notifications.length === 0 && <div className="text-center py-8 text-muted-foreground">No notifications</div>}
        </div>
      </SectionCard>
    </div>
  );
}
