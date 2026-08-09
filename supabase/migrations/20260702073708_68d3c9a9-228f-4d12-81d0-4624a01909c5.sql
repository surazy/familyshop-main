CREATE TABLE IF NOT EXISTS public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  date timestamptz NOT NULL DEFAULT now(),
  type text NOT NULL CHECK (type IN ('sale','credit','purchase','transfer','adjustment','return','damaged')),
  qty integer NOT NULL,
  from_location text CHECK (from_location IN ('shop','warehouse')),
  to_location text CHECK (to_location IN ('shop','warehouse')),
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.stock_movements TO authenticated;
GRANT ALL ON public.stock_movements TO service_role;

ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated can view stock movements" ON public.stock_movements;
CREATE POLICY "Authenticated can view stock movements"
ON public.stock_movements
FOR SELECT
TO authenticated
USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated can create stock movements" ON public.stock_movements;
CREATE POLICY "Authenticated can create stock movements"
ON public.stock_movements
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins and coordinators can update stock movements" ON public.stock_movements;
CREATE POLICY "Admins and coordinators can update stock movements"
ON public.stock_movements
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'))
WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

DROP POLICY IF EXISTS "Admins and coordinators can delete stock movements" ON public.stock_movements;
CREATE POLICY "Admins and coordinators can delete stock movements"
ON public.stock_movements
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordinator'));

CREATE OR REPLACE FUNCTION public.sale_item_stock_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.decrement_stock(NEW.product_id, NEW.qty);
    INSERT INTO public.stock_movements(product_id, type, qty, from_location, note)
    VALUES (NEW.product_id, 'sale', NEW.qty, 'shop', 'Sale item recorded');
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.increment_stock(OLD.product_id, OLD.qty);
    INSERT INTO public.stock_movements(product_id, type, qty, to_location, note)
    VALUES (OLD.product_id, 'return', OLD.qty, 'shop', 'Sale item deleted');
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.credit_item_stock_sync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.decrement_stock(NEW.product_id, NEW.qty);
    INSERT INTO public.stock_movements(product_id, type, qty, from_location, note)
    VALUES (NEW.product_id, 'credit', NEW.qty, 'shop', 'Credit item recorded');
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM public.increment_stock(OLD.product_id, OLD.qty);
    INSERT INTO public.stock_movements(product_id, type, qty, to_location, note)
    VALUES (OLD.product_id, 'return', OLD.qty, 'shop', 'Credit item deleted');
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sale_items_stock ON public.sale_items;
CREATE TRIGGER trg_sale_items_stock
AFTER INSERT OR DELETE ON public.sale_items
FOR EACH ROW EXECUTE FUNCTION public.sale_item_stock_sync();

DROP TRIGGER IF EXISTS trg_credit_items_stock ON public.credit_entry_items;
CREATE TRIGGER trg_credit_items_stock
AFTER INSERT OR DELETE ON public.credit_entry_items
FOR EACH ROW EXECUTE FUNCTION public.credit_item_stock_sync();

DROP TRIGGER IF EXISTS trg_credit_entries_recalc_ins ON public.credit_entries;
CREATE TRIGGER trg_credit_entries_recalc_ins
AFTER INSERT OR UPDATE OR DELETE ON public.credit_entries
FOR EACH ROW EXECUTE FUNCTION public.credit_entry_recalc();

DROP TRIGGER IF EXISTS trg_credit_payments_recalc ON public.credit_payments;
CREATE TRIGGER trg_credit_payments_recalc
AFTER INSERT OR UPDATE OR DELETE ON public.credit_payments
FOR EACH ROW EXECUTE FUNCTION public.credit_entry_recalc();

REVOKE EXECUTE ON FUNCTION public.sale_item_stock_sync() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.credit_item_stock_sync() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.credit_entry_recalc() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.decrement_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.increment_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recalc_credit_status(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.gen_invoice_no() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.bootstrap_current_user(text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;