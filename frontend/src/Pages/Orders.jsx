import { useEffect, useMemo, useState } from "react";
import {
  ShoppingBag,
  Plus,
  Banknote,
  Hourglass,
  Wallet,
  Search,
  Ban,
  Package,
  Bike,
  Phone,
  Mail,
  MapPin,
  FileText,
  MessageCircle,
  X,
  CreditCard,
  Smartphone,
  Link2,
  Copy,
  Loader2,
  Trash2,
} from "lucide-react";

import { useOrders } from "../hooks/useOrders";
import { useSettings } from "../hooks/useSettings";
import { useCustomers } from "../hooks/useCustomers";
import { useProducts } from "../hooks/useProducts";
import { useLocalCollection } from "../hooks/useLocalCollection";
import { formatDateTime, formatMoney } from "../utils/format";
import { api } from "../service/api";
import { asItems, orderTotal, seedOrders } from "../utils/orders";
import { seedRiders } from "../utils/riders";
import { isShowcaseAccount, showcaseSeed, storageKey } from "../utils/workspace";

import {
  Button,
  Input,
  Label,
  Select,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  Dialog,
  StatCard,
  AnimatedNumber,
  Avatar,
  SocialIcon,
  EmptyState,
  ErrorState,
  PageHeader,
  toast,
} from "../Components/ui";

/* =========================================================
   HELPERS
======================================================== */

