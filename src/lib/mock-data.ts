// Mock dataset for the frontend-only build. Seeded values, deterministic.

export type Role = "admin" | "coordinator" | "salesperson";

export interface User { id: string; name: string; role: Role; phone: string; email: string; }

export interface Category { id: string; name: string; }
export interface Supplier { id: string; name: string; phone: string; }

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  brand: string;
  unit: string;
  supplierId: string;
  buyingPrice: number;
  sellingPrice: number;
  shopQty: number;
  warehouseQty: number;
  minStock: number;
  maxStock: number;
}

export type PaymentMethod = "Cash" | "Telebirr" | "CBE Birr" | "Bank Transfer" | "POS" | "Other";

export interface SaleItem { productId: string; name: string; qty: number; price: number; }
export interface Sale {
  id: string;
  invoiceNo: string;
  date: string; // ISO
  salespersonId: string;
  customerName?: string;
  payment: PaymentMethod;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes?: string;
}

export interface CreditPayment {
  id: string; date: string; amount: number; method: PaymentMethod; collectedBy: string;
}
export interface CreditEntry {
  id: string; date: string; items: SaleItem[]; total: number;
}
export type CreditStatus = "Active" | "Partial Paid" | "Paid" | "Overdue";
export interface CreditAccount {
  id: string;
  customerName: string;
  phone: string;
  address?: string;
  salespersonId: string;
  entries: CreditEntry[];
  payments: CreditPayment[];
  dueDate: string; // ISO
  status: CreditStatus;
}

export interface ExpenseCategory { id: string; name: string; }
export interface Expense {
  id: string; date: string; categoryId: string; amount: number; description: string; recordedBy: string;
}

export interface StockMovement {
  id: string; date: string; productId: string; type: "sale" | "credit" | "purchase" | "transfer" | "adjustment" | "return" | "damaged";
  qty: number; from?: "shop" | "warehouse"; to?: "shop" | "warehouse"; note?: string;
}

export interface AppNotification {
  id: string; date: string; type: "low_stock" | "out_of_stock" | "overdue" | "large_sale" | "transfer" | "expense" | "info";
  title: string; message: string; read: boolean;
}

// ---- seed helpers ----
const today = new Date();
const daysAgo = (d: number) => new Date(today.getTime() - d * 86400000).toISOString();
const daysAhead = (d: number) => new Date(today.getTime() + d * 86400000).toISOString();

export const SEED_USERS: User[] = [
  { id: "u1", name: "Abebe Kebede", role: "admin", phone: "+251911000001", email: "abebe@shop.et" },
  { id: "u2", name: "Selam Tesfaye", role: "coordinator", phone: "+251911000002", email: "selam@shop.et" },
  { id: "u3", name: "Dawit Mulu", role: "salesperson", phone: "+251911000003", email: "dawit@shop.et" },
  { id: "u4", name: "Hana Girma", role: "salesperson", phone: "+251911000004", email: "hana@shop.et" },
  { id: "u5", name: "Yonas Bekele", role: "salesperson", phone: "+251911000005", email: "yonas@shop.et" },
];

export const SEED_CATEGORIES: Category[] = [
  { id: "c1", name: "Beverages" },
  { id: "c2", name: "Grains" },
  { id: "c3", name: "Cooking Oil" },
  { id: "c4", name: "Dairy" },
  { id: "c5", name: "Cleaning" },
  { id: "c6", name: "Snacks" },
];

export const SEED_SUPPLIERS: Supplier[] = [
  { id: "s1", name: "Addis Distributors", phone: "+251911100001" },
  { id: "s2", name: "Habesha Wholesale", phone: "+251911100002" },
  { id: "s3", name: "Bole Imports", phone: "+251911100003" },
];

