import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Zap,
  Bot,
  ShieldCheck,
  MessageSquare,
  BookOpen,
  ArrowRight,
  Send,
  Loader2,
  Cpu,
  Inbox,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react";
import { Card, Button, Badge, toast } from "../Components/ui";
import { api } from "../service/api";
import { useSettings } from "../hooks/useSettings";
import { useAnalytics } from "../hooks/useAnalytics";
import { useConversations } from "../hooks/useConversations";

function Stat({ icon, label, value, hint }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ai-soft text-ai">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-bold leading-none tracking-tight">
            {value}
          </p>
          <p className="mt-1 truncate text-xs font-semibold">{label}</p>
        </div>
      </div>
      {hint && (
        <p className="mt-3 text-[11px] text-muted-foreground">{hint}</p>
      )}
    </Card>
  );
}

const INTENT_LABEL = {
  greeting: { label: "Greeting", variant: "success" },
  thanks: { label: "Thanks", variant: "muted" },
  bye: { label: "Bye", variant: "muted" },
  discovery: { label: "Discovery", variant: "muted" },
  catalogue: { label: "Catalogue", variant: "info" },
  product: { label: "Product", variant: "success" },
  product_info: { label: "Product info", variant: "info" },
  product_price: { label: "Product price", variant: "info" },
  product_clarification: { label: "Product", variant: "info" },
  product_image_match: { label: "Product image", variant: "info" },
  availability: { label: "Availability", variant: "info" },
  size_info: { label: "Size info", variant: "info" },
  order: { label: "Order", variant: "default" },
  order_payment: { label: "Order", variant: "default" },
  order_paid: { label: "Order", variant: "default" },
  collect_order_details: { label: "Collect order", variant: "default" },
  confirm_total: { label: "Confirm", variant: "default" },
  delivery: { label: "Delivery", variant: "default" },
  payment: { label: "Payment", variant: "default" },
  product_negotiate: { label: "Negotiate", variant: "warning" },
  knowledge: { label: "Knowledge", variant: "warning" },
  business_fact: { label: "Business fact", variant: "warning" },
  identity: { label: "Identity", variant: "warning" },
  escalation: { label: "Escalation", variant: "warning" },
  policy_question: { label: "Policy", variant: "info" },
  general: { label: "General", variant: "muted" },
  campaign: { label: "Campaign", variant: "secondary" },
  error: { label: "Error", variant: "error" },
};

