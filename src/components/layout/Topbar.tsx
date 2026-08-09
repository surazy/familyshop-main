import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, Menu, Moon, Search, Sun, UserCog } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp } from "@/contexts/AppContext";
import { formatEC } from "@/lib/ethiopian-date";

export function Topbar({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { currentUser, theme, setTheme, notifications, products, sales, credits, signOut } = useApp();
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const unread = notifications.filter(n => !n.read).length;

  const results = useMemo(() => {
    if (!q.trim()) return [];
    const term = q.toLowerCase();
    const out: Array<{ label: string; type: string; to: string }> = [];
    products.filter(p => p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || p.barcode.includes(term))
      .slice(0, 4).forEach(p => out.push({ label: p.name, type: "Product", to: "/inventory" }));
    sales.filter(s => s.invoiceNo.toLowerCase().includes(term) || (s.customerName ?? "").toLowerCase().includes(term))
      .slice(0, 4).forEach(s => out.push({ label: `${s.invoiceNo} ${s.customerName ?? ""}`, type: "Sale", to: "/sales" }));
    credits.filter(c => c.customerName.toLowerCase().includes(term) || c.phone.includes(term))
      .slice(0, 4).forEach(c => out.push({ label: c.customerName, type: "Credit", to: "/credit" }));
    return out.slice(0, 10);
  }, [q, products, sales, credits]);

  return (
    <header className="sticky top-0 z-30 h-16 glass flex items-center gap-2 sm:gap-3 px-3 sm:px-5">
      <Button variant="ghost" size="icon" onClick={onToggleSidebar} aria-label="Toggle sidebar" className="rounded-xl">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="relative flex-1 max-w-xl">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="Search products, invoices, customers..."
          className="pl-10 h-10 rounded-full bg-muted/60 border-transparent focus-visible:bg-card focus-visible:border-ring"
        />
        {results.length > 0 && (
          <div className="absolute mt-2 left-0 right-0 glass rounded-2xl overflow-hidden z-50">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => { navigate({ to: r.to }); setQ(""); }}
                className="w-full text-left px-4 py-2.5 hover:bg-accent/20 flex justify-between items-center text-sm transition-colors"
              >
                <span className="truncate">{r.label}</span>
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground ml-2">{r.type}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="hidden lg:flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1.5 text-xs text-muted-foreground tabular">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        {formatEC(new Date())}
      </div>

      <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>

      <Link to="/notifications" className="relative">
        <Button variant="ghost" size="icon" className="rounded-xl"><Bell className="h-4 w-4" /></Button>
        {unread > 0 && (
          <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] grid place-items-center">{unread}</span>
        )}
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2 rounded-full border-border/70">
            <UserCog className="h-4 w-4" />
            <span className="hidden sm:inline capitalize">{currentUser.role}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 rounded-2xl">
          <DropdownMenuLabel>
            <div className="flex flex-col gap-0.5">
              <span>{currentUser.name}</span>
              <span className="text-xs font-normal text-muted-foreground">{currentUser.email || currentUser.role}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={signOut}>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
