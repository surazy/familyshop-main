import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Printer, Search, Trash2 } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { PageHeader, SectionCard } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { etb } from "@/lib/format";
import { formatEC, formatECShort } from "@/lib/ethiopian-date";
import { toast } from "sonner";
import type { PaymentMethod, Sale, SaleItem } from "@/lib/app-types";

export const Route = createFileRoute("/sales")({
  component: SalesPage,
});


const METHODS: PaymentMethod[] = ["Cash", "Telebirr", "CBE Birr", "Bank Transfer", "POS", "Other"];

function SalesPage() {
  const { sales, users, addSale, deleteSale, currentUser, products } = useApp();
  const { role } = useCan();
  const canDelete = role === "admin" || role === "coordinator";
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [printSale, setPrintSale] = useState<Sale | null>(null);

  const filtered = sales.filter(s =>
    !q.trim() ||
    s.invoiceNo.toLowerCase().includes(q.toLowerCase()) ||
    (s.customerName ?? "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Sales" subtitle="All invoices, cash and electronic"
        actions={<Button onClick={() => setOpen(true)} className="gap-2"><Plus className="h-4 w-4" />New Sale</Button>} />

      <SectionCard>
        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by invoice or customer" className="pl-9" />
          </div>
          <div className="ml-auto text-sm text-muted-foreground">{filtered.length} invoices</div>
        </div>
        {/* Desktop table */}
        <div className="hidden md:block table-scroll">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-xs text-muted-foreground border-b">
              <tr>
                <th className="text-left font-medium py-2 px-2">Invoice</th>
                <th className="text-left font-medium py-2 px-2">EC Date</th>
                <th className="text-left font-medium py-2 px-2">Salesperson</th>
                <th className="text-left font-medium py-2 px-2">Customer</th>
                <th className="text-left font-medium py-2 px-2">Payment</th>
                <th className="text-right font-medium py-2 px-2">Items</th>
                <th className="text-right font-medium py-2 px-2">Total</th>
                <th className="text-right font-medium py-2 px-2 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map(s => (
                <tr key={s.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="py-2 px-2 font-medium whitespace-nowrap">{s.invoiceNo}</td>
                  <td className="py-2 px-2 tabular text-muted-foreground whitespace-nowrap">{formatECShort(s.date)}</td>
                  <td className="py-2 px-2">{users.find(u => u.id === s.salespersonId)?.name}</td>
                  <td className="py-2 px-2">{s.customerName ?? <span className="text-muted-foreground">Walk-in</span>}</td>
                  <td className="py-2 px-2">{s.payment}</td>
                  <td className="py-2 px-2 text-right tabular">{s.items.reduce((a, i) => a + i.qty, 0)}</td>
                  <td className="py-2 px-2 text-right tabular font-medium whitespace-nowrap">{etb(s.total)}</td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" onClick={() => setPrintSale(s)}><Printer className="h-3.5 w-3.5" /></Button>
                    {canDelete && (
                      <Button variant="ghost" size="sm" onClick={() => {
                        if (!window.confirm(`Delete ${s.invoiceNo}? Stock will be restored and ${etb(s.total)} treated as cash back.`)) return;
                        deleteSale(s.id);
                        toast.success(`Sale ${s.invoiceNo} deleted · ${etb(s.total)} cashed back`);
                      }}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-8 text-muted-foreground">No sales found</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-2.5">
          {filtered.slice(0, 100).map(s => {
            const itemCount = s.items.reduce((a, i) => a + i.qty, 0);
            const salespersonName = users.find(u => u.id === s.salespersonId)?.name ?? "—";
            return (
              <div key={s.id} className="rounded-lg border p-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{s.invoiceNo}</div>
                    <div className="text-xs text-muted-foreground tabular">{formatECShort(s.date)}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-semibold tabular">{etb(s.total)}</div>
                    <div className="text-xs text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "items"}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="truncate max-w-[55%]">
                    <span className="text-foreground/70">Customer:</span> {s.customerName ?? "Walk-in"}
                  </span>
                  <span className="truncate">
                    <span className="text-foreground/70">By:</span> {salespersonName}
                  </span>
                  <span>
                    <span className="text-foreground/70">Pay:</span> {s.payment}
                  </span>
                </div>
                <div className="flex justify-end gap-1 -mb-1 -mr-1">
                  <Button variant="ghost" size="sm" className="h-8 px-2 gap-1.5" onClick={() => setPrintSale(s)}>
                    <Printer className="h-3.5 w-3.5" /><span className="text-xs">Print</span>
                  </Button>
                  {canDelete && (
                    <Button variant="ghost" size="sm" className="h-8 px-2 gap-1.5 text-destructive hover:text-destructive" onClick={() => {
                      if (!window.confirm(`Delete ${s.invoiceNo}? Stock will be restored and ${etb(s.total)} treated as cash back.`)) return;
                      deleteSale(s.id);
                      toast.success(`Sale ${s.invoiceNo} deleted · ${etb(s.total)} cashed back`);
                    }}>
                      <Trash2 className="h-3.5 w-3.5" /><span className="text-xs">Delete</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">No sales found</div>
          )}
        </div>
      </SectionCard>

      <NewSaleDialog open={open} onClose={() => setOpen(false)} onCompleted={(s) => { setOpen(false); setPrintSale(s); toast.success(`Sale ${s.invoiceNo} recorded`); }} />
      <InvoiceDialog sale={printSale} onClose={() => setPrintSale(null)} />
    </div>
  );

  function NewSaleDialog({ open, onClose, onCompleted }: { open: boolean; onClose: () => void; onCompleted: (s: Sale) => void }) {
    const [items, setItems] = useState<SaleItem[]>([]);
    const [search, setSearch] = useState("");
    const [customer, setCustomer] = useState("");
    const salespeople = users.filter(u => u.role === "salesperson");
    const [salesperson, setSalesperson] = useState(currentUser.role === "salesperson" ? currentUser.id : (salespeople[0]?.id ?? ""));
    const [payment, setPayment] = useState<PaymentMethod>("Cash");
    const [discount, setDiscount] = useState(0);
    const [extra, setExtra] = useState(0);
    const [notes, setNotes] = useState("");
    const [customName, setCustomName] = useState("");
    const [customPrice, setCustomPrice] = useState("");
    const [customQty, setCustomQty] = useState("1");

    const matches = useMemo(() => {
      if (!search.trim()) return [];
      const t = search.toLowerCase();
      return products.filter(p =>
        p.name.toLowerCase().includes(t) || p.sku.toLowerCase().includes(t) || p.barcode.includes(t)
      ).slice(0, 6);
    }, [search]);

    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    const total = Math.max(0, subtotal - discount + extra);

    function addProduct(productId: string) {
      const p = products.find(x => x.id === productId);
      if (!p) return;
      setItems(prev => {
        const existing = prev.find(i => i.productId === productId);
        if (existing) return prev.map(i => i.productId === productId ? { ...i, qty: i.qty + 1 } : i);
        return [...prev, { productId, name: p.name, qty: 1, price: p.sellingPrice }];
      });
      setSearch("");
    }

    function addCustomItem(name: string, price = 0, qty = 1) {
      const label = name.trim().slice(0, 120);
      if (!label) return;
      setItems(prev => [...prev, { productId: "", name: label, qty: Math.max(1, qty), price: Math.max(0, price) }]);
      setSearch("");
    }

    function addTypedItem() {
      const label = customName.trim();
      if (!label) { toast.error("Enter the item name"); return; }
      const price = Math.max(0, Number(customPrice) || 0);
      if (price <= 0) { toast.error("Enter a selling price"); return; }
      addCustomItem(label, price, Math.max(1, Number(customQty) || 1));
      setCustomName(""); setCustomPrice(""); setCustomQty("1");
    }

    async function submit() {
      if (items.length === 0) { toast.error("Add at least one item"); return; }
      try {
        const s = await addSale({
          date: new Date().toISOString(),
          salespersonId: salesperson,
          customerName: customer || undefined,
          payment,
          items,
          subtotal, discount: discount - extra, tax: 0, total,
          notes: notes || undefined,
        });
        setItems([]); setCustomer(""); setDiscount(0); setExtra(0); setNotes("");
        onCompleted(s);
      } catch (err: any) {
        toast.error(err?.message ?? "Failed to create sale");
      }
    }


    return (
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-3xl p-0 gap-0 max-h-[92vh] sm:max-h-[85vh] w-[calc(100vw-1rem)] sm:w-full flex flex-col">
          <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-2 shrink-0"><DialogTitle>New Sale</DialogTitle></DialogHeader>
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-2 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Customer (optional)</Label>
              <Input value={customer} onChange={e => setCustomer(e.target.value)} placeholder="Walk-in" />
            </div>
            <div>
              <Label>Salesperson</Label>
              {currentUser.role === "salesperson" ? (
                <Input value={currentUser.name} disabled />
              ) : (
                <Select value={salesperson} onValueChange={setSalesperson}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{users.filter(u => u.role === "salesperson").map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
                </Select>
              )}
            </div>
            <div>
              <Label>Payment Method</Label>
              <Select value={payment} onValueChange={(v) => setPayment(v as PaymentMethod)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Discount (ETB)</Label>
              <Input type="number" value={discount} onChange={e => setDiscount(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div>
              <Label>Extra Pay (ETB)</Label>
              <Input type="number" value={extra} onChange={e => setExtra(Math.max(0, Number(e.target.value) || 0))} placeholder="Amount sold above price" />
            </div>
          </div>

          <div>
            <Label>Add Item (name, SKU, or barcode)</Label>
            <div className="relative">
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && search.trim() && matches.length === 0) { e.preventDefault(); addCustomItem(search); } }}
                placeholder="Search, scan barcode, or type any item name..."
              />
              {search.trim().length > 0 && (
                <div className="absolute z-10 mt-1 left-0 right-0 bg-popover border rounded-md shadow-lg max-h-64 overflow-y-auto">
                  {matches.map(p => {
                    const stock = p.shopQty + p.warehouseQty;
                    const out = stock <= 0;
                    const low = !out && stock <= p.minStock;
                    return (
                      <button
                        key={p.id}
                        onClick={() => addProduct(p.id)}
                        className="w-full text-left px-3 py-2 hover:bg-accent/40 text-sm flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{p.name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {p.sku}
                            <span className="mx-1.5">·</span>
                            <span className={out ? "text-destructive font-medium" : low ? "text-[color:var(--color-warning)] font-medium" : ""}>
                              {out ? "Out of stock — sell anyway" : `${stock} ${p.unit} in stock`}
                            </span>
                          </div>
                        </div>
                        <div className="tabular font-medium shrink-0">{etb(p.sellingPrice)}</div>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => addCustomItem(search)}
                    className="w-full text-left px-3 py-2 hover:bg-accent/40 text-sm border-t flex items-center gap-2"
                  >
                    <Plus className="h-3.5 w-3.5 text-[color:var(--color-accent)]" />
                    <span className="truncate">
                      Sell <span className="font-medium">“{search.trim()}”</span> as a new item (not in inventory)
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-md border border-dashed p-3 space-y-2">
            <Label className="text-xs text-muted-foreground">Or write the item manually (not in inventory)</Label>
            <div className="grid grid-cols-2 sm:grid-cols-[1fr_7rem_5rem_auto] gap-2">
              <Input
                className="col-span-2 sm:col-span-1"
                value={customName}
                maxLength={120}
                onChange={e => setCustomName(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTypedItem(); } }}
                placeholder="Item name"
              />
              <Input type="number" min={0} inputMode="decimal" value={customPrice} onChange={e => setCustomPrice(e.target.value)} placeholder="Price" className="text-right tabular" />
              <Input type="number" min={1} inputMode="numeric" value={customQty} onChange={e => setCustomQty(e.target.value)} placeholder="Qty" className="text-right tabular" />
              <Button type="button" onClick={addTypedItem} className="col-span-2 sm:col-span-1">
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </div>
          </div>

          <div className="border rounded-md max-h-72 overflow-y-auto">
            {/* Desktop table */}
            <table className="hidden sm:table w-full text-sm">
              <thead className="text-xs text-muted-foreground bg-muted/40">
                <tr>
                  <th className="text-left px-3 py-2">Item</th>
                  <th className="text-right px-3 py-2 w-20">Qty</th>
                  <th className="text-right px-3 py-2 w-28">Price</th>
                  <th className="text-right px-3 py-2 w-28">Total</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((i, idx) => (
                  <tr key={`${i.productId}-${idx}`} className="border-t">
                    <td className="px-3 py-1.5">
                      {i.productId ? i.name : (
                        <Input value={i.name} maxLength={120} onChange={e => {
                          const v = e.target.value;
                          setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, name: v } : x));
                        }} className="h-7" />
                      )}
                    </td>
                    <td className="px-3 py-1.5"><Input type="number" min={1} value={i.qty} onChange={e => {
                      const v = Math.max(1, Number(e.target.value) || 1);
                      setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, qty: v } : x));
                    }} className="h-7 text-right tabular" /></td>
                    <td className="px-3 py-1.5"><Input type="number" value={i.price} onChange={e => {
                      const v = Math.max(0, Number(e.target.value) || 0);
                      setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, price: v } : x));
                    }} className="h-7 text-right tabular" /></td>
                    <td className="px-3 py-1.5 text-right tabular">{etb(i.qty * i.price)}</td>
                    <td className="px-2"><Button size="sm" variant="ghost" onClick={() => setItems(prev => prev.filter((_, ix) => ix !== idx))}><Trash2 className="h-3.5 w-3.5" /></Button></td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={5} className="text-center py-6 text-muted-foreground">No items yet</td></tr>}
              </tbody>
            </table>

            {/* Mobile stacked cards */}
            <div className="sm:hidden divide-y">
              {items.map((i, idx) => (
                <div key={`${i.productId}-${idx}`} className="p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    {i.productId ? (
                      <div className="font-medium text-sm min-w-0 break-words">{i.name}</div>
                    ) : (
                      <Input value={i.name} maxLength={120} onChange={e => {
                        const v = e.target.value;
                        setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, name: v } : x));
                      }} className="h-8 text-sm min-w-0 flex-1" />
                    )}
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 shrink-0 -mt-1 -mr-1" onClick={() => setItems(prev => prev.filter((_, ix) => ix !== idx))}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[11px] text-muted-foreground">Qty</Label>
                      <Input type="number" min={1} value={i.qty} onChange={e => {
                        const v = Math.max(1, Number(e.target.value) || 1);
                        setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, qty: v } : x));
                      }} className="h-9 text-right tabular" />
                    </div>
                    <div>
                      <Label className="text-[11px] text-muted-foreground">Price</Label>
                      <Input type="number" value={i.price} onChange={e => {
                        const v = Math.max(0, Number(e.target.value) || 0);
                        setItems(prev => prev.map((x, ix) => ix === idx ? { ...x, price: v } : x));
                      }} className="h-9 text-right tabular" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t">
                    <span className="text-xs text-muted-foreground">Line total</span>
                    <span className="tabular font-semibold">{etb(i.qty * i.price)}</span>
                  </div>
                </div>
              ))}
              {items.length === 0 && <div className="text-center py-6 text-muted-foreground text-sm">No items yet</div>}
            </div>
          </div>


          <div>
            <Label>Notes</Label>
            <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional" />
          </div>

          <div className="flex items-center justify-between border-t pt-3 mt-2 flex-wrap gap-2">
            <div className="text-sm text-muted-foreground space-x-3">
              <span>Subtotal: <span className="tabular">{etb(subtotal)}</span></span>
              {discount > 0 && <span>Discount: <span className="tabular">−{etb(discount)}</span></span>}
              {extra > 0 && <span>Extra: <span className="tabular text-[color:var(--color-success)]">+{etb(extra)}</span></span>}
            </div>
            <div className="text-lg font-semibold tabular">{etb(total)}</div>
          </div>
          </div>


          <DialogFooter className="shrink-0 border-t bg-background px-4 sm:px-6 py-3 gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={submit}>Complete Sale</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
}