const AIAgent = () => {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const {
    data: analytics,
    loading: analyticsLoading,
    error: analyticsError,
  } = useAnalytics("30 days");
  const {
    conversations,
    loading: conversationsLoading,
    error: conversationsError,
    openSimulation,
  } = useConversations();
  const [selectedId, setSelectedId] = useState("");
  const [starting, setStarting] = useState(false);
  const [draft, setDraft] = useState(null);
  const [copied, setCopied] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const aiEnabled = settings?.ai?.enabled ?? true;
  const statError = (v) => (analyticsError ? "—" : analyticsLoading ? "…" : v);
  const convStat = (v) =>
    conversationsError ? "—" : conversationsLoading ? "…" : v;

  const openConvs = useMemo(
    () =>
      conversations.filter(
        (c) => c.conversationStatus === "open" && !c.isSimulation
      ),
    [conversations]
  );
  const currentId = selectedId || openConvs[0]?.id || "";
  const currentConv = openConvs.find((c) => c.id === currentId);

  const repliesHandled = useMemo(
    () =>
      conversations
        .filter((c) => !c.isSimulation)
        .reduce(
          (sum, c) =>
            sum + (c.messages || []).filter((m) => m.sender === "ai").length,
          0
        ),
    [conversations]
  );
  const escalationCount =
    analytics?.handoffs ?? (analyticsError ? "—" : 0);
  const aiActions = analytics?.aiResolved ?? (analyticsError ? "—" : 0);

  const tryLiveAgent = async () => {
    if (starting) return;
    setStarting(true);
    try {
      const conversation = await openSimulation();
      navigate(
        conversation?.id ? `/inbox?conversation=${conversation.id}` : "/inbox"
      );
    } catch {
      navigate("/inbox");
    } finally {
      setStarting(false);
    }
  };

  const generate = async () => {
    if (!currentId || suggesting) return;
    setSuggesting(true);
    try {
      const r = await api.ai.suggestReply(currentId);
      setDraft({
        reply: r.response || r.handoffReason || "",
        intent: r.intent,
        confidence: r.confidence,
        needsHuman: r.requiresHandoff,
      });
      setCopied(false);
    } catch (err) {
      toast.error(err?.message || "Could not generate a draft.");
    } finally {
      setSuggesting(false);
    }
  };

  const copyDraft = async () => {
    if (!draft?.reply) return;
    await navigator.clipboard.writeText(draft.reply).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">AI Assistant</h1>
            <Badge variant={aiEnabled ? "success" : "muted"} className="gap-1">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  aiEnabled ? "bg-success" : "bg-muted-foreground"
                }`}
              />
              {aiEnabled ? "Active" : "Paused"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Auto-replies, smart suggestions and conversation memory working
            across all connected channels.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            className="shrink-0 gap-1.5 whitespace-nowrap"
            onClick={tryLiveAgent}
            disabled={starting}
          >
            {starting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bot className="h-4 w-4" />
            )}
            Try the live agent
          </Button>
          <Button
            className="shrink-0 gap-1.5 whitespace-nowrap"
            onClick={() => navigate("/settings?tab=ai")}
          >
            <Zap className="h-4 w-4" /> Configure rules
          </Button>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          icon={<MessageSquare className="h-4 w-4" />}
          label="Open chats"
          value={convStat(openConvs.length)}
          hint="Conversations waiting for attention"
        />
        <Stat
          icon={<Bot className="h-4 w-4" />}
          label="Agent replies (30d)"
          value={convStat(repliesHandled.toLocaleString())}
          hint="Replies sent from the workspace"
        />
        <Stat
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Escalations (recent)"
          value={statError(escalationCount)}
          hint={
            (analytics?.handoffs ?? 0) > 0
              ? "Handed over to your team"
              : "No escalations yet"
          }
        />
        <Stat
          icon={<Cpu className="h-4 w-4" />}
          label="AI actions"
          value={statError(aiActions)}
          hint="Smart-augmentation calls made"
        />
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-5">
        <Card className="min-w-0 p-5 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">Suggested replies</h2>
              <p className="text-xs text-muted-foreground">
                Generate an AI draft for an open conversation
              </p>
            </div>
            {currentConv && (
              <Badge variant="secondary" className="max-w-[180px] gap-1.5">
                <span className="truncate">
                  {currentConv.name || "Open chat"}
                </span>
              </Badge>
            )}
          </div>

          {conversationsLoading ? (
            <div className="rounded-xl border border-border bg-background/60 p-5 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
              <p className="mt-2 text-xs text-muted-foreground">
                Loading live conversations…
              </p>
            </div>
          ) : openConvs.length === 0 ? (
            <div className="rounded-xl border border-border bg-background/60 p-5 text-center">
              <Badge variant="ai" className="mx-auto">
                <Sparkles className="h-3 w-3" /> AI
              </Badge>
              <p className="mt-3 text-sm font-semibold">
                No open conversations right now
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                When customers reach out, their chats will appear here so you
                can draft on-brand replies with one click.
              </p>
              <Link to="/inbox">
                <Button className="mt-4 gap-1.5">
                  <Inbox className="h-4 w-4" /> Open inbox
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={currentId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
                >
                  {openConvs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name || "Conversation"} · {c.channel} ·{" "}
                      {c.lastMessage || "No subject"}
                    </option>
                  ))}
                </select>
                <Button
                  className="gap-1.5"
                  onClick={generate}
                  disabled={suggesting || !currentId}
                >
                  {suggesting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Generate draft
                </Button>
              </div>

              {draft && (
                <div className="rounded-xl border border-border bg-background/60 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={INTENT_LABEL[draft.intent]?.variant ?? "muted"}
                      className="px-1.5 py-0 text-[10px]"
                    >
                      {INTENT_LABEL[draft.intent]?.label ?? draft.intent}
                    </Badge>
                    {typeof draft.confidence === "number" && (
                      <span className="rounded-md bg-background px-1.5 py-0.5 text-[10px] ring-1 ring-border">
                        confidence {Math.round(draft.confidence * 100)}%
                      </span>
                    )}
                    {draft.needsHuman && (
                      <span className="flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-600 ring-1 ring-amber-500/30">
                        <AlertTriangle className="h-3 w-3" /> needs review
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm leading-relaxed text-foreground">
                    {draft.reply}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/inbox?conversation=${currentId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Review in inbox <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={copyDraft}
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-1.5 font-semibold">
              <BookOpen className="h-4 w-4 text-primary" /> Knowledge base
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Add FAQs, policies and product details, and the AI assistant
              answers customers straight from your own docs.
            </p>
            <Link
              to="/knowledge"
              className="mt-3 block text-center text-xs font-medium text-primary hover:underline"
            >
              Manage knowledge base
            </Link>
          </Card>

          <Card className="bg-primary p-5 text-primary-foreground">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4" /> Escalation safeguard
              </h2>
              {!analyticsLoading && (
                <Badge variant="secondary" className="text-[10px]">
                  {escalationCount} handovers
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs font-medium leading-relaxed text-primary-foreground/80">
              Detects angry or high-value customers and hands over to a human
              agent automatically. Zero missed signals.
            </p>
            <div className="mt-3 flex items-center gap-2 text-sm font-semibold">
              <MessageSquare className="h-4 w-4" /> Every open chat is
              monitored
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Link
                to="/inbox"
                className="inline-flex items-center gap-1.5 text-xs font-semibold underline-offset-4 hover:underline"
              >
                Review in inbox <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={tryLiveAgent}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-foreground/80 underline-offset-4 hover:underline"
              >
                Test it <Send className="h-3 w-3" />
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AIAgent;