const PRODUCT_SEED: Array<Omit<Product, "id">> = [
  { name: "Teff Flour 25kg", sku: "TEF-25", barcode: "6001001", categoryId: "c2", brand: "Selam", unit: "bag", supplierId: "s1", buyingPrice: 3200, sellingPrice: 3650, shopQty: 12, warehouseQty: 40, minStock: 10, maxStock: 80 },
  { name: "Sunflower Oil 5L", sku: "OIL-5", barcode: "6001002", categoryId: "c3", brand: "Avena", unit: "bottle", supplierId: "s2", buyingPrice: 720, sellingPrice: 850, shopQty: 30, warehouseQty: 120, minStock: 20, maxStock: 200 },
  { name: "Coca-Cola 1L", sku: "CC-1L", barcode: "6001003", categoryId: "c1", brand: "Coca-Cola", unit: "bottle", supplierId: "s1", buyingPrice: 38, sellingPrice: 50, shopQty: 80, warehouseQty: 240, minStock: 50, maxStock: 400 },
  { name: "Ambo Water 1L", sku: "AMB-1", barcode: "6001004", categoryId: "c1", brand: "Ambo", unit: "bottle", supplierId: "s1", buyingPrice: 22, sellingPrice: 32, shopQty: 5, warehouseQty: 60, minStock: 30, maxStock: 300 },
  { name: "Milk 1L", sku: "MLK-1", barcode: "6001005", categoryId: "c4", brand: "Family", unit: "carton", supplierId: "s3", buyingPrice: 70, sellingPrice: 95, shopQty: 24, warehouseQty: 0, minStock: 20, maxStock: 100 },
  { name: "Sugar 50kg", sku: "SGR-50", barcode: "6001006", categoryId: "c2", brand: "Wonji", unit: "sack", supplierId: "s2", buyingPrice: 5800, sellingPrice: 6500, shopQty: 4, warehouseQty: 12, minStock: 5, maxStock: 30 },
  { name: "Laundry Soap", sku: "SOA-1", barcode: "6001007", categoryId: "c5", brand: "Largo", unit: "piece", supplierId: "s2", buyingPrice: 35, sellingPrice: 50, shopQty: 120, warehouseQty: 300, minStock: 50, maxStock: 600 },
  { name: "Rice 25kg", sku: "RIC-25", barcode: "6001008", categoryId: "c2", brand: "Asian", unit: "bag", supplierId: "s3", buyingPrice: 2400, sellingPrice: 2800, shopQty: 0, warehouseQty: 18, minStock: 8, maxStock: 60 },
  { name: "Macaroni 500g", sku: "MAC-500", barcode: "6001009", categoryId: "c2", brand: "Melge", unit: "pack", supplierId: "s1", buyingPrice: 45, sellingPrice: 65, shopQty: 60, warehouseQty: 200, minStock: 40, maxStock: 400 },
  { name: "Biscuits Mix", sku: "BSC-1", barcode: "6001010", categoryId: "c6", brand: "Nas", unit: "pack", supplierId: "s2", buyingPrice: 25, sellingPrice: 40, shopQty: 95, warehouseQty: 180, minStock: 50, maxStock: 500 },
  { name: "Detergent 2kg", sku: "DET-2", barcode: "6001011", categoryId: "c5", brand: "Ariel", unit: "pack", supplierId: "s3", buyingPrice: 280, sellingPrice: 360, shopQty: 18, warehouseQty: 50, minStock: 15, maxStock: 120 },
  { name: "Yoghurt 500ml", sku: "YOG-5", barcode: "6001012", categoryId: "c4", brand: "Family", unit: "cup", supplierId: "s3", buyingPrice: 45, sellingPrice: 65, shopQty: 40, warehouseQty: 80, minStock: 30, maxStock: 200 },
];

export const SEED_PRODUCTS: Product[] = PRODUCT_SEED.map((p, i) => ({ ...p, id: `p${i + 1}` }));

// Sales — generate ~60 across last 30 days
function seedSales(): Sale[] {
  const sales: Sale[] = [];
  const methods: PaymentMethod[] = ["Cash", "Telebirr", "CBE Birr", "Bank Transfer", "POS"];
  let inv = 1000;
  for (let d = 29; d >= 0; d--) {
    const count = 1 + Math.floor(Math.abs(Math.sin(d * 1.3)) * 4);
    for (let k = 0; k < count; k++) {
      const itemCount = 1 + Math.floor(Math.abs(Math.cos(d + k)) * 3);
      const items: SaleItem[] = [];
      for (let j = 0; j < itemCount; j++) {
        const p = SEED_PRODUCTS[(d * 3 + k * 5 + j) % SEED_PRODUCTS.length];
        const qty = 1 + Math.floor(Math.abs(Math.sin(d + k + j)) * 4);
        items.push({ productId: p.id, name: p.name, qty, price: p.sellingPrice });
      }
      const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
      const discount = k % 4 === 0 ? Math.round(subtotal * 0.03) : 0;
      const total = subtotal - discount;
      const date = new Date(today.getTime() - d * 86400000);
      date.setHours(9 + (k * 2) % 10, (k * 17) % 60);
      sales.push({
        id: `sl${inv}`,
        invoiceNo: `INV-${String(inv).padStart(5, "0")}`,
        date: date.toISOString(),
        salespersonId: ["u3", "u4", "u5"][k % 3],
        customerName: k % 2 === 0 ? undefined : ["Walk-in", "Tigist", "Mekonnen", "Rahel"][k % 4],
        payment: methods[(d + k) % methods.length],
        items,
        subtotal,
        discount,
        tax: 0,
        total,
        notes: undefined,
      });
      inv++;
    }
  }
  return sales;
}
export const SEED_SALES: Sale[] = seedSales();

