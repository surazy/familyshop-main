import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2, Repeat } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { PageHeader, SectionCard } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { etb } from "@/lib/format";
import { formatECShort } from "@/lib/ethiopian-date";
import { toast } from "sonner";

export const Route = createFileRoute("/expenses")({
  component: ExpensesPage,
});



function ExpensesPage() {
  const { expenses, expenseCategories, users, sales, credits, products, addExpense, updateExpense, deleteExpense, currentUser } = useApp();
  const { isAdmin, seeFinancials } = useCan();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCat = expenseCategories.map(c => ({
    name: c.name,
    total: expenses.filter(e => e.categoryId === c.id).reduce((s, e) => s + e.amount, 0),
  })).filter(x => x.total > 0);

  const now = new Date();
  const monthKey = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const thisMonthTotal = expenses.filter(e => monthKey(e.date) === thisMonthKey).reduce((s, e) => s + e.amount, 0);
  const byMonthMap = new Map<string, number>();
  expenses.forEach(e => {
    const k = monthKey(e.date);
    byMonthMap.set(k, (byMonthMap.get(k) ?? 0) + e.amount);
  });
  const byMonth = Array.from(byMonthMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([k, v]) => {
      const [y, m] = k.split("-");
      const label = new Date(Number(y), Number(m) - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });
      return { key: k, label, total: v };
    });

  const monthStart = useMemo(() => new Date(now.getFullYear(), now.getMonth(), 1), [now]);
  const monthSales = useMemo(() => sales.filter(s => new Date(s.date) >= monthStart), [sales, monthStart]);
  const monthCollections = credits.flatMap(c => c.payments).filter(p => new Date(p.date) >= monthStart).reduce((s, p) => s + p.amount, 0);
  const monthRevenue = monthSales.reduce((s, x) => s + x.total, 0) + monthCollections;
  const monthCogs = monthSales.reduce((s, x) =>
    s + x.items.reduce((sx, it) => sx + (products.find(p => p.id === it.productId)?.buyingPrice ?? 0) * it.qty, 0), 0);
  const netProfit = monthRevenue - monthCogs - thisMonthTotal;

  const fixedCategories = expenseCategories.filter(c => c.isFixed);
  const paidFixedThisMonth = new Set(
    expenses.filter(e => monthKey(e.date) === thisMonthKey).map(e => e.categoryId),
  );
  const unpaidFixed = fixedCategories.filter(c => !paidFixedThisMonth.has(c.id));
  const fixedMonthlyTotal = fixedCategories.reduce((s, c) => s + (c.defaultAmount || 0), 0);

  async function recordFixed(categoryId: string, amount: number, name: string) {
    if (amount <= 0) { toast.error(`Set a default amount for ${name} in Settings first`); return; }
    try {
      await addExpense({ date: new Date().toISOString(), categoryId, amount, description: `${name} — monthly`, recordedBy: currentUser.id });
      toast.success(`${name} recorded`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not record expense"); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Expenses" subtitle="Operating expenses by category"
        actions={<Button onClick={() => setOpen(true)} className="gap-2"><Plus className="h-4 w-4" />New Expense</Button>} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">This Month Expenses</div><div className="mt-2 text-lg font-semibold tabular">{etb(thisMonthTotal)}</div></div>
        <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Fixed / Month</div><div className="mt-2 text-lg font-semibold tabular">{etb(fixedMonthlyTotal)}</div></div>
        {seeFinancials ? (
          <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Net Profit (Month)</div><div className={`mt-2 text-lg font-semibold tabular ${netProfit >= 0 ? "text-success" : "text-destructive"}`}>{etb(netProfit)}</div></div>
        ) : (
          <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Entries</div><div className="mt-2 text-lg font-semibold tabular">{expenses.length}</div></div>
        )}
        <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Categories</div><div className="mt-2 text-lg font-semibold tabular">{expenseCategories.length}</div></div>
      </div>

      {fixedCategories.length > 0 && (
        <SectionCard title="Monthly Fixed Expenses" action={<span className="text-xs text-muted-foreground">{fixedCategories.length - unpaidFixed.length}/{fixedCategories.length} recorded this month</span>}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {fixedCategories.map(c => {
              const paid = paidFixedThisMonth.has(c.id);
              return (
                <div key={c.id} className={`flex items-center justify-between gap-3 rounded-md border p-3 ${paid ? "bg-muted/40" : ""}`}>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{c.name}</div>
                    <div className="text-xs text-muted-foreground tabular">{etb(c.defaultAmount)}{paid && " · paid"}</div>
                  </div>
                  <Button size="sm" variant={paid ? "outline" : "default"} disabled={paid} onClick={() => recordFixed(c.id, c.defaultAmount, c.name)} className="gap-1 shrink-0">
                    <Repeat className="h-3.5 w-3.5" />{paid ? "Done" : "Record"}
                  </Button>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard title="By Category">
          <div className="space-y-2">
            {byCat.sort((a, b) => b.total - a.total).map(c => (
              <div key={c.name} className="flex items-center justify-between text-sm">
                <span>{c.name}</span><span className="tabular font-medium">{etb(c.total)}</span>
              </div>
            ))}
            {byCat.length === 0 && <div className="text-sm text-muted-foreground">No expenses yet</div>}
          </div>
        </SectionCard>

        <SectionCard title="Monthly Totals">
          <div className="space-y-2">
            {byMonth.map(m => (
              <div key={m.key} className="flex items-center justify-between text-sm">
                <span className={m.key === thisMonthKey ? "font-medium" : ""}>{m.label}</span>
                <span className="tabular font-medium">{etb(m.total)}</span>
              </div>
            ))}
            {byMonth.length === 0 && <div className="text-sm text-muted-foreground">No expenses yet</div>}
          </div>
        </SectionCard>


        <SectionCard title="Expense Entries" className="lg:col-span-3">
          <div className="table-scroll -mx-4 sm:-mx-5">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground border-b">
                <tr><th className="text-left py-2 px-4">Date (EC)</th><th className="text-left py-2 px-4">Category</th><th className="text-left py-2 px-4">Description</th><th className="text-left py-2 px-4">By</th><th className="text-right py-2 px-4">Amount</th>{isAdmin && <th className="py-2 px-4"></th>}</tr>
              </thead>
              <tbody>
                {expenses.map(e => (
                  <tr key={e.id} className="border-b last:border-0">
                    <td className="py-2 px-4 tabular">{formatECShort(e.date)}</td>
                    <td className="py-2 px-4">{expenseCategories.find(c => c.id === e.categoryId)?.name}</td>
                    <td className="py-2 px-4 text-muted-foreground">{e.description}</td>
                    <td className="py-2 px-4">{users.find(u => u.id === e.recordedBy)?.name}</td>
                    <td className="py-2 px-4 text-right tabular font-medium">{etb(e.amount)}</td>
                    {isAdmin && (
                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => setEditId(e.id)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => {
                          if (!window.confirm(`Cancel this expense of ${etb(e.amount)}?`)) return;
                          deleteExpense(e.id);
                          toast.success("Expense cancelled");
                        }}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      <NewExpenseDialog open={open} onClose={() => setOpen(false)} />
      <EditExpenseDialog id={editId} onClose={() => setEditId(null)} />
    </div>
  );

  function NewExpenseDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const firstCat = expenseCategories[0];
    const [categoryId, setCategoryId] = useState(firstCat?.id);
    const [amount, setAmount] = useState(firstCat?.defaultAmount ?? 0);
    const [description, setDescription] = useState("");
    const selected = expenseCategories.find(c => c.id === categoryId);
    function pickCategory(id: string) {
      setCategoryId(id);
      const cat = expenseCategories.find(c => c.id === id);
      if (cat && cat.defaultAmount > 0) setAmount(cat.defaultAmount);
    }
    return (
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent>
          <DialogHeader><DialogTitle>New Expense</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={pickCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{expenseCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}{c.isFixed ? " · fixed" : ""}</SelectItem>)}</SelectContent>
              </Select>
              {selected?.isFixed && <div className="mt-1 text-[11px] text-muted-foreground">Monthly fixed · default {etb(selected.defaultAmount)}</div>}
            </div>
            <div><Label>Amount (ETB)</Label><Input type="number" value={amount || ""} onChange={e => setAmount(Number(e.target.value) || 0)} /></div>
            <div className="col-span-2"><Label>Description</Label><Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional note" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={() => {
              if (!categoryId || amount <= 0) { toast.error("Category and amount required"); return; }
              addExpense({ date: new Date().toISOString(), categoryId, amount, description, recordedBy: currentUser.id });
              toast.success("Expense recorded");
              setAmount(0); setDescription("");
              onClose();
            }}>Record</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }


  function EditExpenseDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
    const existing = expenses.find(e => e.id === id);
    const [categoryId, setCategoryId] = useState(existing?.categoryId ?? expenseCategories[0]?.id);
    const [amount, setAmount] = useState(existing?.amount ?? 0);
    const [description, setDescription] = useState(existing?.description ?? "");
    if (!existing) return null;
    return (
      <Dialog open={!!id} onOpenChange={(v) => !v && onClose()}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Expense</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Category</Label><Select value={categoryId} onValueChange={setCategoryId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{expenseCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Amount (ETB)</Label><Input type="number" value={amount} onChange={e => setAmount(Number(e.target.value) || 0)} /></div>
            <div className="col-span-2"><Label>Description</Label><Input value={description} onChange={e => setDescription(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={() => {
              if (!categoryId || amount <= 0) { toast.error("Category and amount required"); return; }
              updateExpense(existing.id, { categoryId, amount, description });
              toast.success("Expense updated");
              onClose();
            }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
}
