import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import { Button, Input, Label } from "../../Components/ui";
import AuthLayout from "./AuthLayout";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = "Enter your work email.";
    else if (!/^[^\s@]+@[^\s@]+$/.test(email.trim()))
      next.email = "That email address doesn’t look right.";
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
    } catch {
      setFormError("We couldn’t send the reset link right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Password reset"
      title={submitted ? "Check your email" : "Forgot your password?"}
      subtitle={
        submitted
          ? `We sent a password reset link to ${email.trim() || "your email"}. Check your inbox and spam folder.`
          : "Enter the work email associated with your account and we’ll send you a link to reset your password."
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
        <div className="space-y-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-4 text-sm text-muted-foreground">
            <p>
              If an account exists for that email, you’ll receive a message shortly. The link expires in 60 minutes
              for security.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">Return to sign in</Link>
            </Button>
            <Button onClick={() => setSubmitted(false)} className="w-full">
              Resend link
            </Button>
          </div>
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

          <div>
            <Label htmlFor="email">Work email</Label>
            <div className="relative">
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="ama@kantamanto.gh"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                }}
                error={errors.email}
                className="pl-10"
                required
              />
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Sending link…
              </span>
            ) : (
              "Send reset link"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
