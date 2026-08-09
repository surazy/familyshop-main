import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, SlidersHorizontal, Trash2, Pencil } from "lucide-react";
import { useApp, useCan } from "@/contexts/AppContext";
import { PageHeader, SectionCard } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { etb, num } from "@/lib/format";
import { toast } from "sonner";
import type { Product } from "@/lib/app-types";

export const Route = createFileRoute("/inventory")({
  component: InventoryPage,
});


function InventoryPage() {
  const { products, categories, suppliers, stockMovements, adjustStock, upsertProduct, deleteProduct, upsertCategory, currentUser } = useApp();
  const { seeBuyingPrice, manageInventory } = useCan();
  const isAdmin = currentUser.role === "admin";
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const list = useMemo(() => products.filter(p => {
    const totalQty = p.shopQty + p.warehouseQty;
    if (cat !== "all" && p.categoryId !== cat) return false;
    if (stockFilter === "low" && !(totalQty > 0 && totalQty <= p.minStock)) return false;
    if (stockFilter === "out" && totalQty !== 0) return false;
    if (q.trim() && !`${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }), [products, q, cat, stockFilter]);

  const totalValue = products.reduce((s, p) => s + (p.shopQty + p.warehouseQty) * p.buyingPrice, 0);
  const totalUnits = products.reduce((s, p) => s + p.shopQty + p.warehouseQty, 0);

  async function removeProduct(product: Product) {
    if (!confirm(`Delete ${product.name}?`)) return;
    try {
      await deleteProduct(product.id);
      toast.success("Product deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete product");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle="Single stock pool"
        actions={manageInventory ? (
          <Button onClick={() => setAddOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" /> Add Product
          </Button>
        ) : undefined}
      />



      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Total SKUs</div><div className="mt-2 text-lg font-semibold tabular">{products.length}</div></div>
        <div className="kpi-card"><div className="text-xs text-muted-foreground uppercase tracking-wider">Total Units</div><div className="mt-2 text-lg font-semibold tabular">{num(totalUnits)}</div></div>
        {seeBuyingPrice && (
          <div className="kpi-card col-span-2 sm:col-span-1"><div className="text-xs text-muted-foreground uppercase tracking-wider">Stock Value</div><div className="mt-2 text-lg font-semibold tabular">{etb(totalValue)}</div></div>
        )}
      </div>

      <SectionCard>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search product, SKU, barcode" className="pl-9" />
          </div>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={stockFilter} onValueChange={setStockFilter}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Stock</SelectItem>
              <SelectItem value="low">Low Stock</SelectItem>
              <SelectItem value="out">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto text-sm text-muted-foreground">{list.length} products</div>
        </div>
        <div className="table-scroll">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-b">
              <tr>
                <th className="text-left font-medium py-2 px-2">Product</th>
                <th className="text-left font-medium py-2 px-2">SKU</th>
                <th className="text-left font-medium py-2 px-2">Category</th>
                <th className="text-right font-medium py-2 px-2">Stock</th>
                <th className="text-right font-medium py-2 px-2">Min</th>
                {seeBuyingPrice && <th className="text-right font-medium py-2 px-2">Buying</th>}
                <th className="text-right font-medium py-2 px-2">Selling</th>
                {seeBuyingPrice && <th className="text-right font-medium py-2 px-2">Margin</th>}
                {manageInventory && <th className="text-right font-medium py-2 px-2"></th>}
              </tr>
            </thead>
            <tbody>
              {list.map(p => {
                const totalQty = p.shopQty + p.warehouseQty;
                const margin = ((p.sellingPrice - p.buyingPrice) / p.sellingPrice) * 100;
                const lowStock = totalQty > 0 && totalQty <= p.minStock;
                const out = totalQty === 0;
                return (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-2 px-2 font-medium">
                      <div>{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.brand && p.brand !== "—" ? `${p.brand} · ${p.unit}` : p.unit}</div>
                    </td>
                    <td className="py-2 px-2 text-muted-foreground tabular">{p.sku}</td>
                    <td className="py-2 px-2 text-muted-foreground">{categories.find(c => c.id === p.categoryId)?.name}</td>
                    <td className={`py-2 px-2 text-right tabular ${out ? "text-destructive font-medium" : lowStock ? "text-[color:var(--color-warning)] font-medium" : ""}`}>{totalQty}</td>
                    <td className="py-2 px-2 text-right tabular text-muted-foreground">{p.minStock}</td>
                    {seeBuyingPrice && <td className="py-2 px-2 text-right tabular">{etb(p.buyingPrice)}</td>}
                    <td className="py-2 px-2 text-right tabular">{etb(p.sellingPrice)}</td>
                    {seeBuyingPrice && <td className="py-2 px-2 text-right tabular text-[color:var(--color-success)]">{margin.toFixed(1)}%</td>}
                    {manageInventory && (
                      <td className="py-2 px-2 text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setEditProduct(p)} title="Edit product"><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => setAdjustProduct(p)} title="Adjust stock"><SlidersHorizontal className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => removeProduct(p)} title="Delete product"><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
              {list.length === 0 && <tr><td colSpan={10} className="text-center py-8 text-muted-foreground">No products</td></tr>}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard title="Recent Stock Movements">
        <div className="hidden sm:block table-scroll">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="text-xs text-muted-foreground border-b">
              <tr>
                <th className="text-left font-medium py-3 px-3">Date</th>
                <th className="text-left font-medium py-3 px-3">Product</th>
                <th className="text-left font-medium py-3 px-3">Type</th>
                <th className="text-right font-medium py-3 px-3">Qty</th>
                <th className="text-left font-medium py-3 px-3">Route</th>
                <th className="text-left font-medium py-3 px-3">Note</th>
              </tr>
            </thead>
            <tbody>
              {stockMovements.slice(0, 20).map(m => {
                const product = products.find(p => p.id === m.productId);
                return (
                  <tr key={m.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="py-3 px-3 text-muted-foreground tabular whitespace-nowrap">{new Date(m.date).toLocaleString()}</td>
                    <td className="py-3 px-3 font-medium">{product?.name ?? "Deleted product"}</td>
                    <td className="py-3 px-3 capitalize"><span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-muted">{m.type}</span></td>
                    <td className="py-3 px-3 text-right tabular font-medium">{m.qty}</td>
                    <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">{m.from ?? "—"} → {m.to ?? "—"}</td>
                    <td className="py-3 px-3 text-muted-foreground">{m.note ?? "—"}</td>
                  </tr>
                );
              })}
              {stockMovements.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-muted-foreground">No stock movements yet</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="sm:hidden space-y-3">
          {stockMovements.slice(0, 20).map(m => {
            const product = products.find(p => p.id === m.productId);
            return (
              <div key={m.id} className="rounded-lg border p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="font-medium leading-tight">{product?.name ?? "Deleted product"}</div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular">{m.qty > 0 ? `+${m.qty}` : m.qty}</div>
                    <div className="text-xs text-muted-foreground capitalize">{m.type}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="tabular">{new Date(m.date).toLocaleString()}</span>
                  <span>{m.from ?? "—"} → {m.to ?? "—"}</span>
                </div>
                {m.note && <div className="text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1.5">{m.note}</div>}
              </div>
            );
          })}
          {stockMovements.length === 0 && <div className="text-center py-8 text-muted-foreground">No stock movements yet</div>}
        </div>
      </SectionCard>


      {adjustProduct && <AdjustDialog product={adjustProduct} onClose={() => setAdjustProduct(null)} onAdjust={(delta, note) => { adjustStock(adjustProduct.id, "shop", delta, note); toast.success("Stock adjusted"); setAdjustProduct(null); }} />}
      {addOpen && (
        <ProductDialog
          categories={categories}
          suppliers={suppliers}
          onClose={() => setAddOpen(false)}
          onSave={async (p, newCategoryName) => {
            let categoryId = p.categoryId;
            if (newCategoryName) {
              const existing = categories.find(c => c.name.toLowerCase() === newCategoryName.toLowerCase());
              if (existing) {
                categoryId = existing.id;
              } else {
                categoryId = crypto.randomUUID();
                await upsertCategory({ id: categoryId, name: newCategoryName });
              }
            }
            await upsertProduct({ ...p, categoryId });
            toast.success(`${p.name} added`);
            setAddOpen(false);
          }}
        />
      )}
      {editProduct && (
        <ProductDialog
          product={editProduct}
          categories={categories}
          suppliers={suppliers}
          canEditStock={isAdmin}
          onClose={() => setEditProduct(null)}
          onSave={async (p, newCategoryName) => {
            let categoryId = p.categoryId;
            if (newCategoryName) {
              const existing = categories.find(c => c.name.toLowerCase() === newCategoryName.toLowerCase());
              if (existing) {
                categoryId = existing.id;
              } else {
                categoryId = crypto.randomUUID();
                await upsertCategory({ id: categoryId, name: newCategoryName });
              }
            }
            await upsertProduct({ ...p, categoryId });
            if (isAdmin) {
              const shopDelta = p.shopQty - editProduct.shopQty;
              const warehouseDelta = p.warehouseQty - editProduct.warehouseQty;
              if (shopDelta !== 0) await adjustStock(p.id, "shop", shopDelta, "Admin edit");
              if (warehouseDelta !== 0) await adjustStock(p.id, "warehouse", warehouseDelta, "Admin edit");
            }
            toast.success(`${p.name} updated`);
            setEditProduct(null);
          }}
        />
      )}
    </div>
  );
}

function ProductDialog({
  product, categories, suppliers, canEditStock, onClose, onSave,
}: {
  product?: Product;
  categories: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; name: string }>;
  canEditStock?: boolean;
  onClose: () => void;
  onSave: (p: Product, newCategoryName?: string) => void;
}) {
  const editing = !!product;
  const initialCategoryName = product ? (categories.find(c => c.id === product.categoryId)?.name ?? "") : "";
  const [form, setForm] = useState({
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    barcode: product?.barcode ?? "",
    brand: product?.brand && product.brand !== "—" ? product.brand : "",
    unit: product?.unit ?? "pcs",
    categoryName: initialCategoryName,
    supplierId: product?.supplierId ?? (suppliers[0]?.id ?? ""),
    buyingPrice: product?.buyingPrice ?? 0,
    sellingPrice: product?.sellingPrice ?? 0,
    shopQty: product?.shopQty ?? 0,
    warehouseQty: product?.warehouseQty ?? 0,
    minStock: product?.minStock ?? 0,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  function submit() {
    if (!form.name.trim()) return toast.error("Product name is required");
    const categoryName = form.categoryName.trim();
    if (!categoryName) return toast.error("Category is required");
    if (form.sellingPrice <= 0) return toast.error("Selling price must be greater than 0");
    const existing = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
    const built: Product = {
      id: product?.id ?? crypto.randomUUID(),
      name: form.name.trim(),
      sku: form.sku.trim() || product?.sku || `AUTO-${Date.now().toString().slice(-6)}`,
      barcode: form.barcode.trim(),
      brand: form.brand.trim() || "—",
      unit: form.unit.trim() || "pcs",
      categoryId: existing?.id ?? "",
      supplierId: form.supplierId,
      buyingPrice: Number(form.buyingPrice) || 0,
      sellingPrice: Number(form.sellingPrice) || 0,
      shopQty: Number(form.shopQty) || 0,
      warehouseQty: Number(form.warehouseQty) || 0,
      minStock: Number(form.minStock) || 0,
      maxStock: product?.maxStock ?? 0,
    };
    onSave(built, existing ? undefined : categoryName);
  }

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editing ? "Edit Product" : "Add Product"}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Label>Product name *</Label>
            <Input value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. Sunflower Oil 5L" />
          </div>
          <div><Label>Brand <span className="text-muted-foreground font-normal">(optional)</span></Label><Input value={form.brand} onChange={e => set("brand", e.target.value)} placeholder="Optional" /></div>
          <div>
            <Label>Unit</Label>
            <Select value={form.unit} onValueChange={(v) => set("unit", v)}>
              <SelectTrigger><SelectValue placeholder="Select unit" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="pcs">Pieces (pcs)</SelectItem>
                <SelectItem value="pack">Pack</SelectItem>
                <SelectItem value="box">Box</SelectItem>
                <SelectItem value="dozen">Dozen</SelectItem>
                <SelectItem value="kg">Kilogram (kg)</SelectItem>
                <SelectItem value="g">Gram (g)</SelectItem>
                <SelectItem value="lb">Pound (lb)</SelectItem>
                <SelectItem value="L">Liter (L)</SelectItem>
                <SelectItem value="ml">Milliliter (ml)</SelectItem>
                <SelectItem value="m">Meter (m)</SelectItem>
                <SelectItem value="cm">Centimeter (cm)</SelectItem>
                <SelectItem value="mm">Millimeter (mm)</SelectItem>
                <SelectItem value="ft">Foot (ft)</SelectItem>
                <SelectItem value="in">Inch (in)</SelectItem>
                <SelectItem value="roll">Roll</SelectItem>
                <SelectItem value="bottle">Bottle</SelectItem>
                <SelectItem value="bag">Bag</SelectItem>
                <SelectItem value="sachet">Sachet</SelectItem>
                <SelectItem value="carton">Carton</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Category *</Label>
            <Input
              value={form.categoryName}
              onChange={e => set("categoryName", e.target.value)}
              placeholder="Type any category (new ones are created automatically)"
              list="category-suggestions"
            />
            <datalist id="category-suggestions">
              {categories.map(c => <option key={c.id} value={c.name} />)}
            </datalist>
          </div>
          <div>
            <Label>Supplier</Label>
            <Select value={form.supplierId} onValueChange={(v) => set("supplierId", v)}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Buying price (ETB)</Label><Input type="number" min={0} value={form.buyingPrice} onChange={e => set("buyingPrice", Number(e.target.value))} /></div>
          <div><Label>Selling price (ETB) *</Label><Input type="number" min={0} value={form.sellingPrice} onChange={e => set("sellingPrice", Number(e.target.value))} /></div>
          {(!editing || canEditStock) && <div><Label>Shop stock</Label><Input type="number" min={0} value={form.shopQty} onChange={e => set("shopQty", Number(e.target.value))} /></div>}
          {(!editing || canEditStock) && <div><Label>Warehouse stock</Label><Input type="number" min={0} value={form.warehouseQty} onChange={e => set("warehouseQty", Number(e.target.value))} /></div>}
          {editing && canEditStock && (
            <div className="sm:col-span-2 text-xs text-muted-foreground rounded-md border border-dashed p-2">
              Changing stock here logs an <b>Admin edit</b> adjustment in stock movements.
            </div>
          )}
          {editing && !canEditStock && (
            <div className="sm:col-span-2 text-xs text-muted-foreground rounded-md border border-dashed p-2">
              Stock quantities can't be edited here — use <b>Adjust</b> or <b>Transfer</b> so every change is tracked in stock movements.
            </div>
          )}
          <div><Label>Min stock</Label><Input type="number" min={0} value={form.minStock} onChange={e => set("minStock", Number(e.target.value))} /></div>
          {editing && (
            <>
              <div><Label>SKU</Label><Input value={form.sku} onChange={e => set("sku", e.target.value)} /></div>
              <div className="sm:col-span-2"><Label>Barcode</Label><Input value={form.barcode} onChange={e => set("barcode", e.target.value)} placeholder="Optional" /></div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{editing ? "Save changes" : "Add Product"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function AdjustDialog({ product, onClose, onAdjust }: { product: Product; onClose: () => void; onAdjust: (delta: number, note: string) => void }) {
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("Recount");
  const [customNote, setCustomNote] = useState("");
  const reasons = ["Recount", "Damaged", "Lost", "Return", "Unpack (open pack to sell by piece)", "Repack", "Other"];
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Stock Adjustment — {product.name}</DialogTitle></DialogHeader>
        <div className="text-sm text-muted-foreground">Current stock: {product.shopQty + product.warehouseQty}</div>
        <div><Label>Change (+/−)</Label><Input type="number" value={delta} onChange={e => setDelta(Number(e.target.value) || 0)} /></div>
        <div>
          <Label>Reason</Label>
          <Select value={reason} onValueChange={setReason}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {reasons.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {reason === "Other" && (
          <div><Label>Note</Label><Input value={customNote} onChange={e => setCustomNote(e.target.value)} placeholder="Describe the reason" /></div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onAdjust(delta, reason === "Other" ? (customNote || "Other") : reason)}>Apply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
