
-- =============== ENUMS ===============
CREATE TYPE public.app_role AS ENUM ('admin', 'coordinator', 'salesperson');
CREATE TYPE public.payment_method AS ENUM ('Cash', 'Telebirr', 'CBE Birr', 'Bank Transfer', 'POS', 'Other');
CREATE TYPE public.credit_status AS ENUM ('Active', 'Partial Paid', 'Paid', 'Overdue');
CREATE TYPE public.notification_type AS ENUM ('low_stock', 'out_of_stock', 'overdue', 'large_sale', 'transfer', 'expense', 'info');

-- =============== UPDATED_AT HELPER ===============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- =============== PROFILES ===============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "user updates own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "user inserts own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============== USER_ROLES ===============
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "users read roles" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- =============== BOOTSTRAP RPC (claim admin if first user) ===============
CREATE OR REPLACE FUNCTION public.bootstrap_current_user(_name text, _phone text, _email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  has_any_admin boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  INSERT INTO public.profiles (id, name, phone, email)
  VALUES (uid, COALESCE(_name,''), COALESCE(_phone,''), COALESCE(_email,''))
  ON CONFLICT (id) DO UPDATE SET
    name = COALESCE(NULLIF(EXCLUDED.name, ''), public.profiles.name),
    phone = COALESCE(NULLIF(EXCLUDED.phone, ''), public.profiles.phone),
    email = COALESCE(NULLIF(EXCLUDED.email, ''), public.profiles.email);

  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = uid) THEN
    SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE role = 'admin') INTO has_any_admin;
    IF has_any_admin THEN
      INSERT INTO public.user_roles(user_id, role) VALUES (uid, 'salesperson');
    ELSE
      INSERT INTO public.user_roles(user_id, role) VALUES (uid, 'admin');
    END IF;
  END IF;
END; $$;
GRANT EXECUTE ON FUNCTION public.bootstrap_current_user(text, text, text) TO authenticated;

