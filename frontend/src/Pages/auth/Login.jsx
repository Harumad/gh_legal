import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { Button, Input, Label, Spinner } from "../../Components/ui";
import useAuthStore from "../../Store/AuthStore";
import AuthLayout from "./AuthLayout";

const REMEMBER_KEY = "AILegal_remember_session";
const LOGIN_ALIASES = { legal: "legal@ailegal.local", admin: "admin@ailegal.local" };

const toLoginEmail = (identifier) => {
  const normalized = identifier.trim().toLowerCase();
  return LOGIN_ALIASES[normalized] || identifier.trim();
};

const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(
    () => localStorage.getItem(REMEMBER_KEY) !== "false"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [mfaToken, setMfaToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  const finishSignIn = () => {
    localStorage.setItem(REMEMBER_KEY, String(rememberMe));
    const profile = useAuthStore.getState().profile;
    if (profile?.requiresPasswordChange) {
      navigate("/change-password", { replace: true });
      return;
    }
    navigate(profile?.accountRole === "admin" ? "/admin" : "/dashboard");
  };

  const signIn = async (signInEmail, signInPassword) => {
    setSubmitting(true);
    try {
      const result = await login({
        email: toLoginEmail(signInEmail),
        password: signInPassword,
      });
      if (result?.mfaRequired) {
        setMfaToken(result.mfaToken);
        setMfaCode("");
        return;
      }
      finishSignIn();
    } catch (err) {
      setError(err?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmitMfa = async (e) => {
    e.preventDefault();
    setError(null);
    if (!mfaCode.trim()) {
      setError("Enter the code from your authenticator app.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await login({
        email: toLoginEmail(email),
        password,
        mfaToken,
        code: mfaCode.trim(),
      });
      if (result?.mfaRequired) {
        setError("That code was not accepted. Try the next one.");
        return;
      }
      finishSignIn();
    } catch (err) {
      setError(err?.message || "That code was not accepted.");
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email or username.");
      return;
    }
    if (!LOGIN_ALIASES[email.trim().toLowerCase()] && !/^[^\s@]+@[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address or a supported username.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    await signIn(email, password);
  };

  return (
    <AuthLayout>
      <div className="legal-auth-card animate-fade-in rounded-2xl border border-[#e8b943]/20 bg-[#0e1a2d]/95 p-6 shadow-2xl shadow-black/40 sm:p-7">
        <div className="mb-5">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#e8b943]">
            Counsel AI
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, Counsel</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Sign in to your chambers workspace.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {mfaToken ? (
          <form onSubmit={onSubmitMfa} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mfa-code">Authentication code</Label>
              <Input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                autoFocus
                required
              />
              <p className="text-xs text-muted-foreground">
                Enter the 6-digit code from your authenticator app, or a backup code.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
              Verify and sign in
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setMfaToken("");
                setMfaCode("");
                setError(null);
              }}
            >
              Back to sign in
            </Button>
          </form>
        ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email or username</Label>
            <Input
              id="email"
              type="text"
              autoComplete="username"
              placeholder="legal or you@chambers.gh"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-input accent-[#e8b943]"
            />
            Remember me for 30 days
          </label>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            Sign in
          </Button>
        </form>
        )}

        <div className="mt-4 rounded-lg border border-[#e8b943]/20 bg-[#e8b943]/[0.06] px-3 py-2.5 text-xs text-[#e9d9a6]">
          <span className="font-semibold text-[#e8b943]">Demo access</span> — username{" "}
          <span className="font-mono text-white">legal</span> · password{" "}
          <span className="font-mono text-white">legal1</span>
        </div>

        <div className="mt-5 border-t border-border pt-5">
          <Button variant="outline" className="w-full" onClick={() => navigate("/signup")}>
            Create a chambers account
          </Button>
        </div>

        <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
          By signing in you agree to our{" "}
          <Link to="/terms" className="font-medium text-foreground hover:underline">
            Terms &amp; Conditions
          </Link>{" "}
          and{" "}
          <Link to="/privacy" className="font-medium text-foreground hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </AuthLayout>
  );
};

export default Login;
