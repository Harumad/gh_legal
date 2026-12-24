import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Crown, Sparkles, Download, Minus, ArrowRight, CreditCard, Users, FileText, RefreshCw, Coins } from "lucide-react";
import { PageHeader } from "../Components/ui/PageHeader";
import { Badge } from "../Components/ui/Badge";
import { Button } from "../Components/ui/Button";
import { Card } from "../Components/ui/Card";
import { Dialog } from "../Components/ui/Dialog";
import { StatCard } from "../Components/ui/StatCard";
import { AnimatedNumber } from "../Components/ui/AnimatedNumber";
import { EmptyState } from "../Components/ui/EmptyState";
import { toast } from "../Components/ui/toastStore";
import { api } from "../service/api";
import { formatMoney, formatDateTime, formatNumber } from "../utils/format";

const UNLIMITED = 999999;

const PLANS = [
 {
  id: "free",
  name: "free",
  displayName: "Free",
  description: "For sellers getting started",
  priceMonthly: 0,
  priceYearly: 0,
  currency: "GHS",
  sortOrder: 0,
  positioning: { headline: "Start selling with AI" },
  features: ["Try the AI sales assistant", "Manage conversations", "Manage customers", "Product marketing images", "Connect one channel"],
  limits: { aiMessages: 50, channels: 1, users: 1, conversations: 200, customers: 200, products: 50, orders: 500 },
  featureFlags: { inbox: true, crm: true, analytics: false, knowledge: false, campaigns: false, webhooks: false, marketingImages: true, marketingVideo: false },
 },
 {
  id: "starter",
  name: "starter",
  displayName: "Starter",
  description: "For growing solo sellers",
  priceMonthly: 99,
  priceYearly: 990,
  currency: "GHS",
  sortOrder: 1,
  positioning: { headline: "Grow your customer conversations" },
  features: ["More AI conversations", "Analytics to see what is working", "Two connected channels", "Product marketing images", "Image-only campaigns", "Inbox + CRM"],
  limits: { aiMessages: 2000, channels: 2, users: 3, conversations: 2000, customers: 2000, products: 200, orders: 5000 },
  featureFlags: { inbox: true, crm: true, analytics: true, knowledge: true, campaigns: true, webhooks: false, marketingImages: true, marketingVideo: false },
 },
 {
  id: "growth",
  name: "growth",
  displayName: "Growth",
  description: "For small teams scaling up",
  priceMonthly: 249,
  priceYearly: 2490,
  currency: "GHS",
  sortOrder: 2,
  positioning: { headline: "Scale and automate your sales" },
  features: ["High AI message capacity", "Four connected channels", "Analytics", "Image + video campaigns", "Image + video marketing", "Inbox + CRM"],
  limits: { aiMessages: 10000, channels: 4, users: 10, conversations: 10000, customers: 10000, products: 1000, orders: 25000 },
  featureFlags: { inbox: true, crm: true, analytics: true, knowledge: true, campaigns: true, webhooks: false, marketingImages: true, marketingVideo: true },
 },
 {
  id: "scale",
  name: "scale",
  displayName: "Business",
  description: "For established businesses",
  priceMonthly: 599,
  priceYearly: 5990,
  currency: "GHS",
  sortOrder: 3,
  positioning: { headline: "Run it across your whole operation" },
  features: ["Six connected channels", "Webhooks into your own systems", "Large team seats", "Image + video marketing", "Analytics and campaigns"],
  limits: { aiMessages: 40000, channels: 6, users: 25, conversations: 40000, customers: 50000, products: 5000, orders: 100000 },
  featureFlags: { inbox: true, crm: true, analytics: true, knowledge: true, campaigns: true, webhooks: true, marketingImages: true, marketingVideo: true },
 },
 {
  id: "enterprise",
  name: "enterprise",
  displayName: "Enterprise",
  description: "Custom pricing - contact sales",
  priceMonthly: 0,
  priceYearly: 0,
  customPrice: true,
  currency: "GHS",
  sortOrder: 4,
  positioning: { headline: "Every capability, without ceilings" },
  features: ["Everything in Business", "Unlimited AI messages", "Unlimited team seats", "Image + video marketing", "Seven connected channels"],
  limits: { aiMessages: UNLIMITED, channels: 7, users: UNLIMITED, conversations: UNLIMITED, customers: UNLIMITED, products: UNLIMITED, orders: UNLIMITED },
  featureFlags: { inbox: true, crm: true, analytics: true, knowledge: true, campaigns: true, webhooks: true, marketingImages: true, marketingVideo: true },
 },
];

