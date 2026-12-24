import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Package,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { api } from "../../service/api";

const money = (value, currency = "GHS") =>
  `${currency} ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const newClientOrderId = () => {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    // fall through
  }
  return `sf-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const METHOD_META = {
  cash: {
    label: "Pay on delivery",
    hint: "The seller will confirm payment and delivery with you.",
    icon: Wallet,
  },
  momo: {
    label: "Mobile Money",
    hint: "Send the amount to the seller and confirm on the order page.",
    icon: Smartphone,
  },
  card: {
    label: "Card / bank",
    hint: "Pay securely with Paystack.",
    icon: CreditCard,
  },
  mtn: {
    label: "MTN Mobile Money",
    hint: "Approve the payment prompt on your phone.",
    icon: Smartphone,
  },
};

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-gray-700">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

export default function CheckoutDialog({
  open,
  onClose,
  sellerId,
  items,
  subtotal,
  currency = "GHS",
  attribution,
  conversationId,
  onOrderPlaced,
}) {
  const [methods, setMethods] = useState(null);
  const [methodsError, setMethodsError] = useState("");
  const [method, setMethod] = useState("cash");
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    deliveryArea: "",
    deliveryAddress: "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const clientOrderId = useRef(newClientOrderId());

  useEffect(() => {
    if (!open || !sellerId) return undefined;
    let alive = true;
    api.storefront
      .paymentMethods(sellerId)
      .then((data) => {
        if (!alive) return;
        setMethods(data);
        const available = ["cash", "momo", "card", "mtn"].filter((key) => data?.[key]);
        setMethod((current) => (available.includes(current) ? current : available[0] || "cash"));
      })
      .catch((err) => {
        if (alive) setMethodsError(err.message || "Could not load payment options.");
      });
    return () => {
      alive = false;
    };
  }, [open, sellerId]);

  if (!open) return null;

  const availableMethods = methods
    ? ["cash", "momo", "card", "mtn"].filter((key) => methods[key])
    : ["cash"];

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    if (!form.customerName.trim() || form.customerName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (form.customerPhone.replace(/\D/g, "").length < 7) {
      setError("Enter a valid phone number.");
      return;
    }
    if (method === "card" && !form.customerEmail.trim()) {
      setError("Enter an email address for the card receipt.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await api.storefront.checkout(sellerId, {
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          size: item.size || null,
          color: item.color || null,
        })),
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        customerEmail: form.customerEmail.trim() || null,
        deliveryArea: form.deliveryArea.trim() || null,
        deliveryAddress: form.deliveryAddress.trim() || null,
        note: form.note.trim() || null,
        paymentMethod: method,
        clientOrderId: clientOrderId.current,
        attribution: attribution || null,
        conversationId: conversationId || null,
      });
      onOrderPlaced?.(response);
      if (response.checkoutUrl) {
        window.location.href = response.checkoutUrl;
        return;
      }
      setResult(response);
    } catch (err) {
      setError(err.message || "Could not place the order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="fixed inset-0 bg-gray-900/50" onClick={onClose} />
        <div className="relative w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
            <h2 className="text-base font-semibold text-gray-900">
              {result ? "Order received" : "Checkout"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
              aria-label="Close checkout"
            >
              <X size={18} />
            </button>
          </div>

          {result ? (
            <div className="px-5 py-5">
              <div className="flex items-start gap-3 rounded-lg bg-green-50 p-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                <div>
                  <p className="text-sm font-semibold text-green-900">{result.message}</p>
                  <p className="mt-1 text-sm text-green-800">
                    Order {result.orderNumber} · {money(result.total, result.currency)}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {(result.items || []).map((item, index) => (
                  <div key={`${item.productId}-${index}`} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">
                      {item.quantity} × {item.name}
                      {[item.size, item.color].filter(Boolean).length > 0 && (
                        <span className="text-gray-400">
                          {" "}
                          ({[item.size, item.color].filter(Boolean).join(" / ")})
                        </span>
                      )}
                    </span>
                    <span className="font-medium text-gray-900">
                      {money(item.lineTotal, result.currency)}
                    </span>
                  </div>
                ))}
                {Number(result.deliveryFee) > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Delivery</span>
                    <span className="font-medium text-gray-900">
                      {money(result.deliveryFee, result.currency)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-gray-200 pt-2 text-sm font-semibold">
                  <span>Total</span>
                  <span>{money(result.total, result.currency)}</span>
                </div>
              </div>

              {result.instructions?.steps?.length > 0 && (
                <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                    Payment steps
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-blue-900">
                    {result.instructions.steps.filter(Boolean).map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                {result.paymentUrl && (
                  <a
                    href={result.paymentUrl}
                    className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Open payment page
                  </a>
                )}
                {result.statusUrl && (
                  <a
                    href={result.statusUrl}
                    className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    View order status
                  </a>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="max-h-[75vh] overflow-y-auto px-5 py-4">
              <div className="space-y-3">
                <Field label="Full name">
                  <input
                    className={inputClass}
                    value={form.customerName}
                    onChange={(event) => setField("customerName", event.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                    required
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Phone number">
                    <input
                      className={inputClass}
                      value={form.customerPhone}
                      onChange={(event) => setField("customerPhone", event.target.value)}
                      placeholder="024 000 0000"
                      autoComplete="tel"
                      inputMode="tel"
                      required
                    />
                  </Field>
                  <Field label={method === "card" ? "Email (required)" : "Email (optional)"}>
                    <input
                      className={inputClass}
                      value={form.customerEmail}
                      onChange={(event) => setField("customerEmail", event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      inputMode="email"
                      type="email"
                    />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Delivery area / region">
                    <input
                      className={inputClass}
                      value={form.deliveryArea}
                      onChange={(event) => setField("deliveryArea", event.target.value)}
                      placeholder="e.g. East Legon, Accra"
                    />
                  </Field>
                  <Field label="Landmark / address (optional)">
                    <input
                      className={inputClass}
                      value={form.deliveryAddress}
                      onChange={(event) => setField("deliveryAddress", event.target.value)}
                      placeholder="House number, landmark"
                    />
                  </Field>
                </div>
                <Field label="Order note (optional)">
                  <textarea
                    className={`${inputClass} min-h-20 resize-y`}
                    value={form.note}
                    onChange={(event) => setField("note", event.target.value)}
                    placeholder="Anything the seller should know"
                    rows={3}
                  />
                </Field>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-gray-700">Payment</p>
                {methodsError ? (
                  <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{methodsError}</p>
                ) : !methods ? (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading payment options…
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {availableMethods.map((key) => {
                      const meta = METHOD_META[key];
                      const Icon = meta.icon;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setMethod(key)}
                          className={`flex items-start gap-2 rounded-lg border p-3 text-left ${
                            method === key
                              ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <Icon
                            size={16}
                            className={method === key ? "mt-0.5 text-blue-600" : "mt-0.5 text-gray-500"}
                          />
                          <span>
                            <span className="block text-sm font-medium text-gray-900">
                              {meta.label}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
                              {key === "momo" && methods.momoDisplay
                                ? `Send to ${methods.momoDisplay}`
                                : key === "mtn" && methods.mtnMomo?.test
                                  ? `Sandbox test — approve on ${methods.mtnMomo.testMsisdn}`
                                  : meta.hint}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {methods?.message && !methodsError && (
                  <p className="mt-2 text-xs text-gray-500">{methods.message}</p>
                )}
              </div>

              <div className="mt-4 rounded-lg bg-gray-50 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-medium text-gray-900">{money(subtotal, currency)}</span>
                </div>
                <p className="mt-1 text-[11px] text-gray-500">
                  Delivery is added when the seller configures delivery fees for your area.
                </p>
              </div>

              {error && (
                <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={submitting || !items.length}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Placing order…
                  </>
                ) : (
                  <>
                    <Package size={16} /> Place order · {money(subtotal, currency)}
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