function InvoiceDialog({ sale, onClose }: { sale: Sale | null; onClose: () => void }) {
  const { users, businessName, businessAddress } = useApp();
  if (!sale) return null;
  const salesperson = users.find(u => u.id === sale.salespersonId)?.name ?? "—";
  return (
    <Dialog open={!!sale} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Invoice {sale.invoiceNo}</DialogTitle></DialogHeader>
        <div className="space-y-3 text-sm print-area">
          <div className="flex justify-between">
            <div>
              <div className="font-semibold">{businessName}</div>
              <div className="text-xs text-muted-foreground">{businessAddress}</div>
            </div>
            <div className="text-right text-xs">
              <div>{formatEC(sale.date, { withTime: true })}</div>
              <div className="text-muted-foreground">{sale.invoiceNo}</div>
            </div>
          </div>

          <div className="text-xs">
            <div>Salesperson: <span className="font-medium">{salesperson}</span></div>
            <div>Customer: <span className="font-medium">{sale.customerName ?? "Walk-in"}</span></div>
            <div>Payment: <span className="font-medium">{sale.payment}</span></div>
          </div>
          <table className="w-full text-xs border-t border-b">
            <thead><tr className="text-muted-foreground"><th className="text-left py-1">Item</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {sale.items.map(i => (
                <tr key={i.productId} className="border-t"><td className="py-1">{i.name}</td><td className="text-right tabular">{i.qty}</td><td className="text-right tabular">{etb(i.price)}</td><td className="text-right tabular">{etb(i.qty * i.price)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-0.5 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span className="tabular">{etb(sale.subtotal)}</span></div>
            {sale.discount > 0 && <div className="flex justify-between"><span>Discount</span><span className="tabular">−{etb(sale.discount)}</span></div>}
            <div className="flex justify-between font-semibold text-sm pt-1 border-t"><span>Total</span><span className="tabular">{etb(sale.total)}</span></div>
          </div>
          <div className="text-center text-xs text-muted-foreground pt-2">Thank you for your business!</div>
        </div>
        <DialogFooter className="no-print">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" />Print</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