const EMPTY_USAGE = { conversations: 0, customers: 0, products: 0, orders: 0, aiMessages: 0, users: 1, channels: 0 };
const EMPTY_CREDITS = {
  allowance: 0,
  used: 0,
  remaining: 0,
  unlimited: false,
  meteredCredits: 0,
  backfilledCredits: 0,
  testCredits: 0,
  resetsAt: null,
  events: [],
};
const EMPTY_SUBSCRIPTION = {
  planName: "free",
  interval: "MONTHLY",
  status: "active",
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
};

const COMPARISON_ROWS = [
  { key: "aiMessages", label: "AI messages / month", read: (p) => capLabel(p.limits?.aiMessages) },
  { key: "aiCredits", label: "AI credits / month", read: (p) => capLabel(p.limits?.aiCredits ?? p.limits?.aiMessages) },
 { key: "channels", label: "Connected channels", read: (p) => capLabel(p.limits?.channels) },
 { key: "users", label: "Team seats", read: (p) => capLabel(p.limits?.users) },
 { key: "inbox", label: "Inbox", read: (p) => p.featureFlags?.inbox === true },
 { key: "crm", label: "CRM", read: (p) => p.featureFlags?.crm === true },
 { key: "analytics", label: "Analytics", read: (p) => p.featureFlags?.analytics === true },
  { key: "knowledge", label: "Knowledge base", read: (p) => p.featureFlags?.knowledge === true },
  { key: "marketingImages", label: "Product marketing images", read: (p) => p.featureFlags?.marketingImages === true },
  { key: "marketingVideo", label: "Video ads (Facebook)", read: (p) => p.featureFlags?.marketingVideo === true },
  { key: "campaigns", label: "Campaigns", read: (p) => p.featureFlags?.campaigns === true },
  { key: "webhooks", label: "Webhooks & integrations", read: (p) => p.featureFlags?.webhooks === true },
];

const FEATURE_LABELS = {
  analytics: "Analytics",
  knowledge: "Knowledge base",
  marketingVideo: "Video ads",
  campaigns: "Campaigns",
  webhooks: "Webhooks & integrations",
};

function capLabel(v) {
 const n = Number(v ?? 0);
 if (!n) return "-";
 return n >= UNLIMITED ? "Unlimited" : n.toLocaleString("en-US");
}

