import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Save, RotateCcw, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { PageHeader, SectionCard } from "@/components/shared/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { etb } from "@/lib/format";
import { toast } from "sonner";
import type { Role } from "@/lib/app-types";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const {
    expenseCategories, suppliers, users, currentUser,
    businessName, businessPhone, businessAddress, updateBusinessProfile,
    upsertExpenseCategory, deleteExpenseCategory,
    upsertSupplier, deleteSupplier, updateUserRole,
    addSalesperson, deleteSalesperson,
  } = useApp();
  const [form, setForm] = useState({ businessName, businessPhone, businessAddress });
  const [newExpenseCategory, setNewExpenseCategory] = useState({ name: "", amount: 0, isFixed: false });
  const [newSupplier, setNewSupplier] = useState({ name: "", phone: "" });
  const [newSalesperson, setNewSalesperson] = useState({ name: "", phone: "" });
  const changed = form.businessName !== businessName || form.businessPhone !== businessPhone || form.businessAddress !== businessAddress;
  const isAdmin = currentUser.role === "admin";

  async function save() {
    try {
      await updateBusinessProfile(form);
      toast.success("Business profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update business profile");
    }
  }


  async function addExpenseCategory() {
    if (!newExpenseCategory.name.trim()) return;
    try {
      await upsertExpenseCategory({
        id: crypto.randomUUID(),
        name: newExpenseCategory.name,
        isFixed: newExpenseCategory.isFixed,
        defaultAmount: newExpenseCategory.amount || 0,
      });
      setNewExpenseCategory({ name: "", amount: 0, isFixed: false });
      toast.success("Expense category added");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not add expense category"); }
  }

  async function toggleFixed(cat: { id: string; name: string; isFixed: boolean; defaultAmount: number }, isFixed: boolean) {
    try {
      await upsertExpenseCategory({ ...cat, isFixed });
      toast.success(isFixed ? "Marked as monthly fixed" : "Marked as variable");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update category"); }
  }

  async function addSupplier() {
    if (!newSupplier.name.trim()) return;
    try {
      await upsertSupplier({ id: crypto.randomUUID(), name: newSupplier.name, phone: newSupplier.phone });
      setNewSupplier({ name: "", phone: "" });
      toast.success("Supplier added");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not add supplier"); }
  }

  async function changeRole(userId: string, role: Role) {
    try {
      await updateUserRole(userId, role);
      toast.success("Role updated");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Only admins can update roles"); }
  }

  async function addSalespersonEntry() {
    if (!newSalesperson.name.trim()) return;
    try {
      await addSalesperson(newSalesperson.name, newSalesperson.phone);
      setNewSalesperson({ name: "", phone: "" });
      toast.success("Salesperson added");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not add salesperson"); }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Reference data, roles and business profile" />

      <SectionCard title="Business Profile" action={
        <div className="flex gap-2">
          {changed && (
            <Button variant="ghost" size="sm" onClick={() => setForm({ businessName, businessPhone, businessAddress })} className="gap-1">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          )}
          <Button size="sm" onClick={save} disabled={!changed} className="gap-1">
            <Save className="h-3.5 w-3.5" /> Save
          </Button>
        </div>
      }>
        <div className="flex items-start gap-3 mb-4">
          <div className="h-10 w-10 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">This name appears on the login page, invoices, and page titles.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Label>Business Name</Label>
            <Input value={form.businessName} onChange={e => setForm(f => ({ ...f, businessName: e.target.value }))} />
          </div>
          <div>
            <Label>Phone</Label>
            <Input value={form.businessPhone} onChange={e => setForm(f => ({ ...f, businessPhone: e.target.value }))} />
          </div>
          <div className="sm:col-span-3">
            <Label>Address</Label>
            <Input value={form.businessAddress} onChange={e => setForm(f => ({ ...f, businessAddress: e.target.value }))} />
          </div>
        </div>
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <SectionCard title="Expense Categories">
          <div className="mb-3 grid grid-cols-[1fr_120px_auto] gap-2">
            <Input value={newExpenseCategory.name} onChange={e => setNewExpenseCategory(s => ({ ...s, name: e.target.value }))} placeholder="Category name (e.g. Rent)" onKeyDown={e => e.key === "Enter" && addExpenseCategory()} />
            <Input type="number" min={0} value={newExpenseCategory.amount || ""} onChange={e => setNewExpenseCategory(s => ({ ...s, amount: Number(e.target.value) || 0 }))} placeholder="Amount" />
            <Button size="icon" onClick={addExpenseCategory} aria-label="Add expense category"><Plus className="h-4 w-4" /></Button>
          </div>
          <label className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Switch checked={newExpenseCategory.isFixed} onCheckedChange={(v) => setNewExpenseCategory(s => ({ ...s, isFixed: v }))} />
            Monthly fixed (rent, salary, etc.)
          </label>
          <ul className="space-y-1 text-sm">{expenseCategories.map(c => (
            <li key={c.id} className="border-b py-1.5 last:border-0 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate">{c.name}</span>
                  {c.isFixed && <span className="text-[10px] uppercase tracking-wider bg-primary/10 text-primary px-1.5 py-0.5 rounded">Fixed</span>}
                </div>
                {c.defaultAmount > 0 && <div className="text-xs text-muted-foreground tabular">{etb(c.defaultAmount)}{c.isFixed && " / month"}</div>}
              </div>
              <label className="flex items-center gap-1 text-xs text-muted-foreground">
                <Switch checked={c.isFixed} onCheckedChange={(v) => toggleFixed(c, v)} />
                Fixed
              </label>
              <Button variant="ghost" size="icon" onClick={() => deleteExpenseCategory(c.id).then(() => toast.success("Expense category deleted")).catch(error => toast.error(error instanceof Error ? error.message : "Could not delete expense category"))} aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}</ul>
        </SectionCard>
        <SectionCard title="Suppliers">
          <div className="mb-3 grid grid-cols-[1fr_1fr_auto] gap-2">
            <Input value={newSupplier.name} onChange={e => setNewSupplier(s => ({ ...s, name: e.target.value }))} placeholder="Supplier name" />
            <Input value={newSupplier.phone} onChange={e => setNewSupplier(s => ({ ...s, phone: e.target.value }))} placeholder="Phone" />
            <Button size="icon" onClick={addSupplier} aria-label="Add supplier"><Plus className="h-4 w-4" /></Button>
          </div>
          <ul className="space-y-1 text-sm">{suppliers.map(s => (
            <li key={s.id} className="border-b py-1.5 last:border-0 flex items-center justify-between gap-2"><span>{s.name}</span><span className="text-muted-foreground tabular">{s.phone}</span><Button variant="ghost" size="icon" onClick={() => deleteSupplier(s.id).then(() => toast.success("Supplier deleted")).catch(error => toast.error(error instanceof Error ? error.message : "Could not delete supplier"))} aria-label={`Delete ${s.name}`}><Trash2 className="h-4 w-4" /></Button></li>
          ))}</ul>
        </SectionCard>
        <SectionCard title="Salespeople">
          {isAdmin && (
            <div className="mb-3 grid grid-cols-[1fr_1fr_auto] gap-2">
              <Input value={newSalesperson.name} onChange={e => setNewSalesperson(s => ({ ...s, name: e.target.value }))} placeholder="Full name" onKeyDown={e => e.key === "Enter" && addSalespersonEntry()} />
              <Input value={newSalesperson.phone} onChange={e => setNewSalesperson(s => ({ ...s, phone: e.target.value }))} placeholder="Phone (optional)" />
              <Button size="icon" onClick={addSalespersonEntry} aria-label="Add salesperson"><Plus className="h-4 w-4" /></Button>
            </div>
          )}
          <ul className="space-y-1 text-sm">{users.filter(u => u.role === "salesperson").map(u => (
            <li key={u.id} className="border-b py-1.5 last:border-0 flex items-center justify-between gap-2">
              <div className="min-w-0"><div className="truncate">{u.name}</div>{u.phone && <div className="text-xs text-muted-foreground tabular">{u.phone}</div>}</div>
              {isAdmin && u.id !== currentUser.id && (
                <Button variant="ghost" size="icon" onClick={() => { if (!window.confirm(`Remove ${u.name}?`)) return; deleteSalesperson(u.id).then(() => toast.success("Salesperson removed")).catch(error => toast.error(error instanceof Error ? error.message : "Could not remove")); }} aria-label={`Remove ${u.name}`}><Trash2 className="h-4 w-4" /></Button>
              )}
            </li>
          ))}
          {users.filter(u => u.role === "salesperson").length === 0 && <li className="text-sm text-muted-foreground py-2">No salespeople yet</li>}
          </ul>
        </SectionCard>
        <SectionCard title="Users & Roles">
          <ul className="space-y-1 text-sm">{users.map(u => (
            <li key={u.id} className="border-b py-1.5 last:border-0 flex items-center justify-between gap-2">
              <span>{u.name}</span>
              <Select value={u.role} onValueChange={(value) => changeRole(u.id, value as Role)} disabled={currentUser.role !== "admin" || u.id === currentUser.id}>
                <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="salesperson">Salesperson</SelectItem>
                  <SelectItem value="coordinator">Coordinator</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </li>
          ))}</ul>
        </SectionCard>
      </div>
    </div>
  );
}
