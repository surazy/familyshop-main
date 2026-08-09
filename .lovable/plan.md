
# System Health Check & Recommendations

This is a review-only plan — nothing will be changed until you approve specific fixes.

## How the system works (end-to-end)

```text
Browser (React + Vite + TanStack Router + React Query)
      │  supabase-js (anon key, JWT from user session)
      ▼
Supabase (PostgreSQL + Auth + Realtime + RLS)
   ├─ auth.users            → login / session
   ├─ profiles              → name / phone / email (bootstrap on sign-in)
   ├─ user_roles            → admin / coordinator / salesperson (has_role RPC)
   ├─ products              → shop_qty, warehouse_qty, buying/selling price
   ├─ sales + sale_items    → direct sales (triggers decrement stock)
   ├─ credit_accounts
   │    ├─ credit_entries + credit_entry_items   (credit given)
   │    └─ credit_payments                        (collections)
   ├─ stock_movements       → transfer / adjust audit
   ├─ expenses + expense_categories
   ├─ notifications
   └─ business_profile
```

- **No custom backend server.** All business rules live in (a) the React app and (b) Postgres triggers/RLS.
- **State layer:** React Query caches per table; Supabase Realtime channel `app-data` invalidates caches on every insert/update/delete so all tabs stay in sync.
- **Auth:** `onAuthStateChange` + `getSession` set the session, then `bootstrap_current_user` RPC ensures a profile+role row exists.
- **Roles:** enforced by `has_role()` SECURITY DEFINER function used inside RLS policies. `useCan()` in the client only hides UI — the DB is the real gate.
- **Reports:** pure client-side aggregation over the cached tables (no server view).

## What likely "clashed" recently (suspect list)

Based on the recent edits we've made:

1. **Profit vs cash-in split in reports.tsx**
   - `revenue` (Sales tab) = direct sales + all credit collections.
   - `realizedRevenue` (Financial tab) = direct sales only.
   - CSV/PDF export labels "Revenue" using `realizedRevenue`, but the Sales table shows `revenue`. Two different numbers under the same word can confuse the user.
   - COGS on credit is never counted, even after full payment → credit sales appear as pure margin loss at cost time and zero profit forever. That is what you asked for, but be aware inventory value drops without a matching COGS line anywhere.

2. **Sales / Credit UI overlap fixes**
   - Mobile cleanup changed layout but the same components are still used on desktop. Worth a quick visual regression pass on md/lg breakpoints.

3. **Inventory admin edit + "show inventory & selling price on search"**
   - Selling price is now visible to non-admins in sales search. Confirm inventory quantity is still hidden for non-admin roles everywhere (search dropdown, product picker, credit page picker).

4. **Client/server drift risks (structural, not new)**
   - Stock is decremented by DB triggers on `sale_items` / `credit_entry_items`. If the client also mutates `shop_qty` anywhere (e.g. `upsertProduct` when editing a product), an admin edit can silently double-adjust stock. `upsertProduct` currently writes `shop_qty` and `warehouse_qty` directly → editing a product to "fix" a number will overwrite trigger-managed values.
   - `addSale` inserts the sale row first, then items in a second call. If the items insert fails, you're left with an empty sale (no transactional wrapper). Same pattern in `addCreditAccount`.
   - Realtime invalidation on `sales` also refetches `products`, but `sale_items` changes only refetch `products`, not `sales`. Deleting a sale row cascades items but the products refetch is redundant while a fresh item insert won't refresh the sale total in other tabs until the parent row event fires.
   - Query limits: `sales` limit 500, `expenses` 500, `stock_movements` 100, `notifications` 100. Reports over "1y" will silently truncate once you cross those limits.

5. **Auth / session**
   - Supabase sessions auto-refresh on their own; nothing in the code deactivates a user after inactivity. If accounts are "logging out after a day" it's just the refresh token TTL configured in Supabase Auth, not app logic.

## Recommendations (ranked)

**P0 — correctness**
- Wrap `addSale`, `addCreditAccount`, `addCreditEntry` in Postgres RPCs (`create_sale`, `create_credit_entry`) so parent + children insert atomically. Removes half-written rows.
- In `upsertProduct`, when editing an existing product, stop writing `shop_qty` / `warehouse_qty` from the form. Route all quantity changes through `adjustStock` / `transferStock` so triggers and `stock_movements` stay authoritative.
- Decide the credit-profit rule once and label the UI accordingly: rename "Revenue" on the Sales tab to "Cash In" to remove the two-numbers-one-word ambiguity.

**P1 — scale**
- Replace hard `.limit(500/100)` with date-range filters driven by the report range picker so 1-year reports stay accurate.
- Add a materialized `daily_summary` view (or a Postgres function) for reports; current client-side aggregation will slow down past a few thousand sales.

**P2 — safety & UX**
- Confirm RLS policies for non-admin roles hide `buying_price`, `shop_qty`, `warehouse_qty` on `products` (or use a view). Client-side hiding alone is bypassable via network tab.
- Add an ErrorBoundary around each route's data section so a single query failure doesn't blank the whole page.
- Enable Supabase Auth "refresh token rotation" + set an explicit session lifetime you're happy with, so behavior is predictable across devices.

**P3 — polish**
- One shared responsive table primitive (desktop table + mobile card list) so we stop re-implementing the same overlap fixes per page.
- Add a `sale_items` realtime handler that also invalidates `["sales"]`, not just `["products"]`.

## What I'd like you to confirm before I code anything

1. Do you want me to fix the **`upsertProduct` stock overwrite** risk (P0)?
2. Rename Sales-tab "Revenue" → "Cash In" (and keep "Revenue" only on the Financial tab)?
3. Move sale + credit inserts into **atomic RPCs**?
4. Replace the `.limit(500)` on sales/expenses with a **date-range query** tied to the report range?

Answer any subset and I'll turn the yes's into a build plan.
