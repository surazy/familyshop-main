import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { bootstrapSignedInUser } from "@/lib/auth";
import { addManualSalesperson, removeManualSalesperson } from "@/lib/salespeople";
import type {
  AppNotification, Category, CreditAccount, CreditPayment, CreditStatus, Expense,
  ExpenseCategory, PaymentMethod, Product, Role, Sale, SaleItem, StockMovement, Supplier, User,
} from "@/lib/app-types";

interface AppContextValue {
  // collections
  users: User[]; categories: Category[]; suppliers: Supplier[]; products: Product[];
  stockMovements: StockMovement[];
  sales: Sale[]; credits: CreditAccount[];
  expenseCategories: ExpenseCategory[]; expenses: Expense[];
  notifications: AppNotification[];
  // session
  currentUserId: string;
  currentUser: User;
  isAuthenticated: boolean;
  // ui
  theme: "light" | "dark";
  setTheme: (t: "light" | "dark") => void;
  // business
  businessName: string; businessPhone: string; businessAddress: string;
  updateBusinessProfile: (patch: { businessName?: string; businessPhone?: string; businessAddress?: string }) => Promise<void>;
  // auth
  signOut: () => Promise<void>;
  // mutations
  addSale: (s: Omit<Sale, "id" | "invoiceNo">) => Promise<Sale>;
  deleteSale: (id: string) => Promise<void>;
  addCreditAccount: (c: Omit<CreditAccount, "id" | "status">) => Promise<CreditAccount>;
  addCreditEntry: (accountId: string, items: SaleItem[]) => Promise<void>;
  addCreditPayment: (accountId: string, payment: Omit<CreditPayment, "id">) => Promise<void>;
  addExpense: (e: Omit<Expense, "id">) => Promise<void>;
  updateExpense: (id: string, patch: Partial<Omit<Expense, "id">>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  upsertProduct: (p: Product) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  upsertCategory: (category: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  upsertSupplier: (supplier: Supplier) => Promise<void>;
  deleteSupplier: (id: string) => Promise<void>;
  upsertExpenseCategory: (category: ExpenseCategory) => Promise<void>;
  deleteExpenseCategory: (id: string) => Promise<void>;
  updateUserRole: (userId: string, role: Role) => Promise<void>;
  addSalesperson: (name: string, phone?: string) => Promise<void>;
  deleteSalesperson: (userId: string) => Promise<void>;
  transferStock: (productId: string, qty: number, dir: "to-shop" | "to-warehouse") => Promise<void>;
  adjustStock: (productId: string, location: "shop" | "warehouse", delta: number, note: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const PLACEHOLDER_USER: User = { id: "anon", name: "Loading…", role: "salesperson", phone: "", email: "" };

// ---------- row mappers ----------
type Row = Record<string, any>;
const mapProduct = (r: Row): Product => ({
  id: r.id, name: r.name, sku: r.sku ?? "", barcode: r.barcode ?? "",
  categoryId: r.category_id ?? "", supplierId: r.supplier_id ?? "",
  brand: r.brand ?? "", unit: r.unit ?? "pcs",
  buyingPrice: Number(r.buying_price ?? 0), sellingPrice: Number(r.selling_price ?? 0),
  shopQty: Number(r.shop_qty ?? 0), warehouseQty: Number(r.warehouse_qty ?? 0),
  minStock: Number(r.min_stock ?? 0), maxStock: Number(r.max_stock ?? 0),
});
const mapSale = (r: Row): Sale => ({
  id: r.id, invoiceNo: r.invoice_no, date: r.date,
  salespersonId: r.salesperson_id ?? "", customerName: r.customer_name ?? undefined,
  payment: r.payment as PaymentMethod,
  items: (r.sale_items ?? []).map((it: Row): SaleItem => ({
    productId: it.product_id ?? "", name: it.name, qty: it.qty, price: Number(it.price),
  })),
  subtotal: Number(r.subtotal ?? 0), discount: Number(r.discount ?? 0),
  tax: Number(r.tax ?? 0), total: Number(r.total ?? 0), notes: r.notes ?? undefined,
});
const mapCredit = (r: Row): CreditAccount => ({
  id: r.id, customerName: r.customer_name, phone: r.phone ?? "",
  address: r.address ?? undefined, salespersonId: r.salesperson_id ?? "",
  dueDate: r.due_date, status: r.status as CreditStatus,
  entries: (r.credit_entries ?? []).map((e: Row) => ({
    id: e.id, date: e.date, total: Number(e.total ?? 0),
    items: (e.credit_entry_items ?? []).map((it: Row): SaleItem => ({
      productId: it.product_id ?? "", name: it.name, qty: it.qty, price: Number(it.price),
    })),
  })),
  payments: (r.credit_payments ?? []).map((p: Row): CreditPayment => ({
    id: p.id, date: p.date, amount: Number(p.amount), method: p.method as PaymentMethod,
    collectedBy: p.collected_by ?? "",
  })),
});
const mapExpense = (r: Row): Expense => ({
  id: r.id, date: r.date, categoryId: r.category_id ?? "",
  amount: Number(r.amount), description: r.description ?? "",
  recordedBy: r.recorded_by ?? "",
});
const mapStockMovement = (r: Row): StockMovement => ({
  id: r.id,
  date: r.date,
  productId: r.product_id ?? "",
  type: r.type,
  qty: Number(r.qty ?? 0),
  from: r.from_location ?? undefined,
  to: r.to_location ?? undefined,
  note: r.note ?? undefined,
});

export function AppProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<{ userId: string; email: string; name: string; phone: string } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [theme, setThemeState] = useState<"light" | "dark">("light");

  // theme persistence
  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = (window.localStorage.getItem("shopms_theme") as "light" | "dark") || "light";
    setThemeState(t);
  }, []);
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("shopms_theme", theme);
  }, [theme]);

  // auth listener
  useEffect(() => {
    const toSession = (u: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | undefined) =>
      u ? {
        userId: u.id,
        email: u.email ?? "",
        name: String(u.user_metadata?.name ?? ""),
        phone: String(u.user_metadata?.phone ?? ""),
      } : null;
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(toSession(s?.user));
      setAuthReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(toSession(data.session?.user));
      setAuthReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // bootstrap profile + role on sign-in
  useEffect(() => {
    if (!session) return;
    bootstrapSignedInUser({ name: session.name, phone: session.phone, email: session.email })
      .then(() => qc.invalidateQueries())
      .catch((e) => console.error("bootstrap failed", e));
  }, [qc, session]);

  const enabled = !!session;

  // ---------- queries ----------
  const profilesQ = useQuery({
    queryKey: ["profiles"], enabled,
    queryFn: async () => {
      const [{ data: profs }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("*"),
        supabase.from("user_roles").select("*"),
      ]);
      const byId = new Map<string, Role>();
      (roles ?? []).forEach((r: Row) => {
        const cur = byId.get(r.user_id);
        const prio: Record<Role, number> = { admin: 3, coordinator: 2, salesperson: 1 };
        if (!cur || prio[r.role as Role] > prio[cur]) byId.set(r.user_id, r.role as Role);
      });
      return (profs ?? []).map((p: Row): User => ({
        id: p.id, name: p.name || p.email || "User", email: p.email ?? "",
        phone: p.phone ?? "", role: byId.get(p.id) ?? "salesperson",
      }));
    },
  });

  const categoriesQ = useQuery({
    queryKey: ["categories"], enabled,
    queryFn: async () => (await supabase.from("categories").select("*").order("name")).data?.map((r: Row): Category => ({ id: r.id, name: r.name })) ?? [],
  });
  const suppliersQ = useQuery({
    queryKey: ["suppliers"], enabled,
    queryFn: async () => (await supabase.from("suppliers").select("*").order("name")).data?.map((r: Row): Supplier => ({ id: r.id, name: r.name, phone: r.phone ?? "" })) ?? [],
  });
  const productsQ = useQuery({
    queryKey: ["products"], enabled,
    queryFn: async () => (await supabase.from("products").select("*").order("name")).data?.map(mapProduct) ?? [],
  });
  // Report range covers up to 365 days; fetch 400d of activity for headroom.
  const rangeCutoffIso = () => new Date(Date.now() - 400 * 86400000).toISOString();
  const stockMovementsQ = useQuery({
    queryKey: ["stock_movements"], enabled,
    queryFn: async () => (await supabase.from("stock_movements").select("*").gte("date", rangeCutoffIso()).order("date", { ascending: false }).limit(10000)).data?.map(mapStockMovement) ?? [],
  });
  const salesQ = useQuery({
    queryKey: ["sales"], enabled,
    queryFn: async () => (await supabase.from("sales").select("*, sale_items(*)").gte("date", rangeCutoffIso()).order("date", { ascending: false }).limit(10000)).data?.map(mapSale) ?? [],
  });
  const creditsQ = useQuery({
    queryKey: ["credits"], enabled,
    queryFn: async () => (await supabase.from("credit_accounts").select("*, credit_entries(*, credit_entry_items(*)), credit_payments(*)").order("created_at", { ascending: false })).data?.map(mapCredit) ?? [],
  });
  const expCatsQ = useQuery({
    queryKey: ["expense_categories"], enabled,
    queryFn: async () => (await supabase.from("expense_categories").select("*").order("name")).data?.map((r: Row): ExpenseCategory => ({ id: r.id, name: r.name, isFixed: !!r.is_fixed, defaultAmount: Number(r.default_amount ?? 0) })) ?? [],
  });
  const expensesQ = useQuery({
    queryKey: ["expenses"], enabled,
    queryFn: async () => (await supabase.from("expenses").select("*").gte("date", rangeCutoffIso()).order("date", { ascending: false }).limit(10000)).data?.map(mapExpense) ?? [],
  });
  const notifQ = useQuery({
    queryKey: ["notifications"], enabled,
    queryFn: async () => (await supabase.from("notifications").select("*").order("date", { ascending: false }).limit(100)).data?.map((r: Row): AppNotification => ({
      id: r.id, date: r.date, type: r.type, title: r.title, message: r.message ?? "", read: !!r.read,
    })) ?? [],
  });
  const bizQ = useQuery({
    queryKey: ["business_profile"], enabled,
    queryFn: async () => (await supabase.from("business_profile").select("*").eq("id", 1).maybeSingle()).data,
  });

  // ---------- realtime invalidations ----------
  useEffect(() => {
    if (!enabled) return;
    const ch = supabase.channel("app-data")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => qc.invalidateQueries({ queryKey: ["products"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "sales" }, () => { qc.invalidateQueries({ queryKey: ["sales"] }); qc.invalidateQueries({ queryKey: ["products"] }); })
      .on("postgres_changes", { event: "*", schema: "public", table: "sale_items" }, () => qc.invalidateQueries({ queryKey: ["products"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "stock_movements" }, () => qc.invalidateQueries({ queryKey: ["stock_movements"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "credit_accounts" }, () => qc.invalidateQueries({ queryKey: ["credits"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "credit_entries" }, () => qc.invalidateQueries({ queryKey: ["credits"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "credit_payments" }, () => qc.invalidateQueries({ queryKey: ["credits"] }))
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses" }, () => qc.invalidateQueries({ queryKey: ["expenses"] }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [enabled, qc]);

  const users = profilesQ.data ?? [];
  const currentUser: User = useMemo(() => {
    if (!session) return PLACEHOLDER_USER;
    return users.find(u => u.id === session.userId) ?? { id: session.userId, name: session.email || "You", email: session.email, phone: "", role: "salesperson" };
  }, [users, session]);

  // ---------- mutations ----------
  const addSale = useCallback(async (s: Omit<Sale, "id" | "invoiceNo">): Promise<Sale> => {
    const { data: sale, error } = await supabase.from("sales").insert({
      date: s.date, salesperson_id: s.salespersonId || session?.userId, customer_name: s.customerName ?? null,
      payment: s.payment, subtotal: s.subtotal, discount: s.discount, tax: s.tax, total: s.total, notes: s.notes ?? null,
    }).select("*").single();
    if (error || !sale) throw error ?? new Error("Failed to create sale");
    if (s.items.length) {
      const { error: ie } = await supabase.from("sale_items").insert(
        s.items.map(it => ({ sale_id: sale.id, product_id: it.productId || null, name: it.name, qty: it.qty, price: it.price })),
      );
      if (ie) {
        // Rollback: parent row is useless without items — remove it so no half-written sale remains.
        await supabase.from("sales").delete().eq("id", sale.id);
        throw ie;
      }
    }
    qc.invalidateQueries({ queryKey: ["sales"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    return { ...s, id: sale.id, invoiceNo: sale.invoice_no };
  }, [qc, session?.userId]);

  const deleteSale = useCallback(async (id: string) => {
    const { error } = await supabase.from("sales").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["sales"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  }, [qc]);

  const addCreditAccount = useCallback(async (acc: Omit<CreditAccount, "id" | "status">): Promise<CreditAccount> => {
    const { data: account, error } = await supabase.from("credit_accounts").insert({
      customer_name: acc.customerName, phone: acc.phone, address: acc.address ?? null,
      salesperson_id: acc.salespersonId || session?.userId, due_date: acc.dueDate,
    }).select("*").single();
    if (error || !account) throw error ?? new Error("Failed to create credit account");
    try {
      for (const entry of acc.entries) {
        const { data: ent, error: ee } = await supabase.from("credit_entries").insert({
          account_id: account.id, date: entry.date, total: entry.total,
        }).select("*").single();
        if (ee || !ent) throw ee ?? new Error("entry insert failed");
        if (entry.items.length) {
          const { error: ie } = await supabase.from("credit_entry_items").insert(
            entry.items.map(it => ({ entry_id: ent.id, product_id: it.productId || null, name: it.name, qty: it.qty, price: it.price })),
          );
          if (ie) throw ie;
        }
      }
    } catch (err) {
      // Rollback: cascade delete will drop entries/items with the account.
      await supabase.from("credit_accounts").delete().eq("id", account.id);
      throw err;
    }
    qc.invalidateQueries({ queryKey: ["credits"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    return { ...acc, id: account.id, status: account.status };
  }, [qc, session?.userId]);

  const addCreditEntry = useCallback(async (accountId: string, items: SaleItem[]) => {
    const total = items.reduce((s, i) => s + i.qty * i.price, 0);
    const { data: ent, error } = await supabase.from("credit_entries").insert({
      account_id: accountId, date: new Date().toISOString(), total,
    }).select("*").single();
    if (error || !ent) throw error ?? new Error("entry insert failed");
    if (items.length) {
      const { error: ie } = await supabase.from("credit_entry_items").insert(
        items.map(it => ({ entry_id: ent.id, product_id: it.productId || null, name: it.name, qty: it.qty, price: it.price })),
      );
      if (ie) {
        await supabase.from("credit_entries").delete().eq("id", ent.id);
        throw ie;
      }
    }
    qc.invalidateQueries({ queryKey: ["credits"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  }, [qc]);

  const addCreditPayment = useCallback(async (accountId: string, payment: Omit<CreditPayment, "id">) => {
    const { error } = await supabase.from("credit_payments").insert({
      account_id: accountId, date: payment.date, amount: payment.amount,
      method: payment.method, collected_by: payment.collectedBy || session?.userId,
    });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["credits"] });
  }, [qc, session?.userId]);

  const addExpense = useCallback(async (e: Omit<Expense, "id">) => {
    const { error } = await supabase.from("expenses").insert({
      date: e.date, category_id: e.categoryId || null, amount: e.amount,
      description: e.description, recorded_by: e.recordedBy || session?.userId,
    });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["expenses"] });
  }, [qc, session?.userId]);

  const updateExpense = useCallback(async (id: string, patch: Partial<Omit<Expense, "id">>) => {
    const p: Row = {};
    if (patch.date !== undefined) p.date = patch.date;
    if (patch.categoryId !== undefined) p.category_id = patch.categoryId || null;
    if (patch.amount !== undefined) p.amount = patch.amount;
    if (patch.description !== undefined) p.description = patch.description;
    if (patch.recordedBy !== undefined) p.recorded_by = patch.recordedBy || null;
    const { error } = await supabase.from("expenses").update(p as never).eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["expenses"] });
  }, [qc]);

  const deleteExpense = useCallback(async (id: string) => {
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["expenses"] });
  }, [qc]);

  const upsertProduct = useCallback(async (p: Product) => {
    const existing = (productsQ.data ?? []).some(x => x.id === p.id);
    // Base row: everything EXCEPT quantities. Stock is authoritative in the
    // database (sale/credit triggers + adjustStock/transferStock write it).
    // Overwriting shop_qty/warehouse_qty from an edit form silently undoes
    // trigger updates, so we only include them on INSERT.
    const baseRow = {
      name: p.name, sku: p.sku, barcode: p.barcode,
      category_id: p.categoryId || null, supplier_id: p.supplierId || null,
      brand: p.brand, unit: p.unit, buying_price: p.buyingPrice, selling_price: p.sellingPrice,
      min_stock: p.minStock, max_stock: p.maxStock,
    };
    if (existing) {
      const { error } = await supabase.from("products").update(baseRow as never).eq("id", p.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from("products").insert({
        ...baseRow, shop_qty: p.shopQty, warehouse_qty: p.warehouseQty,
      });
      if (error) throw error;
    }
    qc.invalidateQueries({ queryKey: ["products"] });
  }, [qc, productsQ.data]);

  const deleteProduct = useCallback(async (id: string) => {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["stock_movements"] });
  }, [qc]);

  const upsertCategory = useCallback(async (category: Category) => {
    const existing = (categoriesQ.data ?? []).some(x => x.id === category.id);
    const name = category.name.trim();
    const { error } = existing
      ? await supabase.from("categories").update({ name }).eq("id", category.id)
      : await supabase.from("categories").insert({ id: category.id, name });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["categories"] });
  }, [categoriesQ.data, qc]);

  const deleteCategory = useCallback(async (id: string) => {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["categories"] });
  }, [qc]);

  const upsertSupplier = useCallback(async (supplier: Supplier) => {
    const existing = (suppliersQ.data ?? []).some(x => x.id === supplier.id);
    const row = { name: supplier.name.trim(), phone: supplier.phone.trim() };
    const { error } = existing
      ? await supabase.from("suppliers").update(row).eq("id", supplier.id)
      : await supabase.from("suppliers").insert(row);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["suppliers"] });
  }, [qc, suppliersQ.data]);

  const deleteSupplier = useCallback(async (id: string) => {
    const { error } = await supabase.from("suppliers").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["suppliers"] });
  }, [qc]);

  const upsertExpenseCategory = useCallback(async (category: ExpenseCategory) => {
    const existing = (expCatsQ.data ?? []).some(x => x.id === category.id);
    const row = { name: category.name.trim(), is_fixed: !!category.isFixed, default_amount: Number(category.defaultAmount) || 0 };
    const { error } = existing
      ? await supabase.from("expense_categories").update(row as never).eq("id", category.id)
      : await supabase.from("expense_categories").insert(row as never);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["expense_categories"] });
  }, [expCatsQ.data, qc]);

  const deleteExpenseCategory = useCallback(async (id: string) => {
    const { error } = await supabase.from("expense_categories").delete().eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["expense_categories"] });
  }, [qc]);

  const updateUserRole = useCallback(async (userId: string, role: Role) => {
    const { error: deleteError } = await supabase.from("user_roles").delete().eq("user_id", userId);
    if (deleteError) throw deleteError;
    const { error } = await supabase.from("user_roles").insert({ user_id: userId, role });
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["profiles"] });
  }, [qc]);

  const addSalesperson = useCallback(async (name: string, phone?: string) => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error("Name is required");
    await addManualSalesperson({ name: trimmed, phone: phone?.trim() ?? "" });
    qc.invalidateQueries({ queryKey: ["profiles"] });
  }, [qc]);

  const deleteSalesperson = useCallback(async (userId: string) => {
    await removeManualSalesperson({ userId });
    qc.invalidateQueries({ queryKey: ["profiles"] });
  }, [qc]);

  const transferStock = useCallback(async (productId: string, qty: number, dir: "to-shop" | "to-warehouse") => {
    const p = (productsQ.data ?? []).find(x => x.id === productId);
    if (!p) return;
    let shopQty = p.shopQty, warehouseQty = p.warehouseQty;
    if (dir === "to-shop") { const move = Math.min(qty, warehouseQty); warehouseQty -= move; shopQty += move; }
    else { const move = Math.min(qty, shopQty); shopQty -= move; warehouseQty += move; }
    const { error } = await supabase.from("products").update({ shop_qty: shopQty, warehouse_qty: warehouseQty }).eq("id", productId);
    if (error) throw error;
    await supabase.from("stock_movements").insert({
      product_id: productId,
      type: "transfer",
      qty,
      from_location: dir === "to-shop" ? "warehouse" : "shop",
      to_location: dir === "to-shop" ? "shop" : "warehouse",
      note: dir === "to-shop" ? "Transferred to shop" : "Transferred to warehouse",
      created_by: session?.userId ?? null,
    });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["stock_movements"] });
  }, [qc, productsQ.data, session?.userId]);

  const adjustStock = useCallback(async (productId: string, location: "shop" | "warehouse", delta: number, note: string) => {
    const p = (productsQ.data ?? []).find(x => x.id === productId);
    if (!p) return;
    const patch: Row = location === "shop"
      ? { shop_qty: Math.max(0, p.shopQty + delta) }
      : { warehouse_qty: Math.max(0, p.warehouseQty + delta) };
    const { error } = await supabase.from("products").update(patch as never).eq("id", productId);
    if (error) throw error;
    if (delta !== 0) {
      const { error: movementError } = await supabase.from("stock_movements").insert({
        product_id: productId,
        type: delta > 0 ? "adjustment" : "damaged",
        qty: Math.abs(delta),
        from_location: delta < 0 ? location : null,
        to_location: delta > 0 ? location : null,
        note: note || "Manual stock adjustment",
        created_by: session?.userId ?? null,
      });
      if (movementError) throw movementError;
    }
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["stock_movements"] });
  }, [qc, productsQ.data, session?.userId]);

  const markNotificationRead = useCallback(async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }, [qc]);
  const markAllNotificationsRead = useCallback(async () => {
    await supabase.from("notifications").update({ read: true }).eq("read", false);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }, [qc]);

  const updateBusinessProfile = useCallback(async (patch: { businessName?: string; businessPhone?: string; businessAddress?: string }) => {
    const row: Row = {};
    if (patch.businessName !== undefined) row.name = patch.businessName;
    if (patch.businessPhone !== undefined) row.phone = patch.businessPhone;
    if (patch.businessAddress !== undefined) row.address = patch.businessAddress;
    const { error } = await supabase.from("business_profile").update(row as never).eq("id", 1);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["business_profile"] });
  }, [qc]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    qc.clear();
  }, [qc]);

  const value: AppContextValue = {
    users,
    categories: categoriesQ.data ?? [],
    suppliers: suppliersQ.data ?? [],
    products: productsQ.data ?? [],
    stockMovements: stockMovementsQ.data ?? [],
    sales: salesQ.data ?? [],
    credits: creditsQ.data ?? [],
    expenseCategories: expCatsQ.data ?? [],
    expenses: expensesQ.data ?? [],
    notifications: notifQ.data ?? [],
    currentUserId: session?.userId ?? "anon",
    currentUser,
    isAuthenticated: authReady && !!session,
    theme, setTheme: setThemeState,
    businessName: bizQ.data?.name ?? "የቤተሰብ ሱቅ",
    businessPhone: bizQ.data?.phone ?? "",
    businessAddress: bizQ.data?.address ?? "",
    updateBusinessProfile,
    signOut,
    addSale, deleteSale,
    addCreditAccount, addCreditEntry, addCreditPayment,
    addExpense, updateExpense, deleteExpense,
    upsertProduct, deleteProduct, upsertCategory, deleteCategory,
    upsertSupplier, deleteSupplier,
    upsertExpenseCategory, deleteExpenseCategory,
    updateUserRole, addSalesperson, deleteSalesperson,
    transferStock, adjustStock,
    markNotificationRead, markAllNotificationsRead,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export function useRole(): Role {
  return useApp().currentUser.role;
}

export function useCan() {
  const role = useRole();
  const isAdmin = role === "admin";
  const isCoordinator = role === "coordinator";
  const isSalesperson = role === "salesperson";
  return {
    seeFinancials: isAdmin || isCoordinator,
    seeReports: isAdmin,
    seeBuyingPrice: isAdmin,
    seeInventoryValue: isAdmin,
    manageInventory: isAdmin || isCoordinator,
    manageExpenses: isAdmin || isCoordinator,
    recordSales: isAdmin || isCoordinator || isSalesperson,
    recordCredit: isAdmin || isCoordinator || isSalesperson,
    isAdmin,
    isCoordinator,
    isSalesperson,
    role,
  };
}
