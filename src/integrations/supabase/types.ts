export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      business_profile: {
        Row: {
          address: string
          id: number
          name: string
          phone: string
          updated_at: string
        }
        Insert: {
          address?: string
          id?: number
          name?: string
          phone?: string
          updated_at?: string
        }
        Update: {
          address?: string
          id?: number
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      credit_accounts: {
        Row: {
          address: string | null
          created_at: string
          customer_name: string
          due_date: string
          id: string
          phone: string
          salesperson_id: string | null
          status: Database["public"]["Enums"]["credit_status"]
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          customer_name: string
          due_date?: string
          id?: string
          phone?: string
          salesperson_id?: string | null
          status?: Database["public"]["Enums"]["credit_status"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          customer_name?: string
          due_date?: string
          id?: string
          phone?: string
          salesperson_id?: string | null
          status?: Database["public"]["Enums"]["credit_status"]
          updated_at?: string
        }
        Relationships: []
      }
      credit_entries: {
        Row: {
          account_id: string
          date: string
          id: string
          total: number
        }
        Insert: {
          account_id: string
          date?: string
          id?: string
          total?: number
        }
        Update: {
          account_id?: string
          date?: string
          id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "credit_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "credit_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_entry_items: {
        Row: {
          entry_id: string
          id: string
          name: string
          price: number
          product_id: string | null
          qty: number
        }
        Insert: {
          entry_id: string
          id?: string
          name: string
          price?: number
          product_id?: string | null
          qty: number
        }
        Update: {
          entry_id?: string
          id?: string
          name?: string
          price?: number
          product_id?: string | null
          qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "credit_entry_items_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "credit_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_entry_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_payments: {
        Row: {
          account_id: string
          amount: number
          collected_by: string | null
          date: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
        }
        Insert: {
          account_id: string
          amount: number
          collected_by?: string | null
          date?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
        }
        Update: {
          account_id?: string
          amount?: number
          collected_by?: string | null
          date?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
        }
        Relationships: [
          {
            foreignKeyName: "credit_payments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "credit_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          created_at: string
          default_amount: number
          id: string
          is_fixed: boolean
          name: string
        }
        Insert: {
          created_at?: string
          default_amount?: number
          id?: string
          is_fixed?: boolean
          name: string
        }
        Update: {
          created_at?: string
          default_amount?: number
          id?: string
          is_fixed?: boolean
          name?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          category_id: string | null
          created_at: string
          date: string
          description: string
          id: string
          recorded_by: string | null
        }
        Insert: {
          amount: number
          category_id?: string | null
          created_at?: string
          date?: string
          description?: string
          id?: string
          recorded_by?: string | null
        }
        Update: {
          amount?: number
          category_id?: string | null
          created_at?: string
          date?: string
          description?: string
          id?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          date: string
          id: string
          message: string
          read: boolean
          title: string
          type: Database["public"]["Enums"]["notification_type"]
        }
        Insert: {
          date?: string
          id?: string
          message?: string
          read?: boolean
          title: string
          type?: Database["public"]["Enums"]["notification_type"]
        }
        Update: {
          date?: string
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
        }
        Relationships: []
      }
      products: {
        Row: {
          barcode: string
          brand: string
          buying_price: number
          category_id: string | null
          created_at: string
          id: string
          max_stock: number
          min_stock: number
          name: string
          selling_price: number
          shop_qty: number
          sku: string
          supplier_id: string | null
          unit: string
          updated_at: string
          warehouse_qty: number
        }
        Insert: {
          barcode?: string
          brand?: string
          buying_price?: number
          category_id?: string | null
          created_at?: string
          id?: string
          max_stock?: number
          min_stock?: number
          name: string
          selling_price?: number
          shop_qty?: number
          sku?: string
          supplier_id?: string | null
          unit?: string
          updated_at?: string
          warehouse_qty?: number
        }
        Update: {
          barcode?: string
          brand?: string
          buying_price?: number
          category_id?: string | null
          created_at?: string
          id?: string
          max_stock?: number
          min_stock?: number
          name?: string
          selling_price?: number
          shop_qty?: number
          sku?: string
          supplier_id?: string | null
          unit?: string
          updated_at?: string
          warehouse_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          phone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string
          id: string
          name?: string
          phone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale_items: {
        Row: {
          id: string
          name: string
          price: number
          product_id: string | null
          qty: number
          sale_id: string
        }
        Insert: {
          id?: string
          name: string
          price?: number
          product_id?: string | null
          qty: number
          sale_id: string
        }
        Update: {
          id?: string
          name?: string
          price?: number
          product_id?: string | null
          qty?: number
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          created_at: string
          customer_name: string | null
          date: string
          discount: number
          id: string
          invoice_no: string
          notes: string | null
          payment: Database["public"]["Enums"]["payment_method"]
          salesperson_id: string | null
          subtotal: number
          tax: number
          total: number
        }
        Insert: {
          created_at?: string
          customer_name?: string | null
          date?: string
          discount?: number
          id?: string
          invoice_no?: string
          notes?: string | null
          payment?: Database["public"]["Enums"]["payment_method"]
          salesperson_id?: string | null
          subtotal?: number
          tax?: number
          total?: number
        }
        Update: {
          created_at?: string
          customer_name?: string | null
          date?: string
          discount?: number
          id?: string
          invoice_no?: string
          notes?: string | null
          payment?: Database["public"]["Enums"]["payment_method"]
          salesperson_id?: string | null
          subtotal?: number
          tax?: number
          total?: number
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          date: string
          from_location: string | null
          id: string
          note: string | null
          product_id: string | null
          qty: number
          to_location: string | null
          type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          date?: string
          from_location?: string | null
          id?: string
          note?: string | null
          product_id?: string | null
          qty: number
          to_location?: string | null
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date?: string
          from_location?: string | null
          id?: string
          note?: string | null
          product_id?: string | null
          qty?: number
          to_location?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          created_at: string
          id: string
          name: string
          phone: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          phone?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_salesperson: {
        Args: { _name: string; _phone: string }
        Returns: string
      }
      admin_delete_salesperson: {
        Args: { _user_id: string }
        Returns: undefined
      }
      bootstrap_current_user: {
        Args: { _email: string; _name: string; _phone: string }
        Returns: undefined
      }
      decrement_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: undefined
      }
      gen_invoice_no: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: undefined
      }
      recalc_credit_status: {
        Args: { _account_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "coordinator" | "salesperson"
      credit_status: "Active" | "Partial Paid" | "Paid" | "Overdue"
      notification_type:
        | "low_stock"
        | "out_of_stock"
        | "overdue"
        | "large_sale"
        | "transfer"
        | "expense"
        | "info"
      payment_method:
        | "Cash"
        | "Telebirr"
        | "CBE Birr"
        | "Bank Transfer"
        | "POS"
        | "Other"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "coordinator", "salesperson"],
      credit_status: ["Active", "Partial Paid", "Paid", "Overdue"],
      notification_type: [
        "low_stock",
        "out_of_stock",
        "overdue",
        "large_sale",
        "transfer",
        "expense",
        "info",
      ],
      payment_method: [
        "Cash",
        "Telebirr",
        "CBE Birr",
        "Bank Transfer",
        "POS",
        "Other",
      ],
    },
  },
} as const