export default function Billing() {
 const [interval, setInterval] = useState("MONTHLY");
 const [plans, setPlans] = useState(PLANS);
 const [subscription, setSubscription] = useState(EMPTY_SUBSCRIPTION);
 const [invoices, setInvoices] = useState([]);
  const [usage, setUsage] = useState(EMPTY_USAGE);
  const [credits, setCredits] = useState(EMPTY_CREDITS);
 const [gatewayConfigured, setGatewayConfigured] = useState(false);
 const [loading, setLoading] = useState(true);
 const [busy, setBusy] = useState(false);
 const [quoteLoading, setQuoteLoading] = useState(false);
 const [checkoutPlan, setCheckoutPlan] = useState(null);

 const currentPlan = useMemo(
  () => subscription.plan ?? plans.find((p) => p.name === subscription.planName) ?? plans[0],
  [plans, subscription.plan, subscription.planName]
 );
 const currentRank = currentPlan.sortOrder;

 const price = (p) => (interval === "MONTHLY" ? p.priceMonthly : p.priceYearly);
 const cardPrice = (p) => {
  if (p.name !== subscription.planName) return price(p);
  const locked = interval === "MONTHLY" ? subscription.priceMonthly : subscription.priceYearly;
  return locked ?? price(p);
 };

  const loadBilling = useCallback(async () => {
   const results = await Promise.allSettled([
    api.billing.plans(),
    api.billing.subscription(),
    api.billing.invoices(),
    api.billing.usage(),
    api.billing.credits(),
   ]);
   const [plansRes, subRes, invRes, usageRes, creditsRes] = results;
   if (plansRes.status === "fulfilled") {
    const list = plansRes.value?.data;
    if (Array.isArray(list) && list.length > 0) setPlans(list);
    setGatewayConfigured(Boolean(plansRes.value?.gatewayConfigured));
   }
   if (subRes.status === "fulfilled" && subRes.value?.subscription) {
    setSubscription(subRes.value.subscription);
   }
   if (invRes.status === "fulfilled") {
    setInvoices(Array.isArray(invRes.value?.data) ? invRes.value.data : []);
   }
   if (usageRes.status === "fulfilled" && usageRes.value?.usage) {
    setUsage(usageRes.value.usage);
   }
   if (creditsRes.status === "fulfilled" && creditsRes.value) {
    setCredits({ ...EMPTY_CREDITS, ...creditsRes.value });
   }
   return results.every((r) => r.status === "fulfilled");
  }, []);

 useEffect(() => {
  let cancelled = false;
  (async () => {
   setLoading(true);
   const params = new URLSearchParams(window.location.search);
   const reference = params.get("payment") || params.get("reference");
   if (reference) {
    try {
     const result = await api.billing.confirm(reference);
     if (result?.status === "paid") {
      toast.success("Payment received â€” your plan is active");
     } else if (result?.status === "pending") {
      toast.info("Payment is still processing", { description: "This page will update once Paystack settles it." });
     }
    } catch (error) {
     toast.error(error.message || "We could not confirm that payment");
    }
    params.delete("payment");
    params.delete("reference");
    const query = params.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
   }
   const ok = await loadBilling();
   if (!cancelled) {
    setLoading(false);
    if (!ok) toast.error("Could not load your billing details");
   }
  })();
  return () => {
   cancelled = true;
  };
 }, [loadBilling]);

 const annualSavingLabel = useMemo(() => {
  const paid = plans.filter((p) => p.priceMonthly > 0 && p.priceYearly > 0);
  if (paid.length === 0) return "";
  const pct = paid.map((p) => 1 - p.priceYearly / (p.priceMonthly * 12));
  if (pct.some((v) => v <= 0)) return "";
  return `save ${Math.round((pct.reduce((a, b) => a + b, 0) / pct.length) * 100)}%`;
 }, [plans]);

 const usageRows = useMemo(() => {
  const keys = ["aiMessages", "conversations", "customers", "products", "users", "channels"];
  return keys.map((k) => {
   const limit = currentPlan.limits?.[k] ?? 0;
   const used = usage[k] ?? 0;
   const unlimited = limit >= UNLIMITED;
   const percentUsed = unlimited || !limit ? 0 : Math.min(100, Math.round((used / limit) * 100));
   const label = k === "aiMessages" ? "AI replies (this month)" : k === "users" ? "Team seats" : k === "channels" ? "Connected channels" : k.charAt(0).toUpperCase() + k.slice(1);
   return { key: k, label, limit, used, unlimited, percentUsed, shouldWarn: !unlimited && percentUsed >= 80 };
  });
 }, [currentPlan, usage]);

 const creditUsage = useMemo(() => {
  const limit = credits.allowance ?? 0;
  const used = credits.used ?? 0;
  const unlimited = Boolean(credits.unlimited) || limit >= UNLIMITED;
  const percentUsed = unlimited || !limit ? 0 : Math.min(100, Math.round((used / limit) * 100));
  const last = credits.events?.length ? credits.events[credits.events.length - 1] : null;
  return { limit, used, unlimited, percentUsed, shouldWarn: !unlimited && percentUsed >= 80, last };
 }, [credits]);

  const openCheckout = async (plan, direction) => {
   setQuoteLoading(true);
   try {
    const quote = await api.billing.quote(plan.name, interval);
    setCheckoutPlan({ plan, direction, quote });
   } catch (error) {
    toast.error(error.message || "Could not price that change");
   } finally {
    setQuoteLoading(false);
   }
  };

  const switchPlan = async (plan) => {
   setBusy(true);
   try {
    const result = await api.billing.checkout({
     planId: plan.name,
     interval,
     returnUrl: `${window.location.origin}${window.location.pathname}`,
    });
    if (result?.checkoutUrl) {
     window.location.href = result.checkoutUrl;
     return;
    }
    toast.success(result?.notice || `${plan.displayName} is active`);
    setCheckoutPlan(null);
    await loadBilling();
   } catch (error) {
    toast.error(error.message || "Checkout could not be started");
   } finally {
    setBusy(false);
   }
  };

  const renewSubscription = async () => {
   setBusy(true);
   try {
    const result = await api.billing.renew();
    if (result?.checkoutUrl) {
     window.location.href = result.checkoutUrl;
     return;
    }
    toast.success(result?.notice || "Subscription renewed");
    await loadBilling();
   } catch (error) {
    toast.error(error.message || "Could not renew the subscription");
   } finally {
    setBusy(false);
   }
  };

  const cancelSubscription = async () => {
  setBusy(true);
  try {
   await api.billing.cancel();
   toast.success("Cancellation requested", { description: "Your plan stays active until the end of the period." });
   await loadBilling();
  } catch (error) {
   toast.error(error.message || "Could not cancel the subscription");
  } finally {
   setBusy(false);
  }
 };

 const downloadInvoice = async (invoice) => {
  try {
   const { blob, filename } = await api.billing.downloadInvoice(invoice.id);
   const url = URL.createObjectURL(blob);
   const link = document.createElement("a");
   link.href = url;
   link.download = filename || `${invoice.invoiceNumber}.pdf`;
   document.body.appendChild(link);
   link.click();
   link.remove();
   URL.revokeObjectURL(url);
  } catch (error) {
   toast.error(error.message || "Could not download that invoice");
  }
 };

 return (
  <div className="space-y-6">
   <PageHeader title="Billing" description="Manage your plan, invoices, and usage limits.">
    {loading && <Badge variant="muted">Loadingâ€¦</Badge>}
    {!loading && subscription.isComped && <Badge variant="success">Complimentary</Badge>}
    {!loading && subscription.status === "past_due" && <Badge variant="warning">Payment needed</Badge>}
    {!loading && subscription.cancelAtPeriodEnd && (
     <Badge variant="warning">Cancels {formatDateTime(subscription.currentPeriodEnd)}</Badge>
    )}
    {!loading && subscription.scheduledPlanName && (
     <Badge variant="muted">
      {subscription.scheduledPlanName} starts {formatDateTime(subscription.scheduledEffectiveAt)}
     </Badge>
    )}
   </PageHeader>

   {!loading && subscription.status === "past_due" && (
    <Card className="flex flex-col gap-3 border-warning/40 bg-warning/10 p-5 sm:flex-row sm:items-center">
     <div className="flex-1">
      <p className="font-semibold text-foreground">Payment needed to keep {currentPlan.displayName}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">
       Renew before {formatDateTime(subscription.graceEndsAt)}. After that the workspace moves to Free; your data is kept.
      </p>
     </div>
     <Button onClick={renewSubscription} disabled={busy}>Renew plan</Button>
    </Card>
   )}

   {!loading && subscription.scheduledPlanName && (
    <Card className="border-primary/30 bg-primary/5 p-5">
     <p className="font-semibold text-foreground">Scheduled plan change</p>
     <p className="mt-0.5 text-sm text-muted-foreground">
      Your plan changes to {subscription.scheduledPlanName} on {formatDateTime(subscription.scheduledEffectiveAt)}.
      You keep {currentPlan.displayName} until then, and you are not charged today.
     </p>
    </Card>
   )}

   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard label="Current plan" value={currentPlan.displayName} icon={Crown} sub={subscription.interval === "YEARLY" ? "Billed yearly" : subscription.isComped ? "Complimentary access" : "Billed monthly"} delay={0} />
     <StatCard label="AI credits" value={credits.unlimited ? "Unlimited" : <AnimatedNumber value={credits.remaining ?? 0} format={(n) => formatNumber(n)} />} icon={Coins} sub={credits.unlimited ? "No limit" : `${formatNumber(credits.used ?? 0)} of ${formatNumber(credits.allowance ?? 0)} used`} delay={1} />
    <StatCard label="Team seats" value={<AnimatedNumber value={usage.users ?? 1} />} icon={Users} sub={capLabel(currentPlan.limits?.users)} delay={2} />
    <StatCard label="Invoices" value={<AnimatedNumber value={invoices.length} />} icon={FileText} sub="On record" delay={3} />
   </div>

   <Card className="flex flex-col gap-4 border-primary/30 bg-primary/5 p-5 sm:flex-row sm:items-center">
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
     <Crown className="h-6 w-6" />
    </div>
    <div className="flex-1">
     <div className="flex flex-wrap items-center gap-2">
      <h2 className="text-lg font-bold text-foreground">{currentPlan.displayName}</h2>
      <Badge>{subscription.status}</Badge>
      <Badge variant="muted">{interval === "MONTHLY" ? "Monthly" : "Yearly"}</Badge>
      {subscription.isComped && <Badge variant="success">No payment</Badge>}
     </div>
     <p className="mt-0.5 text-sm text-muted-foreground">
      {subscription.status === "past_due"
       ? `Your renewal is due. Paid features stay available until ${formatDateTime(subscription.graceEndsAt)}.`
       : subscription.cancelAtPeriodEnd
        ? "Cancellation requested. Your plan stays active until the end of the period, then moves to Free."
        : subscription.isComped
         ? `Your ${currentPlan.displayName} access was granted by the platform team and does not renew automatically.`
         : `Your ${currentPlan.displayName} caps apply now and reset at the start of each billing period.`}
     </p>
    </div>
    <Button
     variant="outline"
     className={subscription.status === "past_due" ? "" : "text-destructive"}
     onClick={subscription.status === "past_due" ? renewSubscription : cancelSubscription}
     disabled={busy || subscription.isComped || (subscription.status !== "past_due" && (subscription.cancelAtPeriodEnd || subscription.priceMonthly === 0))}
    >
     {subscription.isComped
      ? "Managed by platform"
      : subscription.status === "past_due"
       ? "Renew plan"
       : subscription.cancelAtPeriodEnd
        ? "Cancellation scheduled"
        : "Cancel subscription"}
    </Button>
   </Card>

   <div className="space-y-2" id="plans">
    <div className="flex flex-wrap items-center justify-between gap-2">
     <h3 className="font-semibold text-foreground">Choose a plan</h3>
     <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
      {["MONTHLY", "YEARLY"].map((it) => (
       <button
        key={it}
        type="button"
        onClick={() => setInterval(it)}
        className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${interval === it ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
       >
        {it === "MONTHLY" ? "Monthly" : "Yearly"}
        {it === "YEARLY" && annualSavingLabel ? ` Â· ${annualSavingLabel}` : ""}
       </button>
      ))}
     </div>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
     {plans.map((p) => {
      const isCurrent = p.name === currentPlan.name;
      const isCustom = Boolean(p.customPrice);
      const isUpgrade = !isCurrent && p.sortOrder > currentRank;
      const isDowngrade = !isCurrent && p.sortOrder < currentRank;
      const intervalChange = isCurrent && p.name !== "free" && interval !== subscription.interval;
      const currentAction = isCurrent && p.name !== "free" && (intervalChange || subscription.cancelAtPeriodEnd || subscription.scheduledPlanName);
      const cta = isCurrent
       ? currentAction
         ? intervalChange
           ? `Switch to ${interval === "MONTHLY" ? "monthly" : "yearly"} billing`
           : subscription.scheduledPlanName
             ? "Cancel scheduled change"
             : "Keep current plan"
         : "Current plan"
       : isCustom
         ? "Contact sales"
         : isDowngrade
           ? `Downgrade to ${p.displayName}`
           : isUpgrade
             ? `Upgrade to ${p.displayName}`
             : `Switch to ${p.displayName}`;
      return (
       <Card key={p.id} className={`relative flex min-w-0 flex-col gap-4 p-6 ${isCurrent ? "border-primary/50" : ""}`}>
        {p.name === "growth" && !isCurrent && (
         <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
          <Sparkles className="h-3 w-3" /> Popular
         </span>
        )}
        {isCurrent && (
         <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-0.5 text-[11px] font-semibold text-success-foreground">
          <Check className="h-3 w-3" /> Current
         </span>
        )}
        <div className="min-w-0">
         {p.positioning?.headline && (
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">{p.positioning.headline}</p>
         )}
         <h3 className="mt-1 text-lg font-bold text-foreground">{p.displayName}</h3>
         <p className="mt-0.5 text-pretty text-xs leading-relaxed text-muted-foreground">{p.description}</p>
        </div>
        <div className="flex min-w-0 flex-wrap items-baseline gap-1">
         <span className="text-3xl font-extrabold text-foreground">{isCustom ? "Custom" : formatMoney(cardPrice(p), p.currency)}</span>
         {!isCustom && <span className="text-sm text-muted-foreground">/{interval === "MONTHLY" ? "mo" : "yr"}</span>}
         {!isCustom && interval === "YEARLY" && Number(p.priceMonthly) > 0 && (
          <span className="text-xs text-muted-foreground">= {formatMoney(p.priceMonthly, p.currency)}/mo</span>
         )}
        </div>
        <ul className="flex-1 space-y-2">
         {p.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-foreground">
           <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> <span className="min-w-0 break-words text-pretty leading-relaxed">{f}</span>
          </li>
         ))}
        </ul>
        <Button
         variant={isCurrent && !currentAction ? "outline" : isUpgrade || currentAction ? "primary" : "secondary"}
         disabled={(isCurrent && !currentAction) || quoteLoading}
         onClick={() => {
          if (isCustom && !isCurrent) {
           window.location.href = "mailto:sales@AILegal.ai?subject=AILegal%20Enterprise%20enquiry";
           return;
          }
          openCheckout(p, isDowngrade || intervalChange ? "downgrade" : "upgrade");
         }}
        >
         {cta}
        </Button>
       </Card>
      );
     })}
    </div>
   </div>

   <Card className="p-5">
    <h3 className="mb-3 font-semibold text-foreground">Compare plans</h3>
    <div className="-mx-1 overflow-x-auto px-1">
     <table className="w-full min-w-[560px] border-collapse text-sm">
      <thead>
       <tr className="border-b border-border">
        <th scope="col" className="py-2 pr-3 text-left font-medium text-muted-foreground">Feature</th>
        {plans.map((p) => (
         <th key={p.id} scope="col" className={`px-3 py-2 text-right font-semibold ${p.name === currentPlan.name ? "text-primary" : "text-foreground"}`}>
          {p.displayName}
         </th>
        ))}
       </tr>
      </thead>
      <tbody>
       {COMPARISON_ROWS.map((row) => (
        <tr key={row.key} className="border-b border-border/60 last:border-0">
         <th scope="row" className="py-2 pr-3 text-left font-normal text-muted-foreground">{row.label}</th>
         {plans.map((p) => {
          const cell = row.read(p);
          return (
           <td key={p.id} className={`px-3 py-2 text-right tabular-nums ${p.name === currentPlan.name ? "bg-primary/5 font-medium" : ""}`}>
            {cell === true ? (
             <Check className="ml-auto h-4 w-4 text-primary" aria-label="Included" />
            ) : cell === false ? (
             <Minus className="ml-auto h-4 w-4 text-muted-foreground/40" aria-label="Not included" />
            ) : (
             <span className="text-muted-foreground">{cell}</span>
            )}
           </td>
          );
         })}
        </tr>
       ))}
      </tbody>
     </table>
    </div>
   </Card>

   <div className="grid gap-4 xl:grid-cols-2">
    <Card className="p-5">
     <h3 className="mb-3 font-semibold text-foreground">Usage</h3>
     <div className="space-y-3">
      <div className="rounded-lg border border-border bg-muted/30 p-3">
       <div className="mb-1 flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-1.5 font-medium text-foreground">
         <Coins className="h-4 w-4 text-primary" aria-hidden="true" />
         AI credits (this month)
        </span>
        <span className="font-medium text-foreground">
         {creditUsage.unlimited ? "No limit" : `${formatNumber(creditUsage.used)} / ${formatNumber(creditUsage.limit)}`}
        </span>
       </div>
       {!creditUsage.unlimited && (
        <div className="h-2 w-full rounded-full bg-muted">
         <div
          className={`h-full rounded-full ${creditUsage.percentUsed >= 90 ? "bg-destructive" : creditUsage.percentUsed >= 70 ? "bg-warning" : "bg-primary"}`}
          style={{ width: `${creditUsage.percentUsed}%` }}
         />
        </div>
       )}
       <p className="mt-1.5 text-xs text-muted-foreground">
        {creditUsage.unlimited
         ? "Your plan has unlimited AI credits."
         : `${formatNumber(credits.remaining ?? 0)} credits left`}
        {credits.resetsAt ? ` Â· resets ${formatDateTime(credits.resetsAt)}` : ""}
        {creditUsage.last?.totalTokens
         ? ` Â· last reply used ${formatNumber(creditUsage.last.totalTokens)} tokens (${formatNumber(creditUsage.last.credits)} credit${
            creditUsage.last.credits === 1 ? "" : "s"
           })`
         : ""}
       </p>
       {creditUsage.shouldWarn && (
        <p className="mt-1.5 text-xs text-warning">
         You&apos;re close to your AI credit limit â€” upgrade or wait for the next period to avoid a slowdown.
        </p>
       )}
      </div>
      {usageRows.map((r) => {
       const pct = r.percentUsed ?? 0;
       return (
        <div key={r.key}>
         <div className="mb-1 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">{r.label}</span>
          <span className="font-medium text-foreground">{r.unlimited ? "No limit" : `${formatNumber(r.used)} / ${formatNumber(r.limit)}`}</span>
         </div>
         {!r.unlimited && (
          <div className="h-2 w-full rounded-full bg-muted">
           <div className={`h-full rounded-full ${pct >= 90 ? "bg-destructive" : pct >= 70 ? "bg-warning" : "bg-primary"}`} style={{ width: `${pct}%` }} />
          </div>
         )}
         {r.shouldWarn && (
          <p className="mt-1.5 text-xs text-muted-foreground">
           You&apos;re approaching your {r.label.toLowerCase()} limit â€” {formatNumber(r.limit - r.used)} left.
          </p>
         )}
        </div>
       );
      })}
      <p className="pt-1 text-xs text-muted-foreground">
       Conversations, customers and orders are never blocked â€” we alert you, but never stop you taking sales. Products,
       team seats and connected channels stop accepting new additions at the limit; everything you already have keeps working.
      </p>
     </div>
    </Card>

    <Card className="p-5">
     <h3 className="mb-3 font-semibold text-foreground">Invoices</h3>
     {invoices.length === 0 ? (
      <EmptyState icon={FileText} title="No invoices yet" />
     ) : (
      <div className="space-y-2">
       {invoices.map((inv) => (
        <div key={inv.id} className="flex items-center justify-between rounded-lg border border-border p-3">
         <div>
          <p className="text-sm font-medium text-foreground">{inv.description ?? inv.invoiceNumber}</p>
          <p className="text-xs text-muted-foreground">{inv.invoiceNumber} Â· {formatDateTime(inv.createdAt)}</p>
         </div>
         <div className="flex items-center gap-3">
          <Badge variant={inv.status === "PAID" ? "success" : inv.status === "PENDING" ? "warning" : "muted"}>{inv.status}</Badge>
          <span className="text-sm font-semibold text-foreground">{formatMoney(inv.amount, inv.currency)}</span>
          <Button
           variant="ghost"
           size="sm"
           className="text-muted-foreground"
           aria-label={`Download invoice ${inv.invoiceNumber}`}
           onClick={() => downloadInvoice(inv)}
          >
           <Download className="h-4 w-4" />
          </Button>
         </div>
        </div>
       ))}
      </div>
     )}
    </Card>
   </div>

    {checkoutPlan && (
     <CheckoutDialog
      plan={checkoutPlan.plan}
      direction={checkoutPlan.direction}
      currentPlan={currentPlan}
      interval={interval}
      busy={busy}
      quote={checkoutPlan.quote}
      gatewayConfigured={gatewayConfigured}
      onConfirm={() => switchPlan(checkoutPlan.plan)}
      onClose={() => setCheckoutPlan(null)}
     />
    )}
  </div>
 );
}

