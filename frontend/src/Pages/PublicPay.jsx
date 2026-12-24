import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  Loader2,
  AlertTriangle,
  CreditCard,
  Smartphone,
  Link2,
  Copy,
  CheckCircle2,
  ShieldCheck,
  Wallet,
  Send,
} from "lucide-react";
import { api } from "../service/api";
import { formatMoney } from "../utils/format";

/* =========================================================
 PUBLIC PAY PAGE
 The customer's own payment page for /pay/:token. Unauthenticated
 by design — the token scopes everything the page can see.
========================================================= */

const PublicPay = () => {
  const { token } = useParams();
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [momoPhone, setMomoPhone] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claimReference, setClaimReference] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.pay.view(token);
      setView(data);
    } catch (err) {
      setError(err.message || "This payment link is no longer active.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await api.pay.view(token);
        if (alive) setView(data);
      } catch (err) {
        if (alive) setError(err.message || "This payment link is no longer active.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  const paid = view?.orderPaymentStatus === "PAID";
  const claimSettled = view?.status === "SETTLED" || view?.status === "PAID";

  /* While a provider attempt or claim is still pending, poll for the
     settlement the webhook/confirmation produces. */
  useEffect(() => {
    if (!token || !view || paid || claimSettled) return undefined;
    if (view.status !== "PENDING" && view.status !== "STARTED") return undefined;
    const timer = setInterval(async () => {
      try {
        const next = await api.pay.status(token);
        /* status omits `methods` — merge so polling never drops capabilities */
        setView((prev) => (prev ? { ...prev, ...next } : next));
      } catch {
        /* transient poll failure — try again next tick */
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [token, view, paid, claimSettled]);

  const handleIntent = async (provider) => {
    if (busy) return;
    setBusy(provider);
    setActionError("");
    setNotice("");
    try {
      const payload = { provider };
      if (provider === "mtn_momo" && momoPhone.trim()) {
        payload.phone = momoPhone.trim();
      }
      const result = await api.pay.intent(token, payload);
      if (result?.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }
      setNotice(
        result?.instructions?.steps?.[0] ||
          result?.note ||
          "Payment request created. Follow the steps below."
      );
      const next = await api.pay.status(token);
      setView((prev) => (prev ? { ...prev, ...next } : next));
    } catch (err) {
      setActionError(err.message || "Could not start this payment.");
    } finally {
      setBusy("");
    }
  };

  const handleClaim = async () => {
    if (busy) return;
    if (!claimPhone.trim()) {
      setActionError("Enter the MoMo number you paid from.");
      return;
    }
    setBusy("claim");
    setActionError("");
    setNotice("");
    try {
      await api.pay.claim(token, {
        customerMsisdn: claimPhone.trim(),
        customerReference: claimReference.trim() || null,
      });
      setNotice("Payment reported — the seller will confirm it shortly.");
      setClaimPhone("");
      setClaimReference("");
      const next = await api.pay.status(token);
      setView((prev) => (prev ? { ...prev, ...next } : next));
    } catch (err) {
      setActionError(err.message || "Could not report that payment.");
    } finally {
      setBusy("");
    }
  };

  const copyNumber = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.warn("Failed to copy:", err);
    }
  };

  /* =======================================================
  SHELLS
  ======================================================= */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <h1 className="text-base font-semibold text-gray-900">
            Payment link unavailable
          </h1>
          <p className="mt-1.5 text-sm text-gray-500">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const methods = view?.methods || {};
  const steps = view?.steps || [];
  const hasNumber = Boolean(view?.accountNumber);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-sm">
        {/* Header */}
        <div className="border-b border-gray-100 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-900">
              <Wallet className="h-4.5 w-4.5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900">
                Order {view?.orderNumber || ""}
              </p>
              <p className="text-xs text-gray-500">
                {paid || claimSettled
                  ? "Payment received"
                  : "Complete your payment"}
              </p>
            </div>
            <span
              className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                paid
                  ? "bg-green-50 text-green-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {paid ? "Paid" : "Awaiting payment"}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tracking-tight text-gray-900">
              {formatMoney(view?.amount || 0, view?.currency || "GHS")}
            </span>
            {view?.customerReference && (
              <span className="truncate text-xs text-gray-400">
                · {view.customerReference}
              </span>
            )}
          </div>
        </div>

        {/* Paid state */}
        {paid ? (
          <div className="px-6 py-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-50">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            </div>
            <h2 className="text-base font-semibold text-gray-900">
              Thank you — your payment landed
            </h2>
            <p className="mx-auto mt-1.5 max-w-xs text-sm text-gray-500">
              We&apos;ve recorded {formatMoney(view?.amount || 0, view?.currency || "GHS")}{" "}
              for order {view?.orderNumber || ""}. You can close this page.
            </p>
          </div>
        ) : (
          <div className="space-y-5 px-6 py-5">
            {/* Card / Paystack */}
            <div className="space-y-1.5">
              <span className="text-sm font-medium text-gray-900">
                Pay with card or bank
              </span>
              <button
                type="button"
                disabled={Boolean(busy) || !methods.paystack?.configured}
                onClick={() => handleIntent("paystack")}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy === "paystack" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {methods.paystack?.label || "Card or bank (Paystack)"}
              </button>
              {!methods.paystack?.configured && (
                <p className="text-xs text-gray-400">
                  Card payments aren&apos;t enabled for this store yet.
                </p>
              )}
            </div>

            {/* MTN MoMo request */}
            {methods.mtnMomo?.configured && (
              <div className="space-y-1.5">
                <span className="text-sm font-medium text-gray-900">
                  {methods.mtnMomo.label || "MTN Mobile Money"}
                </span>
                {methods.mtnMomo.test && (
                  <p className="text-xs text-gray-500">
                    Sandbox test: the prompt is sent to test number{" "}
                    {methods.mtnMomo.testMsisdn}. No real money moves.
                  </p>
                )}
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    placeholder={
                      methods.mtnMomo.test
                        ? `Test number ${methods.mtnMomo.testMsisdn}`
                        : "Your MoMo number"
                    }
                    value={momoPhone}
                    onChange={(event) => setMomoPhone(event.target.value)}
                    className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-400"
                  />
                  <button
                    type="button"
                    disabled={
                      Boolean(busy) ||
                      (!methods.mtnMomo.test && !momoPhone.trim())
                    }
                    onClick={() => handleIntent("mtn_momo")}
                    className="shrink-0 cursor-pointer rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busy === "mtn_momo" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Send it yourself */}
            {hasNumber && steps.length > 0 && (
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Or pay from your Mobile Money app
                </p>
                {steps.map((step) => (
                  <p key={step} className="text-xs leading-relaxed text-gray-600">
                    {step}
                  </p>
                ))}
                <div className="flex items-center gap-2 border-t border-gray-200 pt-2.5">
                  <span className="min-w-0 flex-1 truncate font-mono text-sm font-semibold text-gray-900">
                    {view.accountNumber}
                    {view.accountName ? ` (${view.accountName})` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyNumber(view.accountNumber)}
                    className="shrink-0 cursor-pointer text-xs font-medium text-gray-700 transition hover:underline"
                  >
                    <Copy className="mr-1 inline h-3 w-3 align-[-2px]" />
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            )}

            {/* Manual claim */}
            {methods.momoDirect?.configured && (
              <div className="space-y-1.5 border-t border-gray-100 pt-4">
                <span className="text-sm font-medium text-gray-900">
                  I&apos;ve already sent it
                </span>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="tel"
                    inputMode="tel"
                    placeholder="MoMo number used"
                    value={claimPhone}
                    onChange={(event) => setClaimPhone(event.target.value)}
                    className="min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Transaction ID (optional)"
                    value={claimReference}
                    onChange={(event) => setClaimReference(event.target.value)}
                    className="min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-gray-400"
                  />
                </div>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={handleClaim}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-900 px-4 py-2.5 text-sm font-semibold text-gray-900 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === "claim" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  Report payment
                </button>
              </div>
            )}

            {/* Live feedback */}
            {actionError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                {actionError}
              </p>
            )}
            {notice && (
              <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                {notice}
              </p>
            )}
            {!paid && (view?.status === "PENDING" || view?.status === "STARTED") && (
              <p className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Checking for payment…
              </p>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-center gap-1.5 border-t border-gray-100 px-6 py-3.5">
          <ShieldCheck className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-[11px] text-gray-400">
            Secured checkout · reference {view?.orderNumber || ""}
          </span>
          <Smartphone className="ml-1 h-3.5 w-3.5 text-gray-400" />
        </div>
      </div>
    </div>
  );
};

export default PublicPay;