-- =============== BUSINESS PROFILE (singleton) ===============
CREATE TABLE public.business_profile (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL DEFAULT 'My Shop',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.business_profile (id) VALUES (1) ON CONFLICT DO NOTHING;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_profile TO authenticated;
GRANT ALL ON public.business_profile TO service_role;
ALTER TABLE public.business_profile ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth read biz" ON public.business_profile FOR SELECT TO authenticated USING (true);
CREATE POLICY "admin updates biz" ON public.business_profile FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_biz_updated BEFORE UPDATE ON public.business_profile FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============== CATEGORIES ===============
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage categories" ON public.categories FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============== SUPPLIERS ===============
CREATE TABLE public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers TO authenticated;
GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage suppliers" ON public.suppliers FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============== PRODUCTS ===============
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  sku text NOT NULL DEFAULT '',
  barcode text NOT NULL DEFAULT '',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  brand text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT 'pcs',
  buying_price numeric(12,2) NOT NULL DEFAULT 0,
  selling_price numeric(12,2) NOT NULL DEFAULT 0,
  shop_qty integer NOT NULL DEFAULT 0,
  warehouse_qty integer NOT NULL DEFAULT 0,
  min_stock integer NOT NULL DEFAULT 0,
  max_stock integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage products" ON public.products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============== INVOICE SEQUENCE ===============
CREATE SEQUENCE public.invoice_seq START 1;

CREATE OR REPLACE FUNCTION public.gen_invoice_no()
RETURNS text LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = public AS $$
  SELECT 'INV-' || LPAD(nextval('public.invoice_seq')::text, 5, '0');
$$;

-- =============== SALES ===============
CREATE TABLE public.sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no text NOT NULL UNIQUE DEFAULT public.gen_invoice_no(),
  date timestamptz NOT NULL DEFAULT now(),
  salesperson_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text,
  payment public.payment_method NOT NULL DEFAULT 'Cash',
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  tax numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sales TO authenticated;
GRANT ALL ON public.sales TO service_role;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage sales" ON public.sales FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  name text NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  price numeric(12,2) NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sale_items TO authenticated;
GRANT ALL ON public.sale_items TO service_role;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage sale_items" ON public.sale_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============== CREDIT ===============
CREATE TABLE public.credit_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  address text,
  salesperson_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  due_date timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  status public.credit_status NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.credit_accounts TO authenticated;
GRANT ALL ON public.credit_accounts TO service_role;
ALTER TABLE public.credit_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage credit_accounts" ON public.credit_accounts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER trg_credit_acc_updated BEFORE UPDATE ON public.credit_accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.credit_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.credit_accounts(id) ON DELETE CASCADE,
  date timestamptz NOT NULL DEFAULT now(),
  total numeric(12,2) NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.credit_entries TO authenticated;
GRANT ALL ON public.credit_entries TO service_role;
ALTER TABLE public.credit_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage credit_entries" ON public.credit_entries FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.credit_entry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES public.credit_entries(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  name text NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  price numeric(12,2) NOT NULL DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.credit_entry_items TO authenticated;
GRANT ALL ON public.credit_entry_items TO service_role;
ALTER TABLE public.credit_entry_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage credit_entry_items" ON public.credit_entry_items FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.credit_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.credit_accounts(id) ON DELETE CASCADE,
  date timestamptz NOT NULL DEFAULT now(),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  method public.payment_method NOT NULL DEFAULT 'Cash',
  collected_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.credit_payments TO authenticated;
GRANT ALL ON public.credit_payments TO service_role;
ALTER TABLE public.credit_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage credit_payments" ON public.credit_payments FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============== EXPENSES ===============
CREATE TABLE public.expense_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expense_categories TO authenticated;
GRANT ALL ON public.expense_categories TO service_role;
ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage exp_cats" ON public.expense_categories FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date timestamptz NOT NULL DEFAULT now(),
  category_id uuid REFERENCES public.expense_categories(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  description text NOT NULL DEFAULT '',
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;
GRANT ALL ON public.expenses TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage expenses" ON public.expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============== NOTIFICATIONS ===============
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date timestamptz NOT NULL DEFAULT now(),
  type public.notification_type NOT NULL DEFAULT 'info',
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  read boolean NOT NULL DEFAULT false
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "auth manage notifications" ON public.notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- =============== STOCK SYNC TRIGGERS ===============
CREATE OR REPLACE FUNCTION public.decrement_stock(_product_id uuid, _qty integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  shop_take int;
  remain int;
BEGIN
  IF _product_id IS NULL OR _qty <= 0 THEN RETURN; END IF;
  UPDATE public.products
    SET shop_qty = GREATEST(0, shop_qty - _qty),
        warehouse_qty = CASE WHEN shop_qty >= _qty THEN warehouse_qty
                             ELSE GREATEST(0, warehouse_qty - (_qty - shop_qty)) END
    WHERE id = _product_id;
END; $$;

CREATE OR REPLACE FUNCTION public.increment_stock(_product_id uuid, _qty integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _product_id IS NULL OR _qty <= 0 THEN RETURN; END IF;
  UPDATE public.products SET shop_qty = shop_qty + _qty WHERE id = _product_id;
END; $$;

CREATE OR REPLACE FUNCTION public.sale_item_stock_sync()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.decrement_stock(NEW.product_id, NEW.qty);
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.increment_stock(OLD.product_id, OLD.qty);
    RETURN OLD;
  END IF;
  RETURN NULL;
END; $$;

CREATE TRIGGER trg_sale_items_stock
AFTER INSERT OR DELETE ON public.sale_items
FOR EACH ROW EXECUTE FUNCTION public.sale_item_stock_sync();

CREATE TRIGGER trg_credit_items_stock
AFTER INSERT OR DELETE ON public.credit_entry_items
FOR EACH ROW EXECUTE FUNCTION public.sale_item_stock_sync();

-- =============== CREDIT STATUS RECALC ===============
CREATE OR REPLACE FUNCTION public.recalc_credit_status(_account_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  total_amt numeric;
  paid_amt numeric;
  due timestamptz;
  new_status public.credit_status;
BEGIN
  SELECT COALESCE(SUM(total),0) INTO total_amt FROM public.credit_entries WHERE account_id = _account_id;
  SELECT COALESCE(SUM(amount),0) INTO paid_amt FROM public.credit_payments WHERE account_id = _account_id;
  SELECT due_date INTO due FROM public.credit_accounts WHERE id = _account_id;
  IF paid_amt >= total_amt AND total_amt > 0 THEN new_status := 'Paid';
  ELSIF due < now() AND paid_amt < total_amt THEN new_status := 'Overdue';
  ELSIF paid_amt > 0 THEN new_status := 'Partial Paid';
  ELSE new_status := 'Active'; END IF;
  UPDATE public.credit_accounts SET status = new_status WHERE id = _account_id;
END; $$;

CREATE OR REPLACE FUNCTION public.credit_entry_recalc()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.recalc_credit_status(COALESCE(NEW.account_id, OLD.account_id));
  RETURN NULL;
END; $$;

CREATE TRIGGER trg_credit_entries_status AFTER INSERT OR UPDATE OR DELETE ON public.credit_entries
FOR EACH ROW EXECUTE FUNCTION public.credit_entry_recalc();
CREATE TRIGGER trg_credit_payments_status AFTER INSERT OR UPDATE OR DELETE ON public.credit_payments
FOR EACH ROW EXECUTE FUNCTION public.credit_entry_recalc();