function planChanges(from, to) {
 if (!from || !to) return [];
 const cap = (v) => (Number(v) >= UNLIMITED ? "Unlimited" : String(v));
 const out = [];
 for (const [key, label] of [["aiMessages", "AI messages / month"], ["channels", "Connected channels"], ["users", "Team seats"]]) {
  const a = Number(from.limits?.[key] ?? 0);
  const b = Number(to.limits?.[key] ?? 0);
  if (a !== b) out.push({ label, from: cap(a), to: cap(b), lost: b < a });
 }
 for (const key of ["analytics", "knowledge", "marketingVideo", "campaigns", "webhooks"]) {
  if (from.featureFlags?.[key] === true && to.featureFlags?.[key] !== true) {
   out.push({ label: FEATURE_LABELS[key] ?? key, from: "Included", to: "Not included", lost: true });
  }
 }
 return out;
}

function CheckoutDialog({ plan, direction, currentPlan, interval, busy, quote, gatewayConfigured, onConfirm, onClose }) {
 const fullAmount = interval === "MONTHLY" ? plan.priceMonthly : plan.priceYearly;
 const amount = quote?.amount ?? fullAmount;
 const credit = quote?.credit ?? 0;
 const scheduled = Boolean(quote?.scheduled);
 const reactivate = quote?.changeType === "reactivate";
 const isDowngrade = direction === "downgrade";
 const changes = isDowngrade ? planChanges(currentPlan, plan) : [];
 const needsPayment = amount > 0 && !scheduled;

 return (
  <Dialog
   open
   onClose={onClose}
   title={reactivate ? `Keep ${plan.displayName}` : scheduled ? `Schedule ${plan.displayName}` : isDowngrade ? `Downgrade to ${plan.displayName}` : `Switch to ${plan.displayName}`}
   description={`Billed ${interval === "MONTHLY" ? "monthly" : "yearly"}`}
  >
   <div className="space-y-4">
    <div className="rounded-lg bg-muted/50 p-4">
     <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{plan.displayName} ({interval === "MONTHLY" ? "Monthly" : "Yearly"})</span>
      <span className="font-semibold text-foreground">{formatMoney(amount, plan.currency)}</span>
     </div>
     {credit > 0 && (
      <p className="mt-1 text-xs text-muted-foreground">
       Includes a {formatMoney(credit, quote?.currency || plan.currency)} credit for the unused part of your current plan.
      </p>
     )}
     <p className="mt-2 text-xs text-muted-foreground">
      {reactivate
       ? "Your cancellation and any scheduled plan change will be undone. Your current plan continues and is not charged today."
       : scheduled
       ? `This change takes effect on ${formatDateTime(quote?.effectiveAt)}. You keep your current plan until then and are not charged today.`
       : needsPayment
        ? gatewayConfigured
         ? "You will be redirected to Paystack to pay securely with card or bank. Your plan activates as soon as the payment clears."
         : "Payments are not available right now, so paid plans cannot be activated from here."
        : "This change takes effect immediately with no payment."}
     </p>
    </div>

    {isDowngrade && changes.length > 0 && (
     <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
      <p className="font-medium text-warning">What changes</p>
      <dl className="mt-2 space-y-1.5">
       {changes.map((c) => (
        <div key={c.label} className="flex flex-wrap items-baseline justify-between gap-2">
         <dt className="text-muted-foreground">{c.label}</dt>
         <dd className="flex items-center gap-1.5 font-medium">
          <span className="text-muted-foreground line-through">{c.from}</span>
          <ArrowRight className="h-3 w-3 text-muted-foreground" />
          <span className={c.lost ? "text-warning" : "text-foreground"}>{c.to}</span>
         </dd>
        </div>
       ))}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">
       Nothing is deleted: your conversations, customers, products and orders stay exactly as they are. If you end up over
       a new cap, what you already have keeps working and only new additions are refused.
      </p>
     </div>
    )}

    <div className="flex justify-end gap-2 pt-1">
     <Button variant="ghost" onClick={onClose} disabled={busy}>
      Cancel
     </Button>
      <Button className="gap-1.5" onClick={onConfirm} disabled={busy || (needsPayment && !gatewayConfigured)}>
       {!needsPayment ? <RefreshCw className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
       {busy
        ? "Startingâ€¦"
        : reactivate
         ? "Keep plan"
         : scheduled
          ? "Schedule change"
          : needsPayment
          ? `Pay ${formatMoney(amount, plan.currency)} with Paystack`
          : `Switch to ${plan.displayName}`}
      </Button>
    </div>
   </div>
  </Dialog>
 );
}

