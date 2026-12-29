"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation/schemas";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

const MailIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

const LockIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const UserIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c1.5-3.5 4.6-5 8-5s6.5 1.5 8 5" />
  </svg>
);

const PlayIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
  </svg>
);

const ArrowIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const RadarMark = () => (
  <span className="login-logo-mark animate-pop">
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="#fff"
      strokeWidth="1.7"
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r="9" opacity="0.6" />
      <circle cx="12" cy="12" r="4" opacity="0.6" />
      <path d="M12 12L19.5 6.5" />
      <circle cx="12" cy="12" r="1.3" fill="#fff" stroke="none" />
    </svg>
  </span>
);

function RadarVisual() {
  const blips: { style: React.CSSProperties; hot?: boolean; key: number }[] = [
    { key: 1, style: { insetInlineStart: "64%", top: "28%" } },
    { key: 2, style: { insetInlineStart: "32%", top: "56%", animationDelay: "0.7s" }, hot: true },
    { key: 3, style: { insetInlineStart: "70%", top: "64%", animationDelay: "1.4s" } },
    { key: 4, style: { insetInlineStart: "48%", top: "40%", animationDelay: "2.1s" } },
  ];
  return (
    <div className="radar animate-scale-in" aria-hidden="true">
      <span className="radar-ring r1" />
      <span className="radar-ring r2" />
      <span className="radar-ring r3" />
      <span className="radar-ring r4" />
      <span className="radar-cross" />
      <span className="radar-sweep" />
      {blips.map((b) => (
        <span
          key={b.key}
          className={`radar-blip${b.hot ? " hot" : ""}`}
          style={b.style}
        />
      ))}
      <span className="radar-hub" />
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleDemo() {
    setError(null);
    setSuccess(null);
    setDemoLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      });
      if (error) throw error;
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open the demo workspace");
    } finally {
      setDemoLoading(false);
    }
  }

  async function ensureSampleWorkspace() {
    // Only populates an empty workspace; existing data is left untouched.
    try {
      await fetch("/api/sample-data", { method: "POST" });
    } catch {
      // The dashboard also offers a one-click "Load sample data" fallback.
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const parsed = loginSchema.safeParse({ email, password, name: name || undefined, mode });
    if (!parsed.success) {
      setLoading(false);
      setError("Invalid email or password");
      return;
    }

    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await ensureSampleWorkspace();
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
          await ensureSampleWorkspace();
          router.replace("/dashboard");
          router.refresh();
        } else {
          setSuccess("Account created! If email confirmation is enabled, check your inbox and then sign in.");
          setMode("login");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const toggleMode = () => {
    setMode(mode === "login" ? "signup" : "login");
    setError(null);
    setSuccess(null);
  };

  return (
    <main className="login-shell">
      <div className="login-blob blob-a" aria-hidden="true" />
      <div className="login-blob blob-b" aria-hidden="true" />

      <div className="relative grid min-h-dvh lg:grid-cols-2">
        <section className="login-form-side">
          <div className="login-mobile-brand flex flex-col items-center gap-1.5 lg:hidden">
            <RadarMark />
            <h1 className="login-app-name">Deal Radar</h1>
            <p className="login-tagline">The smart deal-closing assistant for real estate agents</p>
          </div>

          <div className="login-card">
            <div className="login-logo-row login-card-logo">
              <RadarMark />
              <div>
                <p className="login-app-name">Deal Radar</p>
                <p className="login-tagline">Deal closing assistant</p>
              </div>
            </div>

            <div className="login-demo">
              <button
                type="button"
                className="login-demo-btn"
                onClick={handleDemo}
                disabled={loading || demoLoading}
              >
                {demoLoading ? (
                  <span className="login-spinner" aria-hidden="true" />
                ) : (
                  <>
                    <PlayIcon />
                    Explore the live demo
                    <ArrowIcon />
                  </>
                )}
              </button>
              <p className="login-demo-hint">
                No account needed. Opens a sample workspace with 8 customers and 8 listings.
              </p>
              <div className="login-divider">
                <span>or sign in with email</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="label" htmlFor="name">
                    Name
                  </label>
                  <div className="login-field">
                    <span className="login-field-icon">
                      <UserIcon />
                    </span>
                    <input
                      id="name"
                      className="input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="label" htmlFor="email">
                  Email
                </label>
                <div className="login-field">
                  <span className="login-field-icon">
                    <MailIcon />
                  </span>
                  <input
                    id="email"
                    className="input"
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="password">
                  Password
                </label>
                <div className="login-field">
                  <span className="login-field-icon">
                    <LockIcon />
                  </span>
                  <input
                    id="password"
                    className="input"
                    type="password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
              </div>

              {error && <p className="login-error">{error}</p>}
              {success && <p className="login-success">{success}</p>}

              <button type="submit" className="btn-primary btn-glow w-full" disabled={loading}>
                {loading ? (
                  <span className="login-spinner" aria-hidden="true" />
                ) : (
                  <>
                    {mode === "login" ? "Sign in" : "Sign up"}
                    <ArrowIcon />
                  </>
                )}
              </button>
            </form>

            {!success && (
              <button type="button" className="login-toggle" onClick={toggleMode}>
                {mode === "login" ? "Don't have an account? Sign up" : "Have an account? Sign in"}
              </button>
            )}
          </div>

          <p className="login-trust">Your information stays private and secure with us</p>
        </section>

        <aside className="login-showcase hidden lg:flex">
          <div className="showcase-inner">
            <span className="login-eyebrow">
              <span className="dot" />
              The smart assistant for real estate agents
            </span>

            <RadarVisual />

            <div className="login-showcase-copy">
              <h1 className="login-h1">
                See every deal like a <span className="grad">radar</span>
              </h1>
              <p className="login-lead">
                See a smart score for every customer and property before you speak, so you enter
                each negotiation knowing exactly where you stand.
              </p>
            </div>

            <div className="login-chips">
              <span className="chip">🚀 Smart scores for customers & properties</span>
              <span className="chip">🤖 AI tells the story behind the deal</span>
              <span className="chip">🎯 Step-by-step follow-up to the signing</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}