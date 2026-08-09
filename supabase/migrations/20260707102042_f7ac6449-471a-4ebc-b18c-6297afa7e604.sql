
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;
ALTER TABLE public.sales DROP CONSTRAINT IF EXISTS sales_salesperson_id_fkey;
ALTER TABLE public.credit_accounts DROP CONSTRAINT IF EXISTS credit_accounts_salesperson_id_fkey;
