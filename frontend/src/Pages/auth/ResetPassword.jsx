import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button, Input, Label } from "../../Components/ui";
import AuthLayout from "./AuthLayout";

const PASSWORD_STRENGTH_RULES = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "Includes a lowercase letter", test: (v) => /[a-z]/.test(v) },
  { label: "Includes an uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { label: "Includes a number", test: (v) => /\d/.test(v) },
];

const getPasswordStrength = (password) => {
  const passed = PASSWORD_STRENGTH_RULES.filter((rule) => rule.test(password));
  const score = passed.length;
  if (score <= 1) return { score, label: "Weak", color: "bg-red-500", text: "text-red-500" };
  if (score === 2) return { score, label: "Fair", color: "bg-amber-500", text: "text-amber-500" };
  if (score === 3) return { score, label: "Good", color: "bg-indigo-500", text: "text-indigo-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-500", text: "text-emerald-500" };
};

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const strength = getPasswordStrength(password);

  const validate = () => {
    const next = {};
    if (!password) next.password = "Enter a new password.";
    else if (password.length < 8) next.password = "Password must be at least 8 characters.";
    if (!confirmPassword) next.confirmPassword = "Confirm your new password.";
    else if (confirmPassword !== password) next.confirmPassword = "Passwords don’t match.";
    if (!token) next.token = "This reset link is invalid or expired.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 700));
      setSubmitted(true);
      setTimeout(() => navigate("/login"), 1800);
    } catch {
      setFormError("We couldn’t reset your password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Set new password"
      title={submitted ? "Password updated" : "Choose a new password"}
      subtitle={
        submitted
          ? "Your password has been reset successfully. Redirecting you to sign in…"
          : "Create a strong new password for your chambers workspace."
      }
      footer={
        <p className="mt-8 text-center text-[13px] text-muted-foreground">
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      {submitted ? (
        <div className="flex flex-col items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted-foreground">
            You’ll be redirected to the sign in page in a moment.
          </p>
          <Button asChild className="mt-2">
            <Link to="/login">Go to sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          {errors.token && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-3 text-sm text-amber-600">
              {errors.token}
            </div>
          )}

          <div>
            <Label htmlFor="password">New password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a new password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                }}
                error={errors.password}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {password && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-full transition-colors ${step <= strength.score ? strength.color : "bg-muted-foreground/15"}`}
                      style={{ width: "25%" }}
                    />
                  ))}
                </div>
                <span className={`text-xs font-medium ${strength.text}`}>{strength.label}</span>
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }}
              error={errors.confirmPassword}
              required
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting || !token}>
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Updating password…
              </span>
            ) : (
              "Update password"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPassword;
