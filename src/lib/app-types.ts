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
  date: string;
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
  dueDate: string;
  status: CreditStatus;
}

export interface ExpenseCategory { id: string; name: string; isFixed: boolean; defaultAmount: number; }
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