const STATUS_OPTIONS = [
  { value: "Pending", label: "Pending" },
  { value: "Processing", label: "Processing" },
  { value: "Shipped", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Completed", label: "Completed" },
  { value: "Cancelled", label: "Cancelled" },
];

const PAYMENT_OPTIONS = [
  { value: "Unpaid", label: "Unpaid" },
  { value: "AWAITING_CONFIRMATION", label: "Awaiting confirmation" },
  { value: "Paid", label: "Paid" },
  { value: "Refunded", label: "Refunded" },
  { value: "Failed", label: "Failed" },
];

const CHANNEL_VARIANTS = {
  whatsapp: "whatsapp",
  instagram: "instagram",
  facebook: "facebook",
  telegram: "telegram",
  website: "website",
};

const orderItemCount = (order) =>
  asItems(order).reduce((sum, item) => sum + item.quantity, 0);

const orderNumber = (order) => order?.orderNumber || order?.id || "—";
const orderDate = (order) => order?.date ?? order?.createdAt ?? null;
const paymentOf = (order) => order?.paymentStatus || "Unpaid";
const itemVariant = (item) =>
  [
    item.size ? `Size: ${item.size}` : "",
    item.color ? `Colour: ${item.color}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

/* =========================================================
   MODAL SHELL
======================================================== */

const Modal = ({ icon, title, description, onClose, children, footer }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
    <Card className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden">
      <CardHeader className="shrink-0 border-b border-border pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {icon}
              </div>
            )}

            <div className="min-w-0">
              <CardTitle>{title}</CardTitle>
              {description && (
                <CardDescription className="mt-1 text-xs">
                  {description}
                </CardDescription>
              )}
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={17} />
          </Button>
        </div>
      </CardHeader>

      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

      {footer && (
        <div className="shrink-0 border-t border-border bg-muted/50 px-4 py-3 sm:px-6">
          {footer}
        </div>
      )}
    </Card>
  </div>
);

/* =========================================================
   ORDERS PAGE
======================================================== */

const Orders = () => {
  const {
    orders: backendOrders = [],
    loading,
    error,
    refetch,
    createOrder,
    updateOrder,
  } = useOrders();

  const demo = useLocalCollection("orders", seedOrders);
  const canClearDemoOrders = isShowcaseAccount();

  /* Showcase accounts may use the seeded demo list when the server has no
     orders. A real seller's empty workspace must stay empty: writing local
     orders would look saved and then disappear on another device. */
  const usingDemo =
    isShowcaseAccount() && !loading && !error && backendOrders.length === 0;
  const orders = usingDemo ? demo.items : backendOrders;

  const { settings } = useSettings();
  const currency = settings?.general?.currency || "GHS";

  const { customers = [] } = useCustomers();
  const { products = [] } = useProducts();

  /* The assignment roster. The backend registry (settings.general.riders) is
     authoritative and is what the agent dispatches with; when a business has
     none registered there yet, fall back to the riders added on the Delivery
     riders page so the column still offers names to pick. Inactive riders are
     excluded — picking someone who has left the store means nobody delivers. */
  const riderRoster = useMemo(() => {
    const active = (list) => (list || []).filter((r) => r && r.isActive !== false);
    const fromSettings = active(settings?.general?.riders);
    if (fromSettings.length) return fromSettings;
    try {
      const raw = window.localStorage.getItem(storageKey("riders"));
      if (raw) return active(JSON.parse(raw));
    } catch (err) {
      console.warn("Failed to read local riders:", err);
    }
    return active(showcaseSeed(seedRiders));
  }, [settings?.general?.riders]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showClearDemo, setShowClearDemo] = useState(false);
  const [clearDemoBusy, setClearDemoBusy] = useState(false);
  const [viewing, setViewing] = useState(null);

  /* Payment collection panel (live backend only): attempts + notices for the
     open order, reloaded whenever a different order is viewed. */
  const [payMeta, setPayMeta] = useState(null);
  const [payBusy, setPayBusy] = useState("");
  const [payError, setPayError] = useState("");
  const [payNotice, setPayNotice] = useState("");
  const [momoRequest, setMomoRequest] = useState(null);
  const [openClaims, setOpenClaims] = useState([]);
  const [claimsRefreshKey, setClaimsRefreshKey] = useState(0);

  const emptyDraft = {
    customerId: "",
    lines: [{ productId: "", quantity: 1 }],
    shippingFee: 0,
  };
  const [draft, setDraft] = useState(emptyDraft);

  /* =======================================================
     FILTER
  ======================================================= */

  const filteredOrders = useMemo(() => {
    const term = search.toLowerCase().trim();

    return orders.filter((order) => {
      const id = String(orderNumber(order)).toLowerCase();
      const customer = (order.customerName || "").toLowerCase();
      const items = asItems(order)
        .map((item) => item.name)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !term ||
        id.includes(term) ||
        customer.includes(term) ||
        items.includes(term);

      const matchesStatus =
        !statusFilter || order.status === statusFilter;

      const matchesPayment =
        !paymentFilter || paymentOf(order) === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  /* =======================================================
     STATS
  ======================================================= */

  const activeOrders = orders.filter(
    (order) => order.status !== "Cancelled"
  );

  const orderValue = activeOrders.reduce(
    (sum, order) => sum + orderTotal(order),
    0
  );

  const pendingCount = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const collected = activeOrders
    .filter((order) => paymentOf(order) === "Paid")
    .reduce((sum, order) => sum + orderTotal(order), 0);

  const testCount = orders.filter((order) => order.isTest).length;

  /* =======================================================
     ACTIONS
  ======================================================= */

  const patchLocal = (id, patch) => {
    demo.update(id, patch);
    setViewing((current) =>
      current && current.id === id ? { ...current, ...patch } : current
    );
  };

  const handleStatusChange = async (order, nextStatus) => {
    if (!nextStatus || nextStatus === order.status) return;
    if (usingDemo) {
      patchLocal(order.id, { status: nextStatus });
      return;
    }
    try {
      const updated = await updateOrder(order.id, {
        status: nextStatus,
      });
      setViewing((current) =>
        current && current.id === order.id ? updated : current
      );
    } catch (err) {
      console.error("Failed to update order:", err);
      toast.error(err.message || "Could not update this order.");
    }
  };

  const handleCancel = async (order) => {
    if (order.status === "Cancelled") return;
    if (usingDemo) {
      patchLocal(order.id, { status: "Cancelled" });
      return;
    }
    try {
      const updated = await updateOrder(order.id, {
        status: "Cancelled",
      });
      setViewing((current) =>
        current && current.id === order.id ? updated : current
      );
    } catch (err) {
      console.error("Failed to cancel order:", err);
      toast.error(err.message || "Could not cancel this order.");
    }
  };

  const handlePaymentChange = async (order, nextPayment) => {
    if (!nextPayment || nextPayment === paymentOf(order)) return;
    if (usingDemo) {
      patchLocal(order.id, { paymentStatus: nextPayment });
      return;
    }
    try {
      const updated = await updateOrder(order.id, {
        paymentStatus: nextPayment,
      });
      setViewing((current) =>
        current && current.id === order.id ? updated : current
      );
    } catch (err) {
      console.error("Failed to update payment:", err);
      toast.error(err.message || "Could not update payment for this order.");
    }
  };

  const handleRiderChange = async (order, riderId) => {
    if (!riderId || riderId === (order.riderId || "")) return;
    const rider = riderRoster.find((r) => String(r.id) === String(riderId));
    const patch = {
      riderId: String(riderId),
      riderName: rider?.name || "",
      riderPhone: rider?.phone || "",
      riderPlate: rider?.plate || "",
    };
    if (usingDemo) {
      patchLocal(order.id, patch);
      return;
    }
    try {
      const updated = await updateOrder(order.id, patch);
      setViewing((current) =>
        current && current.id === order.id ? updated : current
      );
    } catch (err) {
      console.error("Failed to assign rider:", err);
      toast.error(err.message || "Could not assign this rider.");
    }
  };

  /* ---- Payment collection (live backend /pay actions) ------------------ */
  const refreshPayMeta = async (orderId) => {
    try {
      const data = await api.payments.attempts(orderId);
      setPayMeta(data);
    } catch (err) {
      console.warn("Failed to refresh payment attempts:", err);
    }
  };

  const viewingId = viewing?.id || null;
  useEffect(() => {
    if (!viewingId || usingDemo) return undefined;
    let alive = true;
    (async () => {
      try {
        const data = await api.payments.attempts(viewingId);
        if (!alive) return;
        setPayMeta(data);
        setMomoRequest(null);
        setPayError("");
        setPayNotice("");
      } catch (err) {
        console.warn("Failed to load payment attempts:", err);
      }
    })();
    return () => {
      alive = false;
    };
  }, [viewingId, usingDemo]);

  const visibleOpenClaims = usingDemo ? [] : openClaims;

  useEffect(() => {
    if (usingDemo) return undefined;
    let alive = true;
    api.payments
      .outstanding()
      .then((data) => {
        if (alive) setOpenClaims(data?.claims || []);
      })
      .catch((err) => {
        console.warn("Failed to load open Mobile Money claims:", err);
      });
    return () => {
      alive = false;
    };
  }, [usingDemo, claimsRefreshKey]);

  const handleCharge = async (order, provider) => {
    if (payBusy) return;
    setPayBusy(provider);
    setPayError("");
    setPayNotice("");
    try {
      const result = await api.payments.charge(order.id, { provider });
      if (result?.checkoutUrl) {
        window.open(result.checkoutUrl, "_blank", "noopener,noreferrer");
        setPayNotice(
          "Checkout opened in a new tab — send the customer there to pay."
        );
      } else {
        setPayNotice(
          result?.instructions?.steps?.[0] ||
            result?.note ||
            "Payment request created for this order."
        );
      }
      await refreshPayMeta(order.id);
    } catch (err) {
      setPayError(err.message || "Could not start this payment.");
    } finally {
      setPayBusy("");
    }
  };

  const handleDemoMtnTest = async (order) => {
    if (payBusy) return;
    setPayBusy("mtn_test");
    setPayError("");
    setPayNotice("");
    try {
      const result = await api.payments.mtnSandboxTest({
        amount: orderTotal(order),
        currency,
      });
      setPayNotice(
        result?.note ||
          "MTN sandbox test prompt sent. Approve it on the test number."
      );
    } catch (err) {
      setPayError(err.message || "Could not send the MTN sandbox test.");
    } finally {
      setPayBusy("");
    }
  };

  const handleDemoPaystackTest = async (order) => {
    if (payBusy) return;
    setPayBusy("paystack_test");
    setPayError("");
    setPayNotice("");
    try {
      const result = await api.payments.paystackSandboxTest({
        amount: orderTotal(order),
        currency,
      });
      if (result?.checkoutUrl) {
        window.open(result.checkoutUrl, "_blank", "noopener,noreferrer");
        setPayNotice(
          result.note ||
            "Paystack test checkout opened in a new tab."
        );
      } else {
        setPayError("Paystack did not return a checkout link.");
      }
    } catch (err) {
      setPayError(err.message || "Could not create the Paystack test link.");
    } finally {
      setPayBusy("");
    }
  };

  const handleRequestMomoLink = async (order) => {
    if (payBusy) return;
    setPayBusy("link");
    setPayError("");
    setPayNotice("");
    try {
      const result = await api.payments.requestMomo(order.id, {});
      setMomoRequest({
        url: result?.publicUrl || null,
        instructions: result?.instructions || null,
      });
      setPayNotice(
        result?.reused
          ? "An open Mobile Money request already exists for this order."
          : "Mobile Money request created."
      );
      await refreshPayMeta(order.id);
      const updated = await api.orders.get(order.id);
      setViewing(updated);
      setClaimsRefreshKey((n) => n + 1);
      refetch();
    } catch (err) {
      setPayError(err.message || "Could not create a Mobile Money request.");
    } finally {
      setPayBusy("");
    }
  };

  const handleConfirmMomo = async (order) => {
    if (payBusy) return;
    setPayBusy("momo_confirm");
    setPayError("");
    setPayNotice("");
    try {
      const result = await api.payments.confirmMomo(order.id, {});
      setPayNotice(
        result?.outcome === "already_paid"
          ? "This order was already marked paid."
          : "Mobile Money payment confirmed. The order is now paid."
      );
      await refreshPayMeta(order.id);
      const updated = await api.orders.get(order.id);
      setViewing(updated);
      setClaimsRefreshKey((n) => n + 1);
      refetch();
    } catch (err) {
      setPayError(
        err.message || "Could not confirm this Mobile Money payment."
      );
    } finally {
      setPayBusy("");
    }
  };

  const handleRejectMomo = async (order, reason) => {
    if (payBusy || !reason) return;
    setPayBusy("momo_reject");
    setPayError("");
    setPayNotice("");
    try {
      await api.payments.rejectMomo(order.id, { reason });
      setPayNotice(
        "Marked as not received. The order is back to Unpaid and the claim is closed."
      );
      await refreshPayMeta(order.id);
      const updated = await api.orders.get(order.id);
      setViewing(updated);
      setClaimsRefreshKey((n) => n + 1);
      refetch();
    } catch (err) {
      setPayError(
        err.message || "Could not reject this Mobile Money payment."
      );
    } finally {
      setPayBusy("");
    }
  };

  const openClaimOrder = async (claim) => {
    const existing = orders.find(
      (order) => String(order.id) === String(claim.orderId)
    );
    if (existing) {
      setViewing(existing);
      return;
    }
    try {
      const order = await api.orders.get(claim.orderId);
      setViewing(order);
    } catch (err) {
      toast.error(err.message || "Could not open that order.");
    }
  };

  const handleCreateOrder = async () => {
    const lines = draft.lines.filter((line) => line.productId);
    if (!draft.customerId || lines.length === 0) return;

    const customerName =
      (customers.find((c) => c.id === draft.customerId) || {}).name || "";

    const items = lines.map((line) => {
      const product = products.find((p) => p.id === line.productId) || {};
      const quantity = Math.max(1, Number(line.quantity) || 1);
      return {
        productId: line.productId,
        name: product.name || "Item",
        quantity,
        price: Number(product.price) || 0,
      };
    });

    const shippingFee = Math.max(0, Number(draft.shippingFee) || 0);
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    if (usingDemo) {
      demo.add({
        orderNumber: `SO-${Date.now()}`,
        customerName,
        items: items.map(({ name, quantity, price }) => ({
          name,
          quantity,
          price,
        })),
        shippingFee,
        status: "Pending",
        paymentStatus: "Unpaid",
        source: "Manual",
        date: new Date().toISOString(),
      });
      setShowCreateModal(false);
      setDraft(emptyDraft);
      return;
    }

    try {
      /* The backend's OrderCreate only holds one product, so a multi-line
         order is folded into one line: every product name joined and the
         grand total as the price. The full `items` list still rides along
         for demo/localStorage use and for a future multi-item backend. */
      await createOrder({
        customerId: draft.customerId,
        customerName,
        productId: items[0].productId,
        productName: items.map((item) => item.name).join(" + "),
        price: subtotal + shippingFee,
        quantity: 1,
        items,
        shippingFee,
      });

      setShowCreateModal(false);
      setDraft(emptyDraft);
    } catch (err) {
      console.error("Failed to create order:", err);
      toast.error(err.message || "Could not save this order. Your draft is still here.");
    }
  };

  const handleClearDemoOrders = async () => {
    if (clearDemoBusy) return;
    setClearDemoBusy(true);
    try {
      const result = await api.orders.clearDemo();
      /* Clear the browser fallback too, otherwise an empty backend would
         immediately show the seeded sample orders again. */
      demo.setItems([]);
      setViewing(null);
      await refetch();
      toast.success(
        `Cleared ${result?.deleted ?? 0} demo order${
          result?.deleted === 1 ? "" : "s"
        }.`
      );
      setShowClearDemo(false);
    } catch (err) {
      console.error("Failed to clear demo orders:", err);
      toast.error(err.message || "Could not clear the demo orders.");
    } finally {
      setClearDemoBusy(false);
    }
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        description="Orders placed from chats, the web and manual entry."
      >
        {canClearDemoOrders && (
          <Button
            variant="outline"
            onClick={() => setShowClearDemo(true)}
            disabled={loading || clearDemoBusy || orders.length === 0}
          >
            <Trash2 className="h-4 w-4" /> Clear demo orders
          </Button>
        )}
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="h-4 w-4" /> New order
        </Button>
      </PageHeader>

      {/* ===================================================
          STATS
      =================================================== */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Order value"
          value={
            <AnimatedNumber
              value={orderValue}
              format={(n) => formatMoney(n, currency)}
            />
          }
          icon={Banknote}
          sub={
            testCount > 0
              ? `Excluding ${testCount} test order${testCount === 1 ? "" : "s"}`
              : "Excluding cancellations"
          }
          delay={0}
        />
        <StatCard
          label="Orders"
          value={<AnimatedNumber value={orders.length} />}
          icon={ShoppingBag}
          sub="In view"
          delay={1}
        />
        <StatCard
          label="Pending"
          value={<AnimatedNumber value={pendingCount} />}
          icon={Hourglass}
          sub="Awaiting confirmation"
          delay={2}
        />
        <StatCard
          label="Collected"
          value={
            <AnimatedNumber
              value={collected}
              format={(n) => formatMoney(n, currency)}
            />
          }
          icon={Wallet}
          sub="Paid orders"
          delay={3}
        />
      </div>

      {visibleOpenClaims.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Mobile Money claims need review
              </p>
              <p className="text-xs text-muted-foreground">
                {visibleOpenClaims.length} customer claim
                {visibleOpenClaims.length === 1 ? "" : "s"} waiting for
                confirmation.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {visibleOpenClaims.slice(0, 4).map((claim) => (
                <Button
                  key={claim.id}
                  size="sm"
                  variant="outline"
                  onClick={() => openClaimOrder(claim)}
                >
                  {claim.orderNumber || "Order"} ·{" "}
                  {formatMoney(
                    Number(claim.amount) || 0,
                    claim.currency || currency
                  )}
                </Button>
              ))}
              {visibleOpenClaims.length > 4 && (
                <span className="self-center text-xs text-muted-foreground">
                  +{visibleOpenClaims.length - 4} more
                </span>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ===================================================
          FILTERS
      =================================================== */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order #..."
            aria-label="Search orders"
            className="w-56 pl-9"
          />
        </div>

        <div className="w-40">
          <Select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            options={[
              { value: "", label: "All statuses" },
              ...STATUS_OPTIONS,
            ]}
            aria-label="Filter orders by status"
          />
        </div>

        <div className="w-40">
          <Select
            value={paymentFilter}
            onChange={(event) =>
              setPaymentFilter(event.target.value)
            }
            options={[
              { value: "", label: "All payments" },
              ...PAYMENT_OPTIONS,
            ]}
            aria-label="Filter orders by payment status"
          />
        </div>
      </div>

      {/* ===================================================
          CONTENT
      =================================================== */}
      {error ? (
        <ErrorState
          title="Failed to load orders"
          description={error}
          onRetry={refetch}
        />
      ) : loading ? (
        <Card className="p-6">
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-4"
              >
                <div className="h-8 w-24 animate-pulse rounded bg-muted" />
                <div className="h-8 flex-1 animate-pulse rounded bg-muted" />
                <div className="h-8 w-20 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </Card>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          description="Create an order with the button above, or one will appear here when a customer checks out."
          action={
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4" /> New order
            </Button>
          }
        />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No orders found"
          description="Try a different search term or status filter."
        />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            {/* `w-max min-w-full` sizes every column to its content with a floor
                at the card's width, so a long order number or a two-line rider
                cell widens the table instead of squeezing its neighbours. */}
            <table className="w-max min-w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Order
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Customer
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Items
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">
                    Total
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Status
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Payment
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Rider
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Source
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">
                    Date
                  </th>
                  <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => {
                  const items = asItems(order);
                  const source = String(order.source || "Manual");
                  const sourceKey = source.toLowerCase();

                  return (
                    <tr
                      key={order.id}
                      className="border-b border-border last:border-0 hover:bg-muted/40"
                    >
                      <td className="whitespace-nowrap px-5 py-3 align-middle font-semibold">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 text-left hover:underline"
                          onClick={() => setViewing(order)}
                          title="View order details"
                        >
                          {orderNumber(order)}
                          {order.isTest && (
                            <span className="rounded-full bg-ai/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ai">
                              AI Test
                            </span>
                          )}
                        </button>
                      </td>

                      <td className="px-5 py-3 align-middle">
                        <div className="flex min-w-[11rem] items-center gap-2">
                          <Avatar
                            name={order.customerName || "Walk-in"}
                            size="sm"
                          />
                          <span className="truncate">
                            {order.customerName || "Walk-in"}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3 align-middle">
                        <div className="flex min-w-[12rem] items-center gap-2">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                            <Package className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate">
                              {items[0]?.name || "—"}
                            </span>
                            <span className="whitespace-nowrap text-xs text-muted-foreground">
                              {orderItemCount(order)}{" "}
                              {orderItemCount(order) === 1
                                ? "item"
                                : "items"}
                            </span>
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3 text-right align-middle font-semibold">
                        {formatMoney(orderTotal(order), currency)}
                      </td>

                      <td className="px-5 py-3 align-middle">
                        <div className="w-32">
                          <Select
                            value={order.status || "Pending"}
                            onChange={(event) =>
                              handleStatusChange(
                                order,
                                event.target.value
                              )
                            }
                            options={STATUS_OPTIONS}
                            aria-label="Order status"
                          />
                        </div>
                      </td>

                      <td className="px-5 py-3 align-middle">
                        <div className="w-36">
                          <Select
                            value={paymentOf(order)}
                            onChange={(event) =>
                              handlePaymentChange(
                                order,
                                event.target.value
                              )
                            }
                            options={PAYMENT_OPTIONS}
                            aria-label="Payment status"
                          />
                        </div>
                      </td>

                      <td className="w-52 px-5 py-3 align-middle">
                        <RiderCell
                          order={order}
                          riders={riderRoster}
                          onAssign={(riderId) =>
                            handleRiderChange(order, riderId)
                          }
                        />
                      </td>

                      <td className="whitespace-nowrap px-5 py-3 align-middle">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-xs capitalize text-muted-foreground">
                          {CHANNEL_VARIANTS[sourceKey] ? (
                            <SocialIcon name={sourceKey} size={14} />
                          ) : (
                            <MessageCircle className="h-3.5 w-3.5" />
                          )}
                          {source}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-3 align-middle text-muted-foreground">
                        {formatDateTime(orderDate(order))}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3 text-right align-middle">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleCancel(order)}
                          disabled={order.status === "Cancelled"}
                          title="Cancel order"
                          aria-label={`Cancel order ${orderNumber(order)}`}
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ===================================================
          DIALOGS
      =================================================== */}
      {viewing && (
        <OrderDetailsModal
          order={viewing}
          currency={currency}
          onClose={() => setViewing(null)}
          onStatusChange={handleStatusChange}
          onPaymentChange={handlePaymentChange}
          onCancel={handleCancel}
          usingDemo={usingDemo}
          payMeta={payMeta}
          payBusy={payBusy}
          payError={payError}
          payNotice={payNotice}
          momoRequest={momoRequest}
          onCharge={handleCharge}
          onRequestMomo={handleRequestMomoLink}
          onDemoMtnTest={handleDemoMtnTest}
          onDemoPaystackTest={handleDemoPaystackTest}
          onConfirmMomo={handleConfirmMomo}
          onRejectMomo={handleRejectMomo}
        />
      )}

      {showClearDemo && (
        <Modal
          icon={<Trash2 size={18} />}
          title="Clear demo orders"
          description="This only affects the showcase workspace."
          onClose={() => {
            if (!clearDemoBusy) setShowClearDemo(false);
          }}
          footer={
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setShowClearDemo(false)}
                disabled={clearDemoBusy}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleClearDemoOrders}
                disabled={clearDemoBusy}
              >
                {clearDemoBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Clearing…
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" /> Clear orders
                  </>
                )}
              </Button>
            </div>
          }
        >
          <div className="space-y-3 px-4 py-5 text-sm sm:px-6">
            <p className="text-foreground">
              Delete all {orders.length} orders in this demo workspace?
            </p>
            <p className="text-muted-foreground">
              The Orders page will start empty. Real seller workspaces never
              show this action and cannot call the endpoint.
            </p>
          </div>
        </Modal>
      )}

      {showCreateModal && (
        <CreateOrderModal
          draft={draft}
          setDraft={setDraft}
          customers={customers}
          products={products}
          currency={currency}
          onClose={() => {
            setShowCreateModal(false);
            setDraft(emptyDraft);
          }}
          onSubmit={handleCreateOrder}
        />
      )}
    </div>
  );
};

/* =========================================================
   ORDER DETAILS MODAL
======================================================== */

/* =========================================================
   RIDER CELL
   Assignable rider control for the orders table — the same shape
   fullapp uses: a Select of active riders, and once someone is on
   the job a phone link plus plate so you know who to chase.
========================================================= */

const RiderCell = ({ order, riders, onAssign }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const riderId = order.riderId ? String(order.riderId) : "";
  const hasRider = Boolean(order.riderName);

  const assign = async (event) => {
    const value = event?.target?.value ?? event;
    if (!value || value === riderId) return;
    setBusy(true);
    setError(null);
    try {
      await onAssign(value);
    } catch (err) {
      console.error("Could not assign that rider:", err);
      setError("Could not assign that rider.");
    } finally {
      setBusy(false);
    }
  };

  const options = [
    { value: "", label: riderId ? "Change rider" : "No rider" },
    ...(riders || []).map((rider) => ({
      value: String(rider.id),
      label: rider.name,
    })),
  ];

  return (
    <div className="min-w-0" onClick={(event) => event.stopPropagation()}>
      <Select
        value={riderId}
        onChange={assign}
        disabled={busy}
        options={options}
        aria-label={`Assign a rider to ${orderNumber(order)}`}
      />
      {hasRider && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Bike className="h-3.5 w-3.5 shrink-0" />
          {order.riderPhone ? (
            <a
              href={`tel:${order.riderPhone}`}
              className="flex min-w-0 items-center gap-1 hover:underline"
            >
              <Phone className="h-3 w-3 shrink-0" />
              <span className="truncate">{order.riderPhone}</span>
            </a>
          ) : (
            <span className="text-warning">No number on file</span>
          )}
          {order.riderPlate && (
            <span className="shrink-0 font-mono">{order.riderPlate}</span>
          )}
        </div>
      )}
      {error && <p className="mt-1.5 text-xs text-amber-600">{error}</p>}
    </div>
  );
};

const OPEN_MOMO_CLAIM_STATUSES = ["PENDING", "CLAIMED"];

const MomoClaimReview = ({ claims = [], busy, onConfirm, onReject }) => {
  const [rejectingId, setRejectingId] = useState("");
  const [reason, setReason] = useState("");

  const openClaims = claims.filter((claim) =>
    OPEN_MOMO_CLAIM_STATUSES.includes(
      String(claim.status || "").toUpperCase()
    )
  );
  if (openClaims.length === 0) return null;

  return (
    <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
      <div className="flex items-center gap-2">
        <Smartphone className="h-4 w-4 text-amber-600" />
        <span className="text-sm font-medium text-foreground">
          Mobile Money claim
        </span>
        <span className="ml-auto text-xs font-medium text-amber-700 dark:text-amber-400">
          Needs review
        </span>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        The customer says they sent the money. Check your MoMo statement
        before confirming — confirming marks this order Paid.
      </p>

      {openClaims.map((claim) => {
        const status = String(claim.status || "").toUpperCase();
        const isRejecting = rejectingId === claim.id;
        return (
          <div
            key={claim.id}
            className="space-y-2 rounded-md border border-border bg-card p-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">
                {formatMoney(
                  Number(claim.amount) || 0,
                  claim.currency || "GHS"
                )}
              </span>
              <span className="text-muted-foreground">
                {status === "CLAIMED"
                  ? "Customer reported payment"
                  : "Request sent, not claimed yet"}
              </span>
            </div>

            <div className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
              <span>
                To:{" "}
                {claim.destinationMasked ||
                  claim.destinationMsisdn ||
                  "MoMo account"}
              </span>
              <span>From: {claim.customerMsisdn || "Not provided"}</span>
              {claim.customerReference && (
                <span className="sm:col-span-2">
                  Ref: {claim.customerReference}
                </span>
              )}
              {claim.claimedAt && (
                <span className="sm:col-span-2">
                  Claimed {formatDateTime(claim.claimedAt)}
                </span>
              )}
            </div>

            {isRejecting ? (
              <div className="space-y-2">
                <Input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="What did not arrive?"
                  aria-label="Reason the payment was not received"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={Boolean(busy) || !reason.trim()}
                    onClick={() => {
                      onReject(claim, reason.trim());
                      setRejectingId("");
                      setReason("");
                    }}
                  >
                    {busy === "momo_reject" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    Reject payment
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={Boolean(busy)}
                    onClick={() => {
                      setRejectingId("");
                      setReason("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={Boolean(busy)}
                  onClick={() => onConfirm(claim)}
                >
                  {busy === "momo_confirm" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Confirm received
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={Boolean(busy)}
                  onClick={() => {
                    setRejectingId(claim.id);
                    setReason("");
                  }}
                >
                  Not received
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const OrderDetailsModal = ({
  order,
  currency,
  onClose,
  onStatusChange,
  onPaymentChange,
  onCancel,
  usingDemo,
  payMeta,
  payBusy,
  payError,
  payNotice,
  momoRequest,
  onCharge,
  onRequestMomo,
  onDemoMtnTest,
  onDemoPaystackTest,
  onConfirmMomo,
  onRejectMomo,
}) => {
  const items = asItems(order);
  const total = orderTotal(order);
  const delivery = Number(order.deliveryFee ?? order.shippingFee) || 0;
  const subtotal = Number.isFinite(Number(order.itemsSubtotal))
    ? Number(order.itemsSubtotal)
    : Math.max(0, total - delivery);
  const [copied, setCopied] = useState(false);

  const copyLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.warn("Failed to copy payment link:", err);
    }
  };

  const attempts = payMeta?.attempts || [];
  const instructions =
    momoRequest?.instructions?.steps || payMeta?.openMomo?.steps || null;
  const paymentLink = momoRequest?.url || null;
  const isPaid = paymentOf(order) === "Paid";
  const mtnReady = payMeta?.methods
    ? Boolean(payMeta.methods.mtnMomo?.configured)
    : true;

  return (
    <Modal
      icon={<ShoppingBag size={18} />}
      title={`Order ${orderNumber(order)}`}
      description={formatDateTime(orderDate(order))}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            disabled={order.status === "Cancelled"}
            onClick={() => onCancel(order)}
          >
            <Ban className="h-4 w-4" /> Cancel order
          </Button>
          <Button size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-4 p-4 sm:p-6">
        {/* Status + Payment */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Status
            </span>
            <Select
              value={order.status || "Pending"}
              onChange={(event) =>
                onStatusChange(order, event.target.value)
              }
              options={STATUS_OPTIONS}
              aria-label="Order status"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Payment
            </span>
            <Select
              value={paymentOf(order)}
              onChange={(event) =>
                onPaymentChange(order, event.target.value)
              }
              options={PAYMENT_OPTIONS}
              aria-label="Payment status"
            />
          </div>
        </div>

        {/* Collect payment */}
        <div className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Collect payment
          </span>
          {usingDemo ? (
            <div className="space-y-3 rounded-lg border border-dashed border-border p-3">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Demo orders are local. Test the real payment rails without
                charging anyone: MTN uses test number{" "}
                <span className="font-medium text-foreground">
                  56733123453
                </span>
                , and Paystack opens its test checkout.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={Boolean(payBusy)}
                  onClick={() => onDemoMtnTest(order)}
                >
                  {payBusy === "mtn_test" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Smartphone className="h-4 w-4" />
                  )}
                  Send MTN test request
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={Boolean(payBusy)}
                  onClick={() => onDemoPaystackTest(order)}
                >
                  {payBusy === "paystack_test" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  Open Paystack test
                </Button>
              </div>
              {payNotice && (
                <p className="text-xs text-muted-foreground">{payNotice}</p>
              )}
              {payError && (
                <p className="text-xs font-medium text-destructive">
                  {payError}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3 rounded-lg border border-border bg-card p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={Boolean(payBusy) || isPaid}
                  onClick={() => onCharge(order, "paystack")}
                >
                  {payBusy === "paystack" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  Pay with card
                </Button>
                {mtnReady && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={Boolean(payBusy) || isPaid}
                    onClick={() => onCharge(order, "mtn_momo")}
                  >
                    {payBusy === "mtn_momo" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Smartphone className="h-4 w-4" />
                    )}
                    MTN MoMo
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={Boolean(payBusy) || isPaid}
                  onClick={() => onRequestMomo(order)}
                >
                  {payBusy === "link" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                  Send payment link
                </Button>
              </div>

              {instructions && (
                <ol className="list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
                  {instructions.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              )}

              {paymentLink && (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5">
                  <Link2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                    {paymentLink}
                  </span>
                  <button
                    type="button"
                    className="shrink-0 cursor-pointer text-xs font-medium text-primary transition hover:underline"
                    onClick={() => copyLink(paymentLink)}
                  >
                    <Copy className="mr-1 inline h-3 w-3 align-[-2px]" />
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <a
                    href={paymentLink}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 text-xs font-medium text-primary hover:underline"
                  >
                    Open
                  </a>
                </div>
              )}

              {payNotice && (
                <p className="text-xs text-muted-foreground">{payNotice}</p>
              )}
              {payError && (
                <p className="text-xs font-medium text-destructive">
                  {payError}
                </p>
              )}

              {attempts.length > 0 && (
                <div className="space-y-1 border-t border-border pt-2">
                  {attempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-muted-foreground">
                        {attempt.provider} ·{" "}
                        {formatMoney(attempt.amount, attempt.currency)}
                        {attempt.reference ? ` · ${attempt.reference}` : ""}
                      </span>
                      <span
                        className={`shrink-0 font-medium ${
                          attempt.status === "SUCCESS"
                            ? "text-emerald-600"
                            : attempt.status === "FAILED"
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }`}
                      >
                        {attempt.status || "PENDING"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <MomoClaimReview
          claims={payMeta?.momoClaims || []}
          busy={payBusy}
          onConfirm={() => onConfirmMomo(order)}
          onReject={(claim, reason) => onRejectMomo(order, reason)}
        />

        {/* Rider + Source */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Rider
            </span>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground">
              <Bike className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {order.riderName || "Unassigned"}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Source
            </span>
            <div className="flex items-center rounded-lg border border-border bg-card px-3 py-2 text-sm capitalize text-muted-foreground">
              {order.source || "Manual"}
            </div>
          </div>
        </div>

        {/* Customer */}
        <div className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Customer
          </span>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
            <Avatar
              name={order.customerName || "Walk-in"}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {order.customerName || "Walk-in"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {order.customerId
                  ? "Saved customer"
                  : order.publicStorefront
                    ? "Storefront checkout"
                    : "Guest checkout"}
              </p>
            </div>
          </div>
          {(order.customerPhone || order.customerEmail) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {order.customerPhone && (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{order.customerPhone}</span>
                </div>
              )}
              {order.customerEmail && (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{order.customerEmail}</span>
                </div>
              )}
            </div>
          )}
          {(order.deliveryArea || order.deliveryAddress) && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{[order.deliveryAddress, order.deliveryArea].filter(Boolean).join(", ")}</span>
            </div>
          )}
          {(order.note || order.notes) && (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
              <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-pre-wrap">{order.note || order.notes}</span>
            </div>
          )}
          {order.storefrontCheckout?.checkoutUrl && (
            <a
              href={order.storefrontCheckout.checkoutUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              <Link2 className="h-3.5 w-3.5" />
              Open customer payment link
            </a>
          )}
        </div>

        {/* Items */}
        <div className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Items
          </span>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">
                    Item
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    Qty
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    Unit
                  </th>
                  <th className="px-3 py-2 text-right font-semibold">
                    Subtotal
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr
                    key={`${item.name}-${index}`}
                    className="border-t border-border"
                  >
                    <td className="px-3 py-2">
                      <div className="flex min-w-[10rem] items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                          <Package className="h-4 w-4 text-muted-foreground" />
                        </span>
                        <span className="min-w-0">
                          <span className="block">{item.name}</span>
                          {itemVariant(item) && (
                            <span className="block text-xs text-muted-foreground">
                              {itemVariant(item)}
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatMoney(item.price, currency)}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {formatMoney(
                        item.price * item.quantity,
                        currency
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals */}
        <div className="space-y-1 rounded-lg bg-muted/40 p-3 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>{formatMoney(subtotal, currency)}</span>
          </div>
          {delivery > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>Shipping</span>
              <span>{formatMoney(delivery, currency)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-1 text-base font-semibold">
            <span>Total</span>
            <span>{formatMoney(total, currency)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};

/* =========================================================
   CREATE ORDER MODAL
======================================================== */

const CreateOrderModal = ({
  draft,
  setDraft,
  customers,
  products,
  currency,
  onClose,
  onSubmit,
}) => {
  const updateLine = (index, patch) => {
    setDraft((previous) => ({
      ...previous,
      lines: previous.lines.map((line, i) =>
        i === index ? { ...line, ...patch } : line
      ),
    }));
  };

  const addLine = () => {
    setDraft((previous) => ({
      ...previous,
      lines: [...previous.lines, { productId: "", quantity: 1 }],
    }));
  };

  const removeLine = (index) => {
    setDraft((previous) => ({
      ...previous,
      lines: previous.lines.filter((_, i) => i !== index),
    }));
  };

  const setShippingFee = (value) => {
    setDraft((previous) => ({
      ...previous,
      shippingFee: Math.max(0, Number(value) || 0),
    }));
  };

  const subtotal = draft.lines.reduce((sum, line) => {
    const product = products.find((p) => p.id === line.productId);
    return (
      sum + (Number(product?.price) || 0) * (Number(line.quantity) || 1)
    );
  }, 0);

  const canSubmit = Boolean(
    draft.customerId && draft.lines.some((line) => line.productId)
  );

  return (
    <Dialog
      open
      onClose={onClose}
      title="Create order"
      description="Add a customer and their products."
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Customer</Label>
          <Select
            value={draft.customerId}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                customerId: event.target.value,
              }))
            }
            placeholder="Select a customer"
            options={customers.map((customer) => ({
              value: customer.id,
              label: customer.phone
                ? `${customer.name} · ${customer.phone}`
                : customer.name,
            }))}
            aria-label="Customer"
          />
        </div>

        <div className="space-y-2">
          <Label>Items</Label>
          {draft.lines.map((line, index) => (
            <div key={index} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Select
                  value={line.productId}
                  onChange={(event) =>
                    updateLine(index, { productId: event.target.value })
                  }
                  placeholder="Product"
                  options={products.map((product) => ({
                    value: product.id,
                    label: `${product.name} — ${formatMoney(
                      product.price || 0,
                      currency
                    )}`,
                  }))}
                  aria-label={`Line ${index + 1} product`}
                />
              </div>
              <div className="w-20 shrink-0">
                <Input
                  type="number"
                  min="1"
                  value={line.quantity}
                  onChange={(event) =>
                    updateLine(index, {
                      quantity: Math.max(
                        1,
                        Number(event.target.value) || 1
                      ),
                    })
                  }
                  aria-label={`Line ${index + 1} quantity`}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 text-destructive"
                aria-label="Remove line item"
                onClick={() => removeLine(index)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={addLine}
          >
            <Plus className="h-3.5 w-3.5" /> Add item
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Shipping fee</Label>
            <Input
              type="number"
              min="0"
              value={draft.shippingFee}
              onChange={(event) => setShippingFee(event.target.value)}
            />
          </div>
          <div className="flex items-end pb-1">
            <p className="text-sm text-muted-foreground">
              Total:{" "}
              <span className="text-lg font-bold text-foreground">
                {formatMoney(subtotal + draft.shippingFee, currency)}
              </span>
            </p>
          </div>
        </div>

        <Button
          type="button"
          className="w-full gap-1.5"
          disabled={!canSubmit}
          onClick={onSubmit}
        >
          <ShoppingBag className="h-4 w-4" /> Create order
        </Button>
      </div>
    </Dialog>
  );
};

export default Orders;
