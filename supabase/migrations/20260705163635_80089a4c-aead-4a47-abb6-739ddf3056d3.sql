
-- Revoke broad execute from PUBLIC and anon on all public functions
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon;

-- Revoke execute from authenticated on trigger-only / internal functions
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.credit_entry_recalc() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.decrement_stock(uuid, integer) FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.increment_stock(uuid, integer) FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.recalc_credit_status(uuid) FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.sale_item_stock_sync() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.credit_item_stock_sync() FROM authenticated, anon, PUBLIC;

-- Change default privileges so future functions aren't auto-granted to PUBLIC/anon
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;

-- Keep execute for functions actually called by the app / RLS
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gen_invoice_no() TO authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_current_user(text, text, text) TO authenticated;