export const SEED_CREDIT_ACCOUNTS: CreditAccount[] = [
  {
    id: "cr1", customerName: "Tesfaye Alemu", phone: "+251911200001", address: "Bole, Addis Ababa",
    salespersonId: "u3", dueDate: daysAhead(10), status: "Partial Paid",
    entries: [{
      id: "ce1", date: daysAgo(20),
      items: [
        { productId: "p1", name: "Teff Flour 25kg", qty: 2, price: 3650 },
        { productId: "p3", name: "Coca-Cola 1L", qty: 24, price: 50 },
      ], total: 2 * 3650 + 24 * 50,
    }],
    payments: [{ id: "cp1", date: daysAgo(10), amount: 3000, method: "Telebirr", collectedBy: "u3" }],
  },
  {
    id: "cr2", customerName: "Rahel Yohannes", phone: "+251911200002",
    salespersonId: "u4", dueDate: daysAgo(3), status: "Overdue",
    entries: [{
      id: "ce2", date: daysAgo(40),
      items: [{ productId: "p2", name: "Sunflower Oil 5L", qty: 6, price: 850 }],
      total: 6 * 850,
    }],
    payments: [],
  },
  {
    id: "cr3", customerName: "Bekele Hotel", phone: "+251911200003", address: "Kazanchis",
    salespersonId: "u3", dueDate: daysAhead(20), status: "Active",
    entries: [{
      id: "ce3", date: daysAgo(5),
      items: [
        { productId: "p6", name: "Sugar 50kg", qty: 2, price: 6500 },
        { productId: "p8", name: "Rice 25kg", qty: 3, price: 2800 },
      ], total: 2 * 6500 + 3 * 2800,
    }],
    payments: [],
  },
  {
    id: "cr4", customerName: "Almaz Trading", phone: "+251911200004",
    salespersonId: "u5", dueDate: daysAgo(15), status: "Paid",
    entries: [{
      id: "ce4", date: daysAgo(45),
      items: [{ productId: "p11", name: "Detergent 2kg", qty: 10, price: 360 }],
      total: 10 * 360,
    }],
    payments: [{ id: "cp4", date: daysAgo(20), amount: 3600, method: "Cash", collectedBy: "u5" }],
  },
];

export const SEED_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { id: "ec1", name: "Salary" },
  { id: "ec2", name: "Rent" },
  { id: "ec3", name: "Electricity" },
  { id: "ec4", name: "Internet" },
  { id: "ec5", name: "Transportation" },
  { id: "ec6", name: "Maintenance" },
  { id: "ec7", name: "Office Supplies" },
  { id: "ec8", name: "Marketing" },
  { id: "ec9", name: "Miscellaneous" },
];

export const SEED_EXPENSES: Expense[] = [
  { id: "ex1", date: daysAgo(2), categoryId: "ec2", amount: 25000, description: "Monthly shop rent", recordedBy: "u1" },
  { id: "ex2", date: daysAgo(5), categoryId: "ec3", amount: 3200, description: "Electricity bill", recordedBy: "u2" },
  { id: "ex3", date: daysAgo(7), categoryId: "ec1", amount: 48000, description: "Staff salaries", recordedBy: "u1" },
  { id: "ex4", date: daysAgo(10), categoryId: "ec5", amount: 4500, description: "Delivery fuel", recordedBy: "u2" },
  { id: "ex5", date: daysAgo(15), categoryId: "ec4", amount: 1200, description: "Internet", recordedBy: "u1" },
  { id: "ex6", date: daysAgo(20), categoryId: "ec8", amount: 2500, description: "Flyer printing", recordedBy: "u2" },
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  { id: "n1", date: daysAgo(0), type: "out_of_stock", title: "Rice 25kg is out of stock in shop", message: "Transfer from warehouse or reorder.", read: false },
  { id: "n2", date: daysAgo(0), type: "low_stock", title: "Ambo Water below minimum", message: "Only 5 units left in shop.", read: false },
  { id: "n3", date: daysAgo(1), type: "overdue", title: "Rahel Yohannes credit overdue", message: "Due 3 days ago.", read: false },
  { id: "n4", date: daysAgo(2), type: "large_sale", title: "Large sale recorded", message: "Invoice INV-01023 over ETB 10,000.", read: true },
];
