import { useState } from "react";
import {
  MessageSquare,
  Repeat,
  UserX,
  Trophy,
  Users,
  UserRound,
  Sparkles,
  ShoppingBag,
  Package,
  CheckCircle2,
  Bot,
  Clock,
  ArrowUpRight,
  AlertTriangle,
  BarChart3,
  WifiOff,
} from "lucide-react";

import { useAnalytics } from "../hooks/useAnalytics";
import { useSettings } from "../hooks/useSettings";
import { useOrders } from "../hooks/useOrders";
import { useConversations } from "../hooks/useConversations";
import { useCustomers } from "../hooks/useCustomers";
import { useLocalCollection } from "../hooks/useLocalCollection";
import { isShowcaseAccount } from "../utils/workspace";

import {
  Card,
  StatCard,
  AnimatedNumber,
  Select,
  EmptyState,
  ErrorState,
  PageLoader,
} from "../Components/ui";

import {
  formatMoney,
  formatNumber,
  formatPercent,
  toDate,
} from "../utils/format";

import { orderTotal, seedOrders } from "../utils/orders";

/* =========================================================
   CONSTANTS
======================================================= */

const RANGES = [
  { value: "Today", label: "Today" },
  { value: "7 days", label: "Last 7 days" },
  { value: "30 days", label: "Last 30 days" },
  { value: "90 days", label: "Last 90 days" },
];

const PIE_COLORS = [
  "#2563EB",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#06b6d4",
];

const DAY_MS = 86400000;
const THIRTY_DAYS_MS = 30 * DAY_MS;

const rangeDaysOf = (range) =>
  range === "Today" ? 1 : range === "7 days" ? 7 : range === "90 days" ? 90 : 30;

/* Message time strings come from the locale clock ("10:41 AM", "7:45 PM") or
   a 24h string when the locale omits the marker — accept both. */
function hourFromTime(time) {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(String(time || ""));
  if (!match) return null;
  const raw = Number(match[1]);
  const marker = match[3];
  if (!marker) return raw >= 0 && raw <= 23 ? raw : null;
  let hour = raw % 12;
  if (/pm/i.test(marker)) hour += 12;
  return hour;
}

/* Smallest 1/2/2.5/5×10^k value at or above `max`, so axis ticks stay human. */
function niceCeil(max) {
  if (max <= 0) return 100;
  const exp = Math.pow(10, Math.floor(Math.log10(max)));
  const frac = max / exp;
  const nice =
    frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10;
  return nice * exp;
}

/* =========================================================
   ANALYTICS PAGE
======================================================= */

