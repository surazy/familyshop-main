import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Wallet, PackagePlus } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { PageHeader, SectionCard, StatusBadge } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { etb } from "@/lib/format";
import { formatEC, formatECShort, fromEC, toEC } from "@/lib/ethiopian-date";
import { toast } from "sonner";
import type { CreditAccount, PaymentMethod, SaleItem } from "@/lib/app-types";

export const Route = createFileRoute("/credit")({
  component: CreditPage,
});


const METHODS: PaymentMethod[] = ["Cash", "Telebirr", "CBE Birr", "Bank Transfer", "POS", "Other"];

function CreditPage() {
  const { credits, users, addCreditAccount, products } = useApp();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [openNew, setOpenNew] = useState(false);
  const [selected, setSelected] = useState<CreditAccount | null>(null);

  const filtered = credits.filter(c =>
    (statusFilter === "all" || c.status === statusFilter) &&
    (!q.trim() || c.customerName.toLowerCase().includes(q.toLowerCase()) || c.phone.includes(q))
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Credit Accounts" subtitle="Customer credit, payments, and overdue tracking"
        actions={<Button onClick={() => setOpenNew(true)} className="gap-2"><Plus className="h-4 w-4" />New Credit</Button>} />

      <SectionCard>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search customer or phone" className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Partial Paid">Partial Paid</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
              <SelectItem value="Overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto text-sm text-muted-foreground">{filtered.length} accounts</div>
        </div>
        {/* Desktop table */}
        <div className="hidden md:block table-scroll">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="text-xs text-muted-foreground border-b">
              <tr>
                <th className="text-left font-medium py-2 px-2">Customer</th>
                <th className="text-left font-medium py-2 px-2">Phone</th>
                <th className="text-left font-medium py-2 px-2">Salesperson</th>
                <th className="text-left font-medium py-2 px-2">Due (EC)</th>
                <th className="text-right font-medium py-2 px-2">Total</th>
                <th className="text-right font-medium py-2 px-2">Paid</th>
                <th className="text-right font-medium py-2 px-2">Balance</th>
                <th className="text-left font-medium py-2 px-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const total = c.entries.reduce((s, e) => s + e.total, 0);
                const paid = c.payments.reduce((s, p) => s + p.amount, 0);
                return (
                  <tr key={c.id} onClick={() => setSelected(c)} className="border-b last:border-0 hover:bg-muted/30 cursor-pointer">
                    <td className="py-2 px-2 font-medium">{c.customerName}</td>
                    <td className="py-2 px-2 text-muted-foreground tabular whitespace-nowrap">{c.phone}</td>
                    <td className="py-2 px-2">{users.find(u => u.id === c.salespersonId)?.name}</td>
                    <td className="py-2 px-2 tabular whitespace-nowrap">{formatECShort(c.dueDate)}</td>
                    <td className="py-2 px-2 text-right tabular whitespace-nowrap">{etb(total)}</td>
                    <td className="py-2 px-2 text-right tabular whitespace-nowrap text-[color:var(--color-success)]">{etb(paid)}</td>
                    <td className="py-2 px-2 text-right tabular font-medium whitespace-nowrap">{etb(total - paid)}</td>
                    <td className="py-2 px-2"><StatusBadge status={c.status} /></td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">No credit accounts</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-2.5">
          {filtered.map(c => {
            const total = c.entries.reduce((s, e) => s + e.total, 0);
            const paid = c.payments.reduce((s, p) => s + p.amount, 0);
            const balance = total - paid;
            const salespersonName = users.find(u => u.id === c.salespersonId)?.name ?? "—";
            return (
              <button
                key={c.id}
                onClick={() => setSelected(c)}
                className="w-full text-left rounded-lg border p-3 space-y-2 hover:bg-muted/30 active:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{c.customerName}</div>
                    {c.phone && <div className="text-xs text-muted-foreground tabular truncate">{c.phone}</div>}
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-muted-foreground">Total</div>
                    <div className="tabular font-medium">{etb(total)}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Paid</div>
                    <div className="tabular font-medium text-[color:var(--color-success)]">{etb(paid)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-muted-foreground">Balance</div>
                    <div className="tabular font-semibold">{etb(balance)}</div>
                  </div>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground pt-1 border-t">
                  <span className="truncate"><span className="text-foreground/70">By:</span> {salespersonName}</span>
                  <span className="tabular"><span className="text-foreground/70">Due:</span> {formatECShort(c.dueDate)}</span>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">No credit accounts</div>
          )}
        </div>
      </SectionCard>

      <NewCreditDialog open={openNew} onClose={() => setOpenNew(false)} />
      <CreditDetailDialog account={selected} onClose={() => setSelected(null)} />
    </div>
  );

  function NewCreditDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { currentUser } = useApp();
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [address, setAddress] = useState("");
    const salespeople = users.filter(u => u.role === "salesperson");
    const [salesperson, setSalesperson] = useState(currentUser.role === "salesperson" ? currentUser.id : (salespeople[0]?.id ?? ""));
    const ecToday = toEC(new Date());
    const [ecYear, setEcYear] = useState(ecToday.year);
    const [ecMonth, setEcMonth] = useState(ecToday.month);
    const [ecDay, setEcDay] = useState(ecToday.day + 14);
    const [items, setItems] = useState<SaleItem[]>([]);
    const [search, setSearch] = useState("");

    const matches = search.trim() ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).slice(0, 6) : [];
    const total = items.reduce((s, i) => s + i.qty * i.price, 0);

    function submit() {
      if (!name || items.length === 0) { toast.error("Customer name and at least one item required"); return; }
      const due = fromEC({ year: ecYear, month: ecMonth, day: Math.min(ecDay, 30) }).toISOString();
      addCreditAccount({
        customerName: name, phone, address: address || undefined,
        salespersonId: salesperson,
        entries: [{ id: `ce-${Date.now()}`, date: new Date().toISOString(), items, total }],
        payments: [], dueDate: due,
      });
      toast.success("Credit account created");
      setName(""); setPhone(""); setAddress(""); setItems([]);
      onClose();
    }

    return (
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>New Credit Account</DialogTitle></DialogHeader>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label>Customer Name *</Label><Input value={name} onChange={e => setName(e.target.value)} /></div>
            <div><Label>Phone</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Address</Label><Input value={address} onChange={e => setAddress(e.target.value)} /></div>
            <div>
              <Label>Salesperson</Label>
              {currentUser.role === "salesperson" ? (
                <Input value={currentUser.name} disabled />
              ) : (
                <Select value={salesperson} onValueChange={setSalesperson}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{salespeople.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </div>
            <div>
              <Label>Due Date (EC: D/M/Y)</Label>
              <div className="grid grid-cols-3 gap-1">
                <Input type="number" value={ecDay} onChange={e => setEcDay(Number(e.target.value) || 1)} />
                <Input type="number" value={ecMonth} onChange={e => setEcMonth(Number(e.target.value) || 1)} />
                <Input type="number" value={ecYear} onChange={e => setEcYear(Number(e.target.value) || ecToday.year)} />
              </div>
            </div>
          </div>

          <div>
            <Label>Add Products</Label>
            <div className="relative">
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search products..." />
              {matches.length > 0 && (
                <div className="absolute z-10 mt-1 left-0 right-0 bg-popover border rounded-md shadow-lg max-h-56 overflow-y-auto">
                  {matches.map(p => {
                    const stock = p.shopQty + p.warehouseQty;
                    const out = stock <= 0;
                    const low = !out && stock <= p.minStock;
                    return (
                      <button key={p.id} onClick={() => {
                        setItems(prev => prev.some(i => i.productId === p.id)
                          ? prev.map(i => i.productId === p.id ? { ...i, qty: i.qty + 1 } : i)
                          : [...prev, { productId: p.id, name: p.name, qty: 1, price: p.sellingPrice }]);
                        setSearch("");
                      }} disabled={out} className="w-full text-left px-3 py-2 hover:bg-accent/40 text-sm flex items-center justify-between gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{p.name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            <span className={out ? "text-destructive font-medium" : low ? "text-[color:var(--color-warning)] font-medium" : ""}>
                              {out ? "Out of stock" : `${stock} ${p.unit} in stock`}
                            </span>
                          </div>
                        </div>
                        <div className="tabular font-medium shrink-0">{etb(p.sellingPrice)}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="border rounded-md max-h-56 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground bg-muted/40">
                <tr><th className="text-left px-3 py-2">Item</th><th className="text-right px-3 py-2 w-20">Qty</th><th className="text-right px-3 py-2 w-28">Price</th><th className="text-right px-3 py-2 w-28">Total</th></tr>
              </thead>
              <tbody>
                {items.map((i, idx) => (
                  <tr key={i.productId} className="border-t">
                    <td className="px-3 py-1.5">{i.name}</td>
                    <td><Input type="number" min={1} value={i.qty} onChange={e => setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))} className="h-7 text-right tabular" /></td>
                    <td><Input type="number" value={i.price} onChange={e => setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, price: Math.max(0, Number(e.target.value) || 0) } : x))} className="h-7 text-right tabular" /></td>
                    <td className="px-3 py-1.5 text-right tabular">{etb(i.qty * i.price)}</td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={4} className="text-center py-6 text-muted-foreground">No items</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between border-t pt-3"><div className="text-sm text-muted-foreground">Total credit</div><div className="text-lg font-semibold tabular">{etb(total)}</div></div>

          <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit}>Create</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
}

function CreditDetailDialog({ account, onClose }: { account: CreditAccount | null; onClose: () => void }) {
  const { credits, users, products, addCreditEntry, addCreditPayment, currentUser } = useApp();
  // re-read latest version of the account from context
  const live = useMemo(() => account ? credits.find(c => c.id === account.id) ?? null : null, [account, credits]);
  const [tab, setTab] = useState<"payment" | "add">("payment");
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [productSearch, setProductSearch] = useState("");
  const [newItems, setNewItems] = useState<SaleItem[]>([]);

  if (!live) return null;
  const total = live.entries.reduce((s, e) => s + e.total, 0);
  const paid = live.payments.reduce((s, p) => s + p.amount, 0);
  const balance = total - paid;
  const matches = productSearch.trim() ? products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase())).slice(0, 5) : [];

  return (
    <Dialog open={!!live} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{live.customerName}</span>
            <StatusBadge status={live.status} />
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-md bg-muted p-3"><div className="text-xs text-muted-foreground">Total Credit</div><div className="tabular font-semibold">{etb(total)}</div></div>
          <div className="rounded-md bg-muted p-3"><div className="text-xs text-muted-foreground">Paid</div><div className="tabular font-semibold text-[color:var(--color-success)]">{etb(paid)}</div></div>
          <div className="rounded-md bg-muted p-3"><div className="text-xs text-muted-foreground">Balance</div><div className="tabular font-semibold text-destructive">{etb(balance)}</div></div>
        </div>

        <div className="text-xs text-muted-foreground">
          Phone: {live.phone} · Due: {formatEC(live.dueDate, { lang: "en" })} · Salesperson: {users.find(u => u.id === live.salespersonId)?.name}
        </div>

        <div className="flex gap-1 border-b">
          <button onClick={() => setTab("payment")} className={`px-3 py-2 text-sm border-b-2 ${tab === "payment" ? "border-primary font-medium" : "border-transparent text-muted-foreground"}`}>Payment & History</button>
          <button onClick={() => setTab("add")} className={`px-3 py-2 text-sm border-b-2 ${tab === "add" ? "border-primary font-medium" : "border-transparent text-muted-foreground"}`}>Add Products</button>
        </div>

        {tab === "payment" ? (
          <>
            <div className="grid grid-cols-[1fr_auto_auto] gap-2 items-end">
              <div><Label>Amount</Label><Input type="number" value={amount} onChange={e => setAmount(Number(e.target.value) || 0)} /></div>
              <div><Label>Method</Label><Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger><SelectContent>{METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
              <Button className="gap-2" onClick={() => {
                if (amount <= 0) { toast.error("Enter an amount"); return; }
                if (amount > balance) { toast.error("Cannot exceed balance"); return; }
                addCreditPayment(live.id, { date: new Date().toISOString(), amount, method, collectedBy: currentUser.id });
                toast.success("Payment recorded"); setAmount(0);
              }}><Wallet className="h-4 w-4" />Record</Button>
            </div>

            <div className="border rounded-md max-h-56 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground bg-muted/40"><tr><th className="text-left px-3 py-2">Date</th><th className="text-left px-3 py-2">Type</th><th className="text-left px-3 py-2">By</th><th className="text-right px-3 py-2">Amount</th></tr></thead>
                <tbody>
                  {[
                    ...live.entries.map(e => ({ kind: "credit", date: e.date, ref: "—", amount: -e.total })),
                    ...live.payments.map(p => ({ kind: "payment", date: p.date, ref: users.find(u => u.id === p.collectedBy)?.name ?? "", amount: p.amount })),
                  ].sort((a, b) => +new Date(b.date) - +new Date(a.date)).map((row, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-3 py-1.5 tabular">{formatECShort(row.date)}</td>
                      <td className="px-3 py-1.5 capitalize">{row.kind}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{row.ref}</td>
                      <td className={`px-3 py-1.5 text-right tabular ${row.amount < 0 ? "text-destructive" : "text-[color:var(--color-success)]"}`}>{etb(Math.abs(row.amount))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="relative">
              <Input value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Search products to add..." />
              {matches.length > 0 && (
                <div className="absolute z-10 mt-1 left-0 right-0 bg-popover border rounded-md shadow-lg">
                  {matches.map(p => (
                    <button key={p.id} onClick={() => {
                      setNewItems(prev => prev.some(i => i.productId === p.id) ? prev.map(i => i.productId === p.id ? { ...i, qty: i.qty + 1 } : i) : [...prev, { productId: p.id, name: p.name, qty: 1, price: p.sellingPrice }]);
                      setProductSearch("");
                    }} className="w-full text-left px-3 py-2 hover:bg-accent/40 text-sm flex justify-between">
                      <span>{p.name}</span><span className="tabular">{etb(p.sellingPrice)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="border rounded-md max-h-56 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground bg-muted/40"><tr><th className="text-left px-3 py-2">Item</th><th className="text-right px-3 py-2 w-20">Qty</th><th className="text-right px-3 py-2 w-28">Price</th><th className="text-right px-3 py-2 w-28">Total</th></tr></thead>
                <tbody>
                  {newItems.map((i, idx) => (
                    <tr key={i.productId} className="border-t">
                      <td className="px-3 py-1.5">{i.name}</td>
                      <td><Input type="number" min={1} value={i.qty} onChange={e => setNewItems(prev => prev.map((x, ix) => ix === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))} className="h-7 text-right tabular" /></td>
                      <td><Input type="number" value={i.price} onChange={e => setNewItems(prev => prev.map((x, ix) => ix === idx ? { ...x, price: Math.max(0, Number(e.target.value) || 0) } : x))} className="h-7 text-right tabular" /></td>
                      <td className="px-3 py-1.5 text-right tabular">{etb(i.qty * i.price)}</td>
                    </tr>
                  ))}
                  {newItems.length === 0 && <tr><td colSpan={4} className="text-center py-6 text-muted-foreground">No items added</td></tr>}
                </tbody>
              </table>
            </div>
            <Button className="gap-2 self-end" onClick={() => {
              if (newItems.length === 0) { toast.error("Add at least one item"); return; }
              addCreditEntry(live.id, newItems);
              toast.success("Added to credit account");
              setNewItems([]);
            }}><PackagePlus className="h-4 w-4" />Add to Credit</Button>
          </>
        )}

        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
