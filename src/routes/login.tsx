import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import { BrandMark } from "@/components/layout/BrandMark";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const { isAuthenticated, businessName } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  useEffect(() => { document.title = mode === "signup" ? "Create account" : "Sign in"; }, [mode]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    if (isAuthenticated) navigate({ to: "/" });
  }, [isAuthenticated, navigate]);

  async function handleSignIn() {
    if (!email || !password) { toast.error("Email and password required"); return; }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Welcome back");
    navigate({ to: "/" });
  }

  async function handleSignUp() {
    if (!name.trim()) { toast.error("Full name required"); return; }
    if (!email || !password) { toast.error("Email and password required"); return; }
    if (password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { name: name.trim(), phone: phone.trim() },
      },
    });
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    if (data.session) {
      toast.success("Account created");
      navigate({ to: "/" });
    } else {
      setCheckEmail(true);
      toast.success("Confirmation email sent");
    }
  }

  if (checkEmail) {
    return (
      <AuthLayout businessName={businessName}>
        <div className="rounded-3xl glass-strong p-7 space-y-4 text-center">
          <h2 className="font-display text-lg font-semibold">Confirm your email</h2>
          <p className="text-sm text-muted-foreground">
            We sent a confirmation link to <span className="font-medium text-foreground">{email}</span>.
            Click it to activate your account, then sign in.
          </p>
          <Button variant="outline" className="w-full h-11 rounded-xl" onClick={() => { setCheckEmail(false); setMode("signin"); }}>
            Back to sign in
          </Button>
        </div>
      </AuthLayout>
    );
  }

  const isSignup = mode === "signup";
  const submit = () => (isSignup ? handleSignUp() : handleSignIn());

  return (
    <AuthLayout businessName={businessName}>
      <div className="rounded-3xl glass-strong p-7 space-y-5">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {(["signin", "signup"] as const).map(m => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`h-9 rounded-lg text-sm font-medium transition-colors ${
                mode === m ? "bg-card text-foreground shadow-[var(--shadow-card)]" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <div>
          <h2 className="font-display text-lg font-semibold">{isSignup ? "Create your account" : "Sign in"}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isSignup ? "The first account created becomes the admin" : "Enter your credentials to continue"}
          </p>
        </div>

        {isSignup && (
          <>
            <div className="space-y-1.5">
              <Label>Full name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Abebe Kebede" className="h-11 rounded-xl" />
            </div>
            <div className="space-y-1.5">
              <Label>Phone <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" className="h-11 rounded-xl" />
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <Label>Email</Label>
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 rounded-xl" />
        </div>
        <div className="space-y-1.5">
          <Label>Password</Label>
          <Input
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="h-11 rounded-xl"
          />
          {isSignup && <p className="text-[11px] text-muted-foreground">At least 6 characters</p>}
        </div>

        <Button className="w-full h-11 rounded-xl text-[15px]" onClick={submit} disabled={submitting}>
          {submitting ? (isSignup ? "Creating account…" : "Signing in…") : isSignup ? "Create account" : "Sign in"}
        </Button>
      </div>
    </AuthLayout>
  );
}

function AuthLayout({ businessName, children }: { businessName: string; children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10 overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-32 -left-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-24 h-80 w-80 rounded-full bg-accent/15 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center gap-3">
          <BrandMark size="lg" />
          <div>
            <h1 className="font-display text-2xl font-semibold">{businessName}</h1>
            <div className="mt-1 text-[11px] uppercase tracking-[0.28em] text-muted-foreground">Merchandise</div>
          </div>
          <div className="gold-rule w-24 opacity-70" />
        </div>

        {children}

        <p className="mt-8 text-center text-xs text-muted-foreground">
          Made by <span className="font-medium text-foreground">4U Software · Beniam</span>
        </p>
      </div>
    </div>
  );
}
