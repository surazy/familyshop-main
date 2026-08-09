import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer, ShieldAlert } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { PageHeader, SectionCard } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { etb, num } from "@/lib/format";
import { toEC } from "@/lib/ethiopian-date";
import { toast } from "sonner";

export const Route = createFileRoute("/reports")({
  component: ReportsPage,
});


function ReportsPage() {
  const { seeReports } = useCan();
  if (!seeReports) return <Restricted />;

  const { sales, credits, products, expenses, users } = useApp();
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "365d">("30d");

  const cutoff = useMemo(() => {
    const days = { "7d": 7, "30d": 30, "90d": 90, "365d": 365 }[range];
    return new Date(Date.now() - days * 86400000);
  }, [range]);

  const filteredSales = sales.filter(s => new Date(s.date) >= cutoff);
  const filteredExpenses = expenses.filter(e => new Date(e.date) >= cutoff);
  const filteredCollections = credits.flatMap(c => c.payments).filter(p => new Date(p.date) >= cutoff).reduce((s, p) => s + p.amount, 0);
  const filteredCreditEntries = credits.flatMap(c => c.entries).filter(e => new Date(e.date) >= cutoff);

  // Cash-in view (Sales tab): direct sales + all collections in range.
  const salesRevenue = filteredSales.reduce((s, x) => s + x.total, 0);
  const revenue = salesRevenue + filteredCollections;

  // Profit (accrual): recognized ONCE at the time of the sale — for cash
  // sales AND when credit is given — as selling - cost. Credit payments are
  // cash movements only and must NEVER change profit.
  const costOfItems = (items: { productId: string; qty: number }[]) =>
    items.reduce((sx, it) => sx + (products.find(p => p.id === it.productId)?.buyingPrice ?? 0) * it.qty, 0);
  const salesCogs = filteredSales.reduce((s, x) => s + costOfItems(x.items), 0);
  const creditRevenue = filteredCreditEntries.reduce((s, e) => s + e.total, 0);
  const creditCogs = filteredCreditEntries.reduce((s, e) => s + costOfItems(e.items), 0);
  const realizedRevenue = salesRevenue + creditRevenue;
  const cogs = salesCogs + creditCogs;
  const exp = filteredExpenses.reduce((s, x) => s + x.amount, 0);
  const grossProfit = realizedRevenue - cogs;
  const netProfit = grossProfit - exp;

  const creditTotal = credits.flatMap(c => c.entries).reduce((s, e) => s + e.total, 0);
  const creditCollected = credits.flatMap(c => c.payments).reduce((s, p) => s + p.amount, 0);
  const creditOutstanding = creditTotal - creditCollected;
  const overdue = credits.filter(c => c.status === "Overdue");

  const byPerson = users.filter(u => u.role !== "admin").map(u => {
    const sp = filteredSales.filter(s => s.salespersonId === u.id);
    const cr = credits.filter(c => c.salespersonId === u.id);
    return {
      name: u.name,
      sales: sp.reduce((a, s) => a + s.total, 0),
      invoices: sp.length,
      credit: cr.flatMap(c => c.entries).reduce((a, e) => a + e.total, 0),
      collections: cr.flatMap(c => c.payments).reduce((a, p) => a + p.amount, 0),
    };
  }).sort((a, b) => b.sales - a.sales);

  const productAgg = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number; profit: number }>();
    filteredSales.forEach(s => s.items.forEach(i => {
      const cur = map.get(i.productId) ?? { name: i.name, qty: 0, revenue: 0, profit: 0 };
      const buy = products.find(p => p.id === i.productId)?.buyingPrice ?? 0;
      cur.qty += i.qty;
      cur.revenue += i.qty * i.price;
      cur.profit += i.qty * (i.price - buy);
      map.set(i.productId, cur);
    }));
    return [...map.values()];
  }, [filteredSales, products]);

  const ecToday = toEC(new Date());
  const todayLabel = `${ecToday.day}/${ecToday.month}/${ecToday.year}`;

  const reportRows = [
    ["Financial"],
    ["Metric", "Value"],
    ["Revenue", realizedRevenue],
    ["COGS", cogs],
    ["Gross Profit", grossProfit],
    ["Expenses", exp],
    ["Net Profit", netProfit],
    [],
    ["Sales"],
    ["Metric", "Value"],
    ["Cash In (sales + credit collections)", revenue],
    ["Invoices", filteredSales.length],
    ["Average Sale", filteredSales.length ? revenue / filteredSales.length : 0],
    ["Items Sold", filteredSales.reduce((s, x) => s + x.items.reduce((a, i) => a + i.qty, 0), 0)],
    [],
    ["Credit"],
    ["Metric", "Value"],
    ["Total Given", creditTotal],
    ["Collected", creditCollected],
    ["Outstanding", creditOutstanding],
    ["Overdue Accounts", overdue.length],
    [],
    ["Inventory"],
    ["Metric", "Value"],
    ["SKUs", products.length],
    ["Units", products.reduce((s, p) => s + p.shopQty + p.warehouseQty, 0)],
    ["Inventory Value", products.reduce((s, p) => s + (p.shopQty + p.warehouseQty) * p.buyingPrice, 0)],
    ["Out of Stock", products.filter(p => p.shopQty + p.warehouseQty === 0).length],
    [],
    ["Top Products"],
    ["Product", "Units", "Revenue", "Profit"],
    ...productAgg.sort((a, b) => b.profit - a.profit).map(p => [p.name, p.qty, p.revenue, p.profit]),
    [],
    ["Salesperson Performance"],
    ["Name", "Sales", "Invoices", "Credit Given", "Collections"],
    ...byPerson.map(p => [p.name, p.sales, p.invoices, p.credit, p.collections]),
  ];

  function csvCell(value: string | number | undefined) {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  function exportCsv() {
    const csv = reportRows.map(row => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reports-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  }

  async function exportPdf() {
    try {
      const [{ default: jsPDF }, autoTableMod] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);
      const autoTable = (autoTableMod as any).default ?? (autoTableMod as any);
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      doc.setFontSize(18);
      doc.text("የቤተሰብ ሱቅ — Reports", 40, 40);
      doc.setFontSize(10);
      doc.setTextColor(120);
      doc.text(`${todayLabel} · Range: ${range}`, 40, 58);
      doc.setTextColor(0);

      let cursorY = 80;
      let i = 0;
      while (i < reportRows.length) {
        const row = reportRows[i];
        if (row.length === 1) {
          // Section title
          const title = String(row[0]);
          // Find header + body
          const header = reportRows[i + 1] ?? [];
          const bodyRows: (string | number | undefined)[][] = [];
          let j = i + 2;
          while (j < reportRows.length && reportRows[j].length > 1) {
            bodyRows.push(reportRows[j]);
            j++;
          }
          doc.setFontSize(13);
          doc.text(title, 40, cursorY);
          cursorY += 6;
          autoTable(doc, {
            startY: cursorY,
            head: [header.map(c => String(c ?? ""))],
            body: bodyRows.map(r => r.map(c =>
              typeof c === "number" ? c.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(c ?? "")
            )),
            styles: { fontSize: 9, cellPadding: 4 },
            headStyles: { fillColor: [15, 23, 42], textColor: 255 },
            margin: { left: 40, right: 40 },
            theme: "grid",
          });
          cursorY = (doc as any).lastAutoTable.finalY + 18;
          i = j;
        } else {
          i++;
        }
      }

      doc.save(`reports-${range}-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success("PDF downloaded");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export PDF");
    }
  }

  const sections = [
    {
      key: "financial",
      label: "Financial",
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 sm:gap-4">
            <Stat label="Revenue" value={etb(realizedRevenue)} className="text-[clamp(0.8rem,3.8vw,1.15rem)]" />
            <Stat label="COGS" value={etb(cogs)} className="text-[clamp(0.8rem,3.8vw,1.15rem)]" />
            <Stat label="Gross Profit" value={etb(grossProfit)} tone="success" className="text-[clamp(0.8rem,3.8vw,1.15rem)]" />
            <Stat label="Expenses" value={etb(exp)} tone="warning" className="text-[clamp(0.8rem,3.8vw,1.15rem)]" />
            <Stat label="Net Profit" value={etb(netProfit)} tone={netProfit >= 0 ? "success" : "destructive"} className="text-[clamp(0.8rem,3.8vw,1.15rem)]" />
          </div>
        </div>
      ),
    },
    {
      key: "sales",
      label: "Sales",
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
            <Stat label="Cash In" value={etb(revenue)} />
            <Stat label="Invoices" value={num(filteredSales.length)} />
            <Stat label="Average Sale" value={etb(filteredSales.length ? revenue / filteredSales.length : 0)} />
            <Stat label="Items Sold" value={num(filteredSales.reduce((s, x) => s + x.items.reduce((a, i) => a + i.qty, 0), 0))} />
          </div>
          <SectionCard title="Top Products by Profit">
            <div className="table-scroll">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground border-b"><tr><th className="text-left py-2">Product</th><th className="text-right py-2">Units</th><th className="text-right py-2">Revenue</th><th className="text-right py-2">Profit</th></tr></thead>
                <tbody>
                  {productAgg.sort((a, b) => b.profit - a.profit).slice(0, 10).map(p => (
                    <tr key={p.name} className="border-b last:border-0"><td className="py-2">{p.name}</td><td className="py-2 text-right tabular">{p.qty}</td><td className="py-2 text-right tabular">{etb(p.revenue)}</td><td className="py-2 text-right tabular text-[color:var(--color-success)]">{etb(p.profit)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      ),
    },
    {
      key: "credit",
      label: "Credit",
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
            <Stat label="Total Given" value={etb(creditTotal)} />
            <Stat label="Collected" value={etb(creditCollected)} tone="success" />
            <Stat label="Outstanding" value={etb(creditOutstanding)} tone="warning" />
            <Stat label="Overdue Accounts" value={num(overdue.length)} tone="destructive" />
          </div>
          <SectionCard title="Customers by Debt">
            {(() => {
              const rows = credits.map(c => {
                const t = c.entries.reduce((s, e) => s + e.total, 0);
                const p = c.payments.reduce((s, x) => s + x.amount, 0);
                return { name: c.customerName, t, p, b: t - p };
              }).sort((a, b) => b.b - a.b);
              return (
                <>
                  {/* Desktop */}
                  <div className="hidden sm:block table-scroll">
                    <table className="w-full text-sm">
                      <thead className="text-xs text-muted-foreground border-b"><tr><th className="text-left py-2">Customer</th><th className="text-right py-2">Total</th><th className="text-right py-2">Paid</th><th className="text-right py-2">Balance</th></tr></thead>
                      <tbody>
                        {rows.map(c => (
                          <tr key={c.name} className="border-b last:border-0"><td className="py-2">{c.name}</td><td className="py-2 text-right tabular">{etb(c.t)}</td><td className="py-2 text-right tabular">{etb(c.p)}</td><td className="py-2 text-right tabular font-medium">{etb(c.b)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Mobile cards */}
                  <div className="sm:hidden space-y-2">
                    {rows.map(c => (
                      <div key={c.name} className="rounded-lg border p-3 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="font-medium leading-tight truncate">{c.name}</div>
                          <div className="text-right shrink-0">
                            <div className="text-xs text-muted-foreground">Balance</div>
                            <div className="text-sm font-semibold tabular">{etb(c.b)}</div>
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Total: <span className="tabular text-foreground">{etb(c.t)}</span></span>
                          <span>Paid: <span className="tabular text-[color:var(--color-success)]">{etb(c.p)}</span></span>
                        </div>
                      </div>
                    ))}
                    {rows.length === 0 && <div className="text-center py-6 text-muted-foreground text-sm">No credit customers</div>}
                  </div>
                </>
              );
            })()}
          </SectionCard>
        </div>
      ),
    },
    {
      key: "inventory",
      label: "Inventory",
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
            <Stat label="SKUs" value={num(products.length)} />
            <Stat label="Units" value={num(products.reduce((s, p) => s + p.shopQty + p.warehouseQty, 0))} />
            <Stat label="Inventory Value" value={etb(products.reduce((s, p) => s + (p.shopQty + p.warehouseQty) * p.buyingPrice, 0))} />
            <Stat label="Out of Stock" value={num(products.filter(p => p.shopQty + p.warehouseQty === 0).length)} tone="destructive" />
          </div>
          <SectionCard title="Top Selling">
            <div className="table-scroll">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground border-b"><tr><th className="text-left py-2">Product</th><th className="text-right py-2">Units</th><th className="text-right py-2">Revenue</th></tr></thead>
                <tbody>
                  {productAgg.sort((a, b) => b.qty - a.qty).slice(0, 10).map(p => (
                    <tr key={p.name} className="border-b last:border-0"><td className="py-2">{p.name}</td><td className="py-2 text-right tabular">{p.qty}</td><td className="py-2 text-right tabular">{etb(p.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      ),
    },
    {
      key: "employees",
      label: "Employees",
      content: (
        <SectionCard title="Salesperson Performance">
          <div className="table-scroll">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground border-b"><tr><th className="text-left py-2">Name</th><th className="text-right py-2">Sales</th><th className="text-right py-2">Invoices</th><th className="text-right py-2">Credit Given</th><th className="text-right py-2">Collections</th></tr></thead>
              <tbody>
                {byPerson.map(p => (
                  <tr key={p.name} className="border-b last:border-0"><td className="py-2 font-medium">{p.name}</td><td className="py-2 text-right tabular">{etb(p.sales)}</td><td className="py-2 text-right tabular">{p.invoices}</td><td className="py-2 text-right tabular">{etb(p.credit)}</td><td className="py-2 text-right tabular text-[color:var(--color-success)]">{etb(p.collections)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle={todayLabel}
        actions={
          <>
            <div className="flex border rounded-md overflow-hidden text-xs">
              {(["7d", "30d", "90d", "365d"] as const).map(r => (
                <button key={r} onClick={() => setRange(r)}
                  className={`px-3 py-1.5 ${range === r ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                  {r === "365d" ? "1y" : r}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={exportCsv} className="gap-2"><FileSpreadsheet className="h-4 w-4" />Excel</Button>
            <Button size="sm" onClick={exportPdf} className="gap-2"><Download className="h-4 w-4" />PDF</Button>
            <Button size="sm" onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" />Print</Button>
          </>
        } />

      {/* Mobile: vertical stack, one section after another */}
      <div className="md:hidden space-y-6">
        {sections.map((s, i) => (
          <section key={s.key} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{s.label}</h2>
              <span className="text-xs text-muted-foreground">{i + 1} / {sections.length}</span>
            </div>
            {s.content}
          </section>
        ))}
      </div>


      {/* Desktop: tabs */}
      <div className="hidden md:block">
        <Tabs defaultValue="financial">
          <TabsList>
            {sections.map(s => (
              <TabsTrigger key={s.key} value={s.key}>{s.label}</TabsTrigger>
            ))}
          </TabsList>
          {sections.map(s => (
            <TabsContent key={s.key} value={s.key} className="space-y-4">
              {s.content}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "default", className = "" }: { label: string; value: string; tone?: "default" | "success" | "warning" | "destructive"; className?: string }) {
  const map = {
    default: "",
    success: "text-[color:var(--color-success)]",
    warning: "text-[color:var(--color-warning)]",
    destructive: "text-destructive",
  };
  return (
    <div className="kpi-card !p-3 sm:!p-4 min-w-0 overflow-hidden">
      <div className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground truncate">{label}</div>
      <div className={`mt-1.5 font-semibold tabular leading-tight text-[clamp(0.8rem,3.2vw,1.125rem)] ${map[tone]} ${className}`}>{value}</div>
    </div>
  );
}


function Restricted() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <ShieldAlert className="h-12 w-12 text-muted-foreground mb-3" />
      <h2 className="text-xl font-semibold">Admins only</h2>
      <p className="text-sm text-muted-foreground mt-2 max-w-sm">Reports are restricted to administrators. Switch role from the top-right user menu.</p>
      <Link to="/" className="mt-4 text-sm text-primary hover:underline">Back to dashboard</Link>
    </div>
  );
}
