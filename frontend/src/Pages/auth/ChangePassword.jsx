import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, KeyRound } from "lucide-react";
import { Button, Input, Label, Spinner } from "../../Components/ui";
import useAuthStore from "../../Store/AuthStore";
import { api } from "../../service/api";
import AuthLayout from "./AuthLayout";

const ChangePassword = () => {
  const navigate = useNavigate();
  const profile = useAuthStore((state) => state.profile);
  const refresh = useAuthStore((state) => state.refresh);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!currentPassword) {
      setError("Enter the temporary password the platform admin gave you.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Your new password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Choose a new password that is different from the temporary one.");
      return;
    }

    setSubmitting(true);
    try {
      await api.account.changePassword(currentPassword, newPassword);
      await refresh();
      const role = useAuthStore.getState().profile?.accountRole;
      navigate(role === "admin" ? "/admin" : "/", { replace: true });
    } catch (err) {
      setError(err?.message || "Could not update your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Password reset"
      title="Set a new password"
      subtitle={`Signed in as ${profile?.email || "your account"}. Your temporary password only works until you choose a new one.`}
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="currentPassword">Temporary password</Label>
          <Input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            placeholder="Enter the temporary password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="newPassword">New password</Label>
          <Input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter the new password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? (
            <span className="inline-flex items-center gap-2">
              <Spinner size="sm" /> Updating password...
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <KeyRound className="h-4 w-4" /> Update password and continue
            </span>
          )}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default ChangePassword;
