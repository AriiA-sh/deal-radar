"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation/schemas";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const parsed = loginSchema.safeParse({ email, password, name: name || undefined, mode });
    if (!parsed.success) {
      setLoading(false);
      setError("ایمیل یا رمز عبور معتبر نیست");
      return;
    }

    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/dashboard");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name: name || undefined } },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          setSuccess("حساب ساخته شد! اگر تأیید ایمیل فعال است، ایمیلت را چک کن و بعد وارد شو.");
          setMode("login");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطایی رخ داد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-wrapper flex min-h-screen items-center justify-center p-6">
      <div className="login-card">
        <h1 className="login-title">دیل رادار</h1>
        <p className="login-subtitle">دستیار هوشمند بستن معامله برای مشاوران املاک</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="label">نام</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="نام شما"
              />
            </div>
          )}
          <div>
            <label className="label">ایمیل</label>
            <input
              className="input"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">رمز عبور</label>
            <input
              className="input"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          {error && <p className="login-error">{error}</p>}
          {success && <p className="login-success">{success}</p>}

          <button type="submit" className="btn-primary btn-glow w-full" disabled={loading}>
            {loading ? "..." : mode === "login" ? "ورود" : "ثبت‌نام"}
          </button>
        </form>

        <button
          className="login-toggle"
          onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); setSuccess(null); }}
        >
          {mode === "login" ? "حساب نداری؟ ثبت‌نام کن" : "حساب داری؟ وارد شو"}
        </button>
      </div>
    </main>
  );
}
