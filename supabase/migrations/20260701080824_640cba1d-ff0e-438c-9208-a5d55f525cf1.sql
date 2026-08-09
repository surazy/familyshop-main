-- Tighten broad authenticated policies without changing table structure.

-- Remove broad always-true management policies.
DROP POLICY IF EXISTS "auth manage categories" ON public.categories;
DROP POLICY IF EXISTS "auth manage suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "auth manage products" ON public.products;
DROP POLICY IF EXISTS "auth manage sales" ON public.sales;
DROP POLICY IF EXISTS "auth manage sale_items" ON public.sale_items;
DROP POLICY IF EXISTS "auth manage credit_accounts" ON public.credit_accounts;
DROP POLICY IF EXISTS "auth manage credit_entries" ON public.credit_entries;
DROP POLICY IF EXISTS "auth manage credit_entry_items" ON public.credit_entry_items;
DROP POLICY IF EXISTS "auth manage credit_payments" ON public.credit_payments;
DROP POLICY IF EXISTS "auth manage exp_cats" ON public.expense_categories;
DROP POLICY IF EXISTS "auth manage expenses" ON public.expenses;
DROP POLICY IF EXISTS "auth manage notifications" ON public.notifications;

-- Shared business read access for signed-in users.
CREATE POLICY "auth read categories" ON public.categories FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read suppliers" ON public.suppliers FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read products" ON public.products FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read sales" ON public.sales FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read sale_items" ON public.sale_items FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read credit_accounts" ON public.credit_accounts FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read credit_entries" ON public.credit_entries FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read credit_entry_items" ON public.credit_entry_items FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read credit_payments" ON public.credit_payments FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read expense_categories" ON public.expense_categories FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read expenses" ON public.expenses FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY "auth read notifications" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

-- Inventory/reference management: coordinator or admin.
CREATE POLICY "coordinators manage categories" ON public.categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators manage suppliers" ON public.suppliers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators manage products" ON public.products FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators manage expense_categories" ON public.expense_categories FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

-- Operational entry: any signed-in user can create records; corrections/deletes require coordinator or admin.
CREATE POLICY "auth create sales" ON public.sales FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change sales" ON public.sales FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete sales" ON public.sales FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create sale_items" ON public.sale_items FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change sale_items" ON public.sale_items FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete sale_items" ON public.sale_items FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create credit_accounts" ON public.credit_accounts FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change credit_accounts" ON public.credit_accounts FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete credit_accounts" ON public.credit_accounts FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create credit_entries" ON public.credit_entries FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change credit_entries" ON public.credit_entries FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete credit_entries" ON public.credit_entries FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create credit_entry_items" ON public.credit_entry_items FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change credit_entry_items" ON public.credit_entry_items FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete credit_entry_items" ON public.credit_entry_items FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create credit_payments" ON public.credit_payments FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change credit_payments" ON public.credit_payments FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete credit_payments" ON public.credit_payments FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create expenses" ON public.expenses FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators change expenses" ON public.expenses FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));
CREATE POLICY "coordinators delete expenses" ON public.expenses FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE POLICY "auth create notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "auth update notifications" ON public.notifications FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "coordinators delete notifications" ON public.notifications FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

-- Do not allow direct API calls to internal trigger/helper functions.
REVOKE EXECUTE ON FUNCTION public.credit_entry_recalc() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.decrement_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.gen_invoice_no() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.increment_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recalc_credit_status(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sale_item_stock_sync() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Keep only the app-facing auth bootstrap/role-check functions callable where needed.
REVOKE EXECUTE ON FUNCTION public.bootstrap_current_user(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bootstrap_current_user(text, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;