import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { ShoppingCart, CreditCard, Wallet, Package, AlertTriangle, TrendingUp, BadgePercent, Bell, Plus } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { etb, num } from "@/lib/format";
import { formatEC, formatECShort } from "@/lib/ethiopian-date";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";

export const Route = createFileRoute("/")({
  component: Dashboard,
});


function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function Dashboard() {
  const { sales, credits, products, expenses, users, notifications } = useApp();
  const { seeFinancials } = useCan();
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const todaySales = sales.filter(s => isSameDay(new Date(s.date), today));
  const todaySalesTotal = todaySales.reduce((s, x) => s + x.total, 0);

  const todayCreditGiven = credits.flatMap(c => c.entries)
    .filter(e => isSameDay(new Date(e.date), today)).reduce((s, e) => s + e.total, 0);
  const todayCollections = credits.flatMap(c => c.payments)
    .filter(p => isSameDay(new Date(p.date), today)).reduce((s, p) => s + p.amount, 0);
  const todayRevenue = todaySalesTotal + todayCollections;

  const monthSales = sales.filter(s => new Date(s.date) >= monthStart);
  const monthSalesTotal = monthSales.reduce((s, x) => s + x.total, 0);
  const monthCollections = credits.flatMap(c => c.payments)
    .filter(p => new Date(p.date) >= monthStart).reduce((s, p) => s + p.amount, 0);
  const monthRevenue = monthSalesTotal + monthCollections; // cash in

  const costOfItems = (items: { productId: string; qty: number }[]) =>
    items.reduce((sx, it) => sx + (products.find(p => p.id === it.productId)?.buyingPrice ?? 0) * it.qty, 0);

  // Profit is recognized ONCE at the time of the sale (cash or credit):
  // profit = selling - cost. Later credit payments are cash movements, not
  // profit, and must never affect this number.
  const monthCashSalesRevenue = monthSalesTotal;
  const monthCashSalesCost = monthSales.reduce((s, x) => s + costOfItems(x.items), 0);
  const monthCreditEntries = credits.flatMap(c => c.entries).filter(e => new Date(e.date) >= monthStart);
  const monthCreditRevenue = monthCreditEntries.reduce((s, e) => s + e.total, 0);
  const monthCreditCost = monthCreditEntries.reduce((s, e) => s + costOfItems(e.items), 0);
  const monthExpenses = expenses.filter(e => new Date(e.date) >= monthStart).reduce((s, e) => s + e.amount, 0);
  const monthProfit = (monthCashSalesRevenue + monthCreditRevenue)
    - (monthCashSalesCost + monthCreditCost) - monthExpenses;


  const inventoryCount = products.reduce((s, p) => s + p.shopQty + p.warehouseQty, 0);
  const lowStock = products.filter(p => p.shopQty + p.warehouseQty > 0 && p.shopQty + p.warehouseQty <= p.minStock);
  const outOfStock = products.filter(p => p.shopQty + p.warehouseQty === 0);

  const pendingCredit = credits.filter(c => c.status !== "Paid");

  // Charts
  const daily = useMemo(() => {
    const arr: { label: string; sales: number; credit: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const s = sales.filter(x => isSameDay(new Date(x.date), d)).reduce((a, x) => a + x.total, 0);
      const c = credits.flatMap(x => x.entries).filter(e => isSameDay(new Date(e.date), d)).reduce((a, e) => a + e.total, 0);
      arr.push({ label: formatECShort(d), sales: s, credit: c });
    }
    return arr;
  }, [sales, credits, today]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    sales.forEach(s => s.items.forEach(i => {
      const cur = map.get(i.productId) ?? { name: i.name, qty: 0, revenue: 0 };
      cur.qty += i.qty; cur.revenue += i.qty * i.price;
      map.set(i.productId, cur);
    }));
    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [sales]);

  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    monthSales.forEach(s => map.set(s.payment, (map.get(s.payment) ?? 0) + s.total));
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [monthSales]);

  const CHART_COLORS = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle={formatEC(today, { lang: "en" })} />

      <div className="bento">
        {/* Hero tile — today's cash in */}
        <div className="bento-tile glass-hero col-span-2 md:col-span-3 p-5 sm:p-6 text-accent-foreground">
          <div aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-primary/30 blur-3xl" />
          <div aria-hidden className="absolute -left-8 -bottom-8 h-32 w-32 rounded-full bg-accent/40 blur-3xl" />
          <div className="relative flex flex-col h-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-[0.22em] text-accent-foreground/75">Today’s Cash In</div>
                <div className="mt-2 font-display text-3xl sm:text-4xl font-semibold tabular text-primary">{etb(todayRevenue)}</div>
              </div>
              <Button asChild size="icon" className="rounded-full shrink-0" aria-label="New sale">
                <Link to="/sales">
                  <Plus className="h-5 w-5" />
                </Link>
              </Button>
            </div>
            <div className="mt-auto pt-5">
              <div className="w-20 h-0.5 rounded-full bg-accent-foreground/40" />
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-accent-foreground/70 text-[11px] uppercase tracking-wider">Credit Given</div>
                  <div className="mt-0.5 font-medium tabular">{etb(todayCreditGiven)}</div>
                </div>
                <div>
                  <div className="text-accent-foreground/70 text-[11px] uppercase tracking-wider">Collections</div>
                  <div className="mt-0.5 font-medium tabular">{etb(todayCollections)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-2 md:col-span-3 grid grid-cols-2 gap-3 md:gap-4">
          <KpiCard label="Today's Sales" value={etb(todaySalesTotal)} icon={<ShoppingCart className="h-4 w-4" />} tone="info" />
          <KpiCard label="Stock Units" value={num(inventoryCount)} icon={<Package className="h-4 w-4" />} />
          <KpiCard label="Low Stock" value={num(lowStock.length)} icon={<AlertTriangle className="h-4 w-4" />} tone="warning" />
          <KpiCard label="Out of Stock" value={num(outOfStock.length)} icon={<AlertTriangle className="h-4 w-4" />} tone="destructive" />
        </div>

        {seeFinancials && (
          <>
            <div className="col-span-1 md:col-span-3">
              <KpiCard label="Monthly Revenue" value={etb(monthRevenue)} icon={<TrendingUp className="h-4 w-4" />} tone="info" />
            </div>
            <div className="col-span-1 md:col-span-3">
              <KpiCard label="Monthly Profit" value={etb(monthProfit)} icon={<BadgePercent className="h-4 w-4" />} tone="success" />
            </div>
          </>
        )}
      </div>

      <div className="bento">
        <SectionCard title="Sales vs Credit (14 days)" className="col-span-2 md:col-span-4">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="sales" stroke="var(--color-chart-1)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="credit" stroke="var(--color-chart-3)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Payment Methods (This Month)" className="col-span-2 md:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentBreakdown} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {paymentBreakdown.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Top Products" className="col-span-2 md:col-span-4">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} stroke="var(--color-muted-foreground)" />
                <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="qty" fill="var(--color-chart-2)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Alerts" className="col-span-2 md:col-span-2" action={<Link to="/notifications" className="text-xs text-primary hover:underline">View all</Link>}>
          <div className="space-y-2">
            {notifications.slice(0, 5).map(n => (
              <div key={n.id} className="flex items-start gap-2 text-sm">
                <Bell className="h-3.5 w-3.5 mt-0.5 text-muted-foreground shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium truncate">{n.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{n.message}</div>
                </div>
              </div>
            ))}
            {notifications.length === 0 && <div className="text-sm text-muted-foreground">No notifications</div>}
          </div>
        </SectionCard>
      </div>

      <div className="bento">
        <SectionCard title="Recent Sales" className="col-span-2 md:col-span-3" action={<Link to="/sales" className="text-xs text-primary hover:underline">View all</Link>}>
          <div className="table-scroll -mx-4 sm:-mx-5">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="text-left font-medium px-4 py-2">Invoice</th>
                  <th className="text-left font-medium px-4 py-2">Date</th>
                  <th className="text-left font-medium px-4 py-2">Salesperson</th>
                  <th className="text-right font-medium px-4 py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {sales.slice(0, 6).map(s => (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="px-4 py-2 font-medium">{s.invoiceNo}</td>
                    <td className="px-4 py-2 text-muted-foreground tabular">{formatECShort(s.date)}</td>
                    <td className="px-4 py-2">{users.find(u => u.id === s.salespersonId)?.name}</td>
                    <td className="px-4 py-2 text-right tabular">{etb(s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard title="Pending Credit" className="col-span-2 md:col-span-3" action={<Link to="/credit" className="text-xs text-primary hover:underline">View all</Link>}>
          <div className="table-scroll -mx-4 sm:-mx-5">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="text-left font-medium px-4 py-2">Customer</th>
                  <th className="text-left font-medium px-4 py-2">Due</th>
                  <th className="text-left font-medium px-4 py-2">Status</th>
                  <th className="text-right font-medium px-4 py-2">Balance</th>
                </tr>
              </thead>
              <tbody>
                {pendingCredit.slice(0, 6).map(c => {
                  const total = c.entries.reduce((s, e) => s + e.total, 0);
                  const paid = c.payments.reduce((s, p) => s + p.amount, 0);
                  return (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="px-4 py-2 font-medium">{c.customerName}</td>
                      <td className="px-4 py-2 text-muted-foreground tabular">{formatECShort(c.dueDate)}</td>
                      <td className="px-4 py-2"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-2 text-right tabular">{etb(total - paid)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