const Analytics = () => {
  const [range, setRange] = useState("30 days");
  const [showAllGaps, setShowAllGaps] = useState(false);

  const { data, loading, error, refetch, isUsingCache, isOnline } =
    useAnalytics(range);

  const { settings } = useSettings();
  const {
    orders: backendOrders = [],
    loading: ordersLoading,
    error: ordersError,
  } = useOrders();
  const { conversations } = useConversations();
  const { customers: customersList, loading: customersLoading } =
    useCustomers();
  const demo = useLocalCollection("orders", seedOrders);

  const currency = settings?.general?.currency || "GHS";

  /* -------------------------------------------------------
     DATA
  ------------------------------------------------------- */

  const revenue = data?.revenue ?? 0;
  const conversationsCount = data?.conversations ?? 0;
  const aiResolved = data?.aiResolved ?? 0;
  const responseTime = data?.responseTime ?? 0;
  const handoffs = data?.handoffs ?? 0;

  const customers = data?.customers ?? {
    new: 0,
    returning: 0,
    vip: 0,
  };

  const funnel = data?.funnel ?? {
    conversations: 0,
    productInterest: 0,
    orderAttempts: 0,
    completedOrders: 0,
  };

  const conversationChart = data?.conversationChart ?? [];
  const intents = data?.intents ?? [];
  const topProducts = data?.topProducts ?? [];
  const channels = data?.channels ?? [];
  const handoffReasons = data?.handoffReasons ?? [];
  const knowledgeGaps = data?.knowledgeGaps ?? [];

  const aiRate =
    conversationsCount > 0 ? (aiResolved / conversationsCount) * 100 : 0;

  const humanRate = Math.max(0, 100 - aiRate);

  const totalBuyers = customers.new + customers.returning + customers.vip;

  const retentionRate =
    totalBuyers > 0 ? (customers.returning / totalBuyers) * 100 : 0;

  const conversionRate =
    funnel.conversations > 0
      ? (funnel.completedOrders / funnel.conversations) * 100
      : 0;

  const handoffRate =
    conversationsCount > 0 ? (handoffs / conversationsCount) * 100 : 0;

  const pieData = topProducts
    .slice(0, 6)
    .map((product) => ({
      name: product.name,
      value: product.revenue,
    }));

  const visibleKnowledgeGaps = showAllGaps
    ? knowledgeGaps
    : knowledgeGaps.slice(0, 3);

  /* -------------------------------------------------------
     SALES SERIES (derived from orders — the backend has no
     sales-series endpoint; demo orders share the localStorage
     store the Orders page seeds, so both pages always agree).
  ------------------------------------------------------- */

  const usingDemoOrders =
    isShowcaseAccount() &&
    !ordersLoading &&
    !ordersError &&
    (!backendOrders || backendOrders.length === 0);
  const allOrders = usingDemoOrders ? demo.items || [] : backendOrders || [];

  const nowMs = new Date().getTime();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStartMs = todayStart.getTime();

  const rangeDays = rangeDaysOf(range);

  const salesBuckets = [];
  if (range === "Today") {
    const bucketMs = (24 * 3600000) / 12;
    for (let i = 11; i >= 0; i -= 1) {
      const start = todayStartMs + i * bucketMs;
      salesBuckets.push({ start, end: start + bucketMs, date: start });
    }
  } else {
    for (let i = rangeDays - 1; i >= 0; i -= 1) {
      const start = todayStartMs - i * DAY_MS;
      salesBuckets.push({ start, end: start + DAY_MS, date: start });
    }
  }

  const orderTimeMs = (order) => {
    const parsed = toDate(order?.date ?? order?.createdAt);
    return parsed ? parsed.getTime() : null;
  };

  const salesSeries = salesBuckets.map((bucket) => ({
    date: bucket.date,
    revenue: allOrders.reduce((sum, order) => {
      const time = orderTimeMs(order);
      if (time === null || time < bucket.start || time >= bucket.end) {
        return sum;
      }
      return sum + orderTotal(order);
    }, 0),
  }));

  const salesTotal = salesSeries.reduce((sum, point) => sum + point.revenue, 0);
  const totalRevenue = salesTotal || revenue || 0;

  /* -------------------------------------------------------
     CONVERSATION POINTS (backend buckets counts without
     dates — labels are rebuilt here per range)
  ------------------------------------------------------- */

  const convPoints = conversationChart.map((count, index) => {
    const length = conversationChart.length;
    const label =
      range === "Today"
        ? new Date(
            todayStartMs +
              index * ((24 * 3600000) / Math.max(length, 1))
          ).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            hour12: false,
          })
        : new Date(
            todayStartMs -
              (length - 1 - index) *
                (rangeDays / Math.max(length, 1)) *
                DAY_MS
          ).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
          });
    return { count, label };
  });

  const maxConv = Math.max(1, ...conversationChart);
  const convLabelEvery = Math.max(1, Math.ceil(convPoints.length / 4));

  /* -------------------------------------------------------
     BUSIEST HOURS (derived from message clock times inside
     conversations created during the selected range)
  ------------------------------------------------------- */

  const windowStartMs =
    range === "Today"
      ? todayStartMs
      : nowMs - rangeDays * DAY_MS;

  const rangeConversations = conversations.filter((conversation) => {
    const created = toDate(conversation?.createdAt);
    return created ? created.getTime() >= windowStartMs : false;
  });

  const hourlyCounts = new Array(24).fill(0);
  rangeConversations.forEach((conversation) => {
    (conversation.messages || []).forEach((message) => {
      const hour = hourFromTime(message?.time);
      if (hour !== null) hourlyCounts[hour] += 1;
    });
  });

  const maxHourly = Math.max(1, ...hourlyCounts);
  const hourlyTotal = hourlyCounts.reduce((sum, count) => sum + count, 0);
  const peakHour = hourlyCounts.reduce(
    (best, count, hour) => (count > best.count ? { hour, count } : best),
    { hour: 0, count: 0 }
  );

  /* -------------------------------------------------------
     CUSTOMERS AT RISK (joined more than 30 days ago with no
     conversation in the last 30 days — lastInteraction is a
     display string, so recency comes from conversation dates)
  ------------------------------------------------------- */

  const recentContactNames = new Set(
    conversations
      .map((conversation) => {
        const created = toDate(conversation?.createdAt);
        if (!created || nowMs - created.getTime() >= THIRTY_DAYS_MS) {
          return null;
        }
        return String(conversation?.name || "").toLowerCase().trim();
      })
      .filter(Boolean)
  );

  const atRiskCount = customersList.filter((customer) => {
    const joined = toDate(customer?.joined);
    if (!joined || nowMs - joined.getTime() < THIRTY_DAYS_MS) {
      return false;
    }
    return !recentContactNames.has(
      String(customer?.name || "").toLowerCase().trim()
    );
  }).length;

  /* -------------------------------------------------------
     STATES
  ------------------------------------------------------- */

  if (error && !data) {
    return (
      <ErrorState
        description="We couldn't load your analytics. Please try again."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Analytics
          </h1>

          <p className="text-sm text-muted-foreground">
            Sales, conversations and customer behaviour
            across your channels.
          </p>
        </div>

        <div className="w-44 shrink-0">
          <Select
            value={range}
            onChange={(event) => setRange(event.target.value)}
            options={RANGES}
            aria-label="Analytics date range"
          />
        </div>
      </div>

      {isUsingCache && !isOnline && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-4 py-2.5 text-xs font-medium text-warning">
          <WifiOff size={12} className="shrink-0" />
          <span>Offline — showing saved data</span>
        </div>
      )}

      {!data ? (
        loading ? (
          <PageLoader label="Crunching your numbers" />
        ) : (
          <Card className="p-6">
            <EmptyState
              icon={BarChart3}
              title="No analytics data"
              description="There is currently no data available for this period."
            />
          </Card>
        )
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Revenue"
              value={
                <AnimatedNumber
                  value={totalRevenue}
                  format={(n) => formatMoney(n, currency)}
                />
              }
              icon={Trophy}
              delay={0}
            />

            <StatCard
              label="Conversations"
              value={
                <AnimatedNumber
                  value={conversationsCount}
                  format={(n) => formatNumber(n)}
                />
              }
              icon={MessageSquare}
              delay={1}
            />

            <StatCard
              label="Retention rate"
              value={
                <AnimatedNumber
                  value={Math.round(retentionRate)}
                  format={(n) => formatPercent(n)}
                />
              }
              icon={Repeat}
              sub={`${customers.returning} repeat customers`}
              delay={2}
            />

            <StatCard
              label="Customers at risk"
              value={
                customersLoading ? (
                  "—"
                ) : (
                  <AnimatedNumber
                    value={atRiskCount}
                    format={(n) => formatNumber(n)}
                  />
                )
              }
              icon={UserX}
              sub="No contact in 30 days"
              delay={3}
            />
          </div>

          {/* Sales performance */}
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-foreground">
                  Sales performance
                </h2>

                <p className="text-xs text-muted-foreground">
                  {RANGES.find((item) => item.value === range)?.label}
                </p>
              </div>

              <span className="text-xs font-semibold text-success">
                {formatMoney(totalRevenue, currency)}
              </span>
            </div>

            <SalesChart
              points={salesSeries}
              currency={currency}
              formatX={
                range === "Today"
                  ? (value) =>
                      new Date(value).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        hour12: false,
                      })
                  : (value) =>
                      new Date(value).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                      })
              }
            />
          </Card>

          {/* Charts row */}
          <div className="grid gap-4 xl:grid-cols-3">
            {/* New conversations */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                New conversations
              </h2>

              <p className="text-xs text-muted-foreground">
                Per day in range
              </p>

              {convPoints.length > 0 ? (
                <>
                  <div className="mt-4 flex h-[200px] items-end gap-1">
                    {convPoints.map((point, index) => (
                      <div
                        key={index}
                        className="group flex flex-1 flex-col items-center"
                        title={`${point.label} — ${point.count} conversations`}
                      >
                        <div
                          className="w-full rounded-t bg-primary/70 transition-all group-hover:bg-primary"
                          style={{
                            height: `${Math.max(
                              4,
                              (point.count / maxConv) * 180
                            )}px`,
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 flex gap-1">
                    {convPoints.map((point, index) => (
                      <div
                        key={index}
                        className="flex-1 text-center text-[9px] text-muted-foreground"
                      >
                        {index % convLabelEvery === 0 ||
                        index === convPoints.length - 1
                          ? point.label
                          : ""}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState
                  title="No conversations"
                  className="py-10"
                />
              )}
            </Card>

            {/* Revenue by product */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Revenue by product
              </h2>

              <p className="text-xs text-muted-foreground">
                Top sellers share
              </p>

              {pieData.length > 0 &&
              pieData.some((item) => item.value > 0) ? (
                <>
                  <div className="mt-4 flex justify-center">
                    <Donut data={pieData} />
                  </div>

                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {topProducts
                      .slice(0, 4)
                      .map((product, index) => (
                        <span
                          key={product.name}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-foreground"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              background:
                                PIE_COLORS[
                                  index % PIE_COLORS.length
                                ],
                            }}
                          />

                          {product.name}
                        </span>
                      ))}
                  </div>
                </>
              ) : (
                <EmptyState
                  title="No sales"
                  className="py-10"
                />
              )}
            </Card>

            {/* Busiest hours */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Busiest hours
              </h2>

              <p className="text-xs text-muted-foreground">
                When customers message you
              </p>

              {hourlyTotal > 0 ? (
                <>
                  <div className="mt-4 flex h-[160px] items-end gap-1">
                    {hourlyCounts.map((count, hour) => (
                      <div
                        key={hour}
                        className="group flex flex-1 flex-col items-center"
                        title={`${hour}:00 — ${count} messages`}
                      >
                        <div
                          className="w-full rounded-t bg-primary/70 transition-all group-hover:bg-primary"
                          style={{
                            height: `${Math.max(
                              4,
                              (count / maxHourly) * 140
                            )}px`,
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" /> Peak at{" "}
                    {peakHour.hour}:00 with {peakHour.count}{" "}
                    messages
                  </p>
                </>
              ) : (
                <EmptyState
                  title="No hourly data"
                  description="Hourly activity will appear here as messages arrive."
                  className="py-10"
                />
              )}
            </Card>
          </div>

          {/* Products / agents / retention */}
          <div className="grid gap-4 xl:grid-cols-3">
            {/* Top products */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Top products
              </h2>

              <p className="text-xs text-muted-foreground">
                By units sold
              </p>

              <div className="mt-4 space-y-3">
                {topProducts.map((product, index) => (
                  <div
                    key={product.name}
                    className="flex items-center gap-3"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {product.name}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {product.orders} sold
                      </p>
                    </div>

                    <span className="text-sm font-semibold text-foreground">
                      {formatMoney(product.revenue, currency)}
                    </span>
                  </div>
                ))}

                {topProducts.length === 0 && (
                  <EmptyState
                    title="No sales yet"
                    className="py-6"
                  />
                )}
              </div>
            </Card>

            {/* Agent performance */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Agent performance
              </h2>

              <p className="text-xs text-muted-foreground">
                Messages sent in range
              </p>

              <div className="mt-4 space-y-3">
                <EmptyState
                  title="No agent activity"
                  className="py-6"
                />
              </div>
            </Card>

            {/* Customer retention */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Customer retention
              </h2>

              <p className="text-xs text-muted-foreground">
                Repeat purchase behaviour
              </p>

              <div className="mt-6 flex flex-col items-center">
                <div className="relative flex h-32 w-32 items-center justify-center">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `conic-gradient(#2563EB ${retentionRate}%, #E5E7EB 0)`,
                    }}
                  />

                  <div className="absolute inset-3 flex flex-col items-center justify-center rounded-full bg-card">
                    <span className="text-2xl font-bold text-foreground">
                      {formatPercent(retentionRate)}
                    </span>

                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      repeat rate
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid w-full grid-cols-2 gap-3 text-center">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-lg font-bold text-foreground">
                      {customers.returning}
                    </p>

                    <p className="text-[11px] text-muted-foreground">
                      Repeat buyers
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-lg font-bold text-foreground">
                      {totalBuyers}
                    </p>

                    <p className="text-[11px] text-muted-foreground">
                      Buyers in range
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Sales funnel */}
          <Card className="p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold text-foreground">
                  Conversation → Purchase
                </h2>

                <p className="text-xs text-muted-foreground">
                  How customer conversations move toward
                  completed orders
                </p>
              </div>

              <span className="w-fit rounded-lg bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
                {formatPercent(conversionRate)} conversion
              </span>
            </div>

            <div className="mt-4 grid md:grid-cols-4">
              <FunnelStep
                number="01"
                label="Conversations"
                value={funnel.conversations}
                icon={MessageSquare}
                accent="primary"
              />

              <FunnelStep
                number="02"
                label="Product interest"
                value={funnel.productInterest}
                icon={ShoppingBag}
                accent="info"
              />

              <FunnelStep
                number="03"
                label="Order attempts"
                value={funnel.orderAttempts}
                icon={Package}
                accent="warning"
              />

              <FunnelStep
                number="04"
                label="Completed orders"
                value={funnel.completedOrders}
                icon={CheckCircle2}
                accent="success"
                last
              />
            </div>
          </Card>

          {/* Intent + channels */}
          <div className="grid gap-4 xl:grid-cols-2">
            {/* Customer intent */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Customer intent
              </h2>

              <p className="text-xs text-muted-foreground">
                What customers ask about most
              </p>

              {intents.length > 0 ? (
                <div className="mt-5 space-y-5">
                  {intents.map((intent, index) => {
                    const colors = [
                      "bg-primary",
                      "bg-info",
                      "bg-success",
                      "bg-warning",
                      "bg-slate-400",
                    ];

                    return (
                      <div key={intent.name}>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {intent.name}
                          </span>

                          <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                            {intent.value}%
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${
                              colors[
                                index % colors.length
                              ]
                            }`}
                            style={{
                              width: `${intent.value}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No intent data"
                  className="py-6"
                />
              )}
            </Card>

            {/* Channel performance */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Channel performance
              </h2>

              <p className="text-xs text-muted-foreground">
                Where customer conversations originate
              </p>

              <div className="mt-4 space-y-4">
                {channels.map((channel) => {
                  const name = String(
                    channel.name
                  ).toLowerCase();

                  const barColor = name.includes(
                    "whatsapp"
                  )
                    ? "bg-emerald-500"
                    : name.includes("facebook")
                      ? "bg-blue-500"
                      : name.includes("telegram")
                        ? "bg-sky-500"
                        : name.includes("instagram")
                          ? "bg-fuchsia-500"
                          : "bg-primary";

                  return (
                    <div key={channel.name}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-foreground">
                          {channel.name}
                        </span>

                        <span className="text-xs font-semibold text-primary">
                          {channel.value}%
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{
                            width: `${channel.value}%`,
                          }}
                        />
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
                        <span>
                          {formatNumber(
                            channel.conversations
                          )}{" "}
                          conversations
                        </span>

                        <span>
                          {formatNumber(channel.orders)}{" "}
                          orders
                        </span>

                        <span>
                          {formatMoney(
                            channel.revenue,
                            currency
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* AI + customer activity */}
          <div className="grid gap-4 xl:grid-cols-2">
            {/* AI performance */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                AI performance
              </h2>

              <p className="text-xs text-muted-foreground">
                How the AI is handling customer conversations
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <MiniMetric
                  icon={Bot}
                  label="AI handled"
                  value={formatNumber(aiResolved)}
                  accent="primary"
                />

                <MiniMetric
                  icon={UserRound}
                  label="Human handled"
                  value={formatNumber(
                    conversationsCount - aiResolved
                  )}
                  accent="info"
                />

                <MiniMetric
                  icon={CheckCircle2}
                  label="Resolution rate"
                  value={formatPercent(aiRate)}
                  accent="success"
                />

                <MiniMetric
                  icon={Clock}
                  label="Avg. response"
                  value={`${responseTime}s`}
                  accent="warning"
                />
              </div>

              <div className="mt-4 rounded-xl border border-border bg-muted/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      AI vs human
                    </p>

                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Conversation handling
                    </p>
                  </div>

                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                </div>

                <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-primary"
                    style={{ width: `${aiRate}%` }}
                  />

                  <div
                    className="h-full bg-slate-300"
                    style={{ width: `${humanRate}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] font-semibold">
                  <span className="text-primary">
                    AI {aiRate.toFixed(1)}%
                  </span>

                  <span className="text-muted-foreground">
                    Human {humanRate.toFixed(1)}%
                  </span>
                </div>
              </div>
            </Card>

            {/* Customer activity */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Customer activity
              </h2>

              <p className="text-xs text-muted-foreground">
                Customer mix during this period
              </p>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <CustomerMetric
                  icon={Users}
                  label="New"
                  value={customers.new}
                  accent="blue"
                />

                <CustomerMetric
                  icon={UserRound}
                  label="Returning"
                  value={customers.returning}
                  accent="primary"
                />

                <CustomerMetric
                  icon={Sparkles}
                  label="VIP"
                  value={customers.vip}
                  accent="amber"
                />
              </div>

              <div className="mt-4 rounded-xl border border-border bg-muted/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground">
                      Returning customer ratio
                    </p>

                    <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
                      Returning customers compared with new
                      customers
                    </p>
                  </div>

                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <ArrowUpRight className="h-4 w-4 text-primary" />
                  </div>
                </div>

                <div className="mt-4 flex items-end gap-2">
                  <p className="text-2xl font-bold text-primary">
                    {(
                      (customers.returning /
                        Math.max(customers.new, 1)) *
                      100
                    ).toFixed(1)}
                    %
                  </p>

                  <span className="pb-1 text-[10px] font-medium text-muted-foreground">
                    returning / new
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Handoffs + knowledge gaps */}
          <div className="grid gap-4 xl:grid-cols-2">
            {/* Human handoffs */}
            <Card className="p-5">
              <h2 className="font-semibold text-foreground">
                Human handoffs
              </h2>

              <p className="text-xs text-muted-foreground">
                Conversations requiring a human
              </p>

              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <p className="text-2xl font-bold text-foreground">
                    {formatNumber(handoffs)}
                  </p>

                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Total handoffs
                  </p>
                </div>

                <span className="rounded-lg bg-info/10 px-2.5 py-1 text-[10px] font-semibold text-info">
                  {formatPercent(handoffRate)} of conversations
                </span>
              </div>

              {handoffReasons.length > 0 ? (
                <div className="mt-5 space-y-4">
                  {handoffReasons.map((reason, index) => {
                    const maxReason = Math.max(
                      ...handoffReasons.map(
                        (item) => item.value
                      )
                    );

                    const percentage =
                      maxReason > 0
                        ? (reason.value / maxReason) * 100
                        : 0;

                    const barColors = [
                      "bg-primary",
                      "bg-info",
                      "bg-warning",
                      "bg-success",
                      "bg-slate-400",
                    ];

                    return (
                      <div key={reason.name}>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {reason.name}
                          </span>

                          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {reason.value}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${
                              barColors[
                                index % barColors.length
                              ]
                            }`}
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No handoffs"
                  className="py-6"
                />
              )}
            </Card>

            {/* AI knowledge gaps */}
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-foreground">
                    AI knowledge gaps
                  </h2>

                  <p className="text-xs text-muted-foreground">
                    Questions the AI could not answer
                    confidently
                  </p>
                </div>

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning/10">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {visibleKnowledgeGaps.map((gap) => (
                  <div
                    key={gap.question}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning/10">
                      <MessageSquare className="h-3.5 w-3.5 text-warning" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-5 text-foreground">
                        {gap.question}
                      </p>

                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Asked {gap.count}{" "}
                        {gap.count === 1 ? "time" : "times"}
                      </p>
                    </div>
                  </div>
                ))}

                {knowledgeGaps.length === 0 && (
                  <EmptyState
                    title="No gaps detected"
                    className="py-6"
                  />
                )}
              </div>

              {knowledgeGaps.length > 3 && (
                <button
                  type="button"
                  onClick={() =>
                    setShowAllGaps((value) => !value)
                  }
                  className="mt-4 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
                >
                  {showAllGaps
                    ? "Show less"
                    : `View all ${knowledgeGaps.length} gaps`}
                </button>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

/* =========================================================
   SALES CHART
   Hand-built area chart with the fullapp's axes: money on
   Y, dates on X, dashed grid, gradient fill. No recharts.
======================================================= */

const SalesChart = ({ points, currency, formatX }) => {
  const safePoints = Array.isArray(points) ? points : [];

  if (!safePoints.length) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-border bg-muted/30">
        <p className="text-xs font-medium text-muted-foreground">
          No sales trend data
        </p>
      </div>
    );
  }

  const width = 900;
  const height = 280;
  const padLeft = 72;
  const padRight = 12;
  const padTop = 12;
  const padBottom = 28;

  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const max = Math.max(...safePoints.map((point) => point.revenue), 0);
  const niceMax = niceCeil(max);

  const xAt = (index) =>
    padLeft +
    (index / Math.max(safePoints.length - 1, 1)) * plotWidth;

  const yAt = (value) =>
    padTop + plotHeight - (value / niceMax) * plotHeight;

  const linePoints = safePoints
    .map((point, index) => `${xAt(index)},${yAt(point.revenue)}`)
    .join(" ");

  const areaPoints = [
    `${padLeft},${padTop + plotHeight}`,
    ...safePoints.map((point, index) => `${xAt(index)},${yAt(point.revenue)}`),
    `${padLeft + plotWidth},${padTop + plotHeight}`,
  ].join(" ");

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
    value: niceMax * fraction,
    y: yAt(niceMax * fraction),
  }));

  const xLabelEvery = Math.max(1, Math.ceil(safePoints.length / 6));

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[280px] w-full"
        preserveAspectRatio="none"
        role="img"
        aria-label="Sales performance chart"
      >
        <defs>
          <linearGradient
            id="analytics-sales"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#2563EB"
              stopOpacity="0.35"
            />

            <stop
              offset="100%"
              stopColor="#2563EB"
              stopOpacity="0.02"
            />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => (
          <line
            key={tick.value}
            x1={padLeft}
            x2={width - padRight}
            y1={tick.y}
            y2={tick.y}
            stroke="#E5E7EB"
            strokeWidth="1"
            strokeDasharray="4 5"
          />
        ))}

        <polygon
          points={areaPoints}
          fill="url(#analytics-sales)"
        />

        <polyline
          points={linePoints}
          fill="none"
          stroke="#2563EB"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Axis labels sit in HTML so text never stretches with the SVG */}
      <div className="relative -mt-[280px] h-[280px]">
        {yTicks.map((tick) => (
          <span
            key={tick.value}
            className="absolute left-0 -translate-y-1/2 text-[10px] text-muted-foreground"
            style={{ top: `${(tick.y / height) * 100}%` }}
          >
            {formatMoney(tick.value, currency)}
          </span>
        ))}

        {safePoints.map((point, index) =>
          index % xLabelEvery === 0 ||
          index === safePoints.length - 1 ? (
            <span
              key={index}
              className="absolute bottom-0 -translate-x-1/2 text-[10px] text-muted-foreground"
              style={{ left: `${(xAt(index) / width) * 100}%` }}
            >
              {formatX(point.date)}
            </span>
          ) : null
        )}
      </div>
    </div>
  );
};

/* =========================================================
   DONUT
======================================================= */

const Donut = ({ data }) => {
  const total =
    data.reduce((sum, item) => sum + item.value, 0) || 1;

  const stops = data
    .map((item, index) => {
      const start =
        (data
          .slice(0, index)
          .reduce((sum, prev) => sum + prev.value, 0) /
          total) *
        360;
      const end = start + (item.value / total) * 360;

      return `${
        PIE_COLORS[index % PIE_COLORS.length]
      } ${start}deg ${end}deg`;
    })
    .join(", ");

  return (
    <div className="relative h-40 w-40">
      <div
        className="absolute inset-0 rounded-full"
        style={{ background: `conic-gradient(${stops})` }}
      />

      <div className="absolute inset-[26%] rounded-full bg-card" />
    </div>
  );
};

/* =========================================================
   FUNNEL STEP
======================================================= */

const FunnelStep = ({
  number,
  label,
  value,
  icon: Icon,
  accent = "primary",
  last = false,
}) => {
  const accents = {
    primary: {
      bg: "bg-primary/10",
      icon: "text-primary",
      number: "text-primary",
    },

    info: {
      bg: "bg-info/10",
      icon: "text-info",
      number: "text-info",
    },

    warning: {
      bg: "bg-warning/10",
      icon: "text-warning",
      number: "text-warning",
    },

    success: {
      bg: "bg-success/10",
      icon: "text-success",
      number: "text-success",
    },
  };

  const style = accents[accent] || accents.primary;

  return (
    <div
      className={`
        flex items-center gap-4 p-5
        transition-colors hover:bg-muted/50
        md:items-start
        ${
          !last
            ? "border-b border-border md:border-b-0 md:border-r"
            : ""
        }
      `}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.bg}`}
      >
        <Icon size={17} className={style.icon} />
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-bold ${style.number}`}
          >
            {number}
          </span>

          <p className="truncate text-xs font-medium text-muted-foreground">
            {label}
          </p>
        </div>

        <p className="mt-1 text-xl font-bold text-foreground">
          {(value ?? 0).toLocaleString()}
        </p>
      </div>
    </div>
  );
};

/* =========================================================
   MINI METRIC
======================================================= */

const MiniMetric = ({
  icon: Icon,
  label,
  value,
  accent = "primary",
}) => {
  const accents = {
    primary: { bg: "bg-primary/10", icon: "text-primary" },
    info: { bg: "bg-info/10", icon: "text-info" },
    success: { bg: "bg-success/10", icon: "text-success" },
    warning: { bg: "bg-warning/10", icon: "text-warning" },
  };

  const style = accents[accent] || accents.primary;

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-lg ${style.bg}`}
        >
          <Icon size={14} className={style.icon} />
        </div>

        <p className="text-[10px] font-medium text-muted-foreground">
          {label}
        </p>
      </div>

      <p className="mt-3 text-lg font-bold text-foreground">
        {value}
      </p>
    </div>
  );
};

/* =========================================================
   CUSTOMER METRIC
======================================================= */

const CustomerMetric = ({
  icon: Icon,
  label,
  value,
  accent = "blue",
}) => {
  const accents = {
    blue: {
      wrapper: "bg-blue-50",
      iconBg: "bg-blue-100",
      icon: "text-blue-600",
      value: "text-blue-700",
    },

    primary: {
      wrapper: "bg-primary/5",
      iconBg: "bg-primary/10",
      icon: "text-primary",
      value: "text-primary",
    },

    amber: {
      wrapper: "bg-amber-50",
      iconBg: "bg-amber-100",
      icon: "text-amber-600",
      value: "text-amber-700",
    },
  };

  const style = accents[accent] || accents.blue;

  return (
    <div
      className={`rounded-xl p-4 text-center ${style.wrapper}`}
    >
      <div
        className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg ${style.iconBg}`}
      >
        <Icon size={15} className={style.icon} />
      </div>

      <p
        className={`mt-3 text-lg font-bold ${style.value}`}
      >
        {(value ?? 0).toLocaleString()}
      </p>

      <p className="mt-1 text-[10px] font-medium text-muted-foreground">
        {label}
      </p>
    </div>
  );
};

export default Analytics;
