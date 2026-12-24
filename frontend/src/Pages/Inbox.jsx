import React, { useMemo, useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    Search,
    Send,
    Paperclip,
    Image,
    User,
    CheckCheck,
    MessageSquare,
    X,
    ShoppingBag,
    ShoppingCart,
    RefreshCw,
    Plus,
    CalendarDays,
    MapPin,
    Mail,
    MessageCircle,
    Pin,
    PinOff,
    Trash2,
    Sparkles,
    ArrowLeft,
    Loader2,
    AlertCircle,
    RotateCcw,
    ExternalLink,
    AlertTriangle,
} from "lucide-react";
import {
    WhatsAppIcon,
    InstagramIcon,
    FacebookIcon,
    TelegramIcon,
    TikTokIcon,
    XIcon,
    SocialIcon,
    Dialog,
    Button,
    Input,
    Label,
    Select,
    toast,
} from "../Components/ui";
import { api, resolveMediaUrl } from "../service/api";
import CustomerAvatar from "../Components/CustomerAvatar";
import { useConversations } from "../hooks/useConversations";
import { useAIChat } from "../hooks/useAIChat";
import { useSettings } from "../hooks/useSettings";
import { useProducts } from "../hooks/useProducts";
import { useOrders } from "../hooks/useOrders";
import { useCustomers } from "../hooks/useCustomers";
import { formatMoney } from "../utils/format";
import legalChatWallpaper from "../assets/legal-chat-wallpaper.svg";

const chatWallpaperStyle = {
    backgroundImage: `url(${legalChatWallpaper})`,
    backgroundRepeat: "repeat",
    backgroundSize: "480px 480px",
    backgroundPosition: "top left",
    backgroundColor: "#f7faff",
};

/* =========================================================
 CHANNEL BADGE & STYLES (WhatsApp, Telegram, IG, FB, Web)
========================================================= */

const getChannelBadge = (channel) => {
    const norm = String(channel || "Website").toLowerCase();

    if (norm.includes("whatsapp")) {
        return {
            label: "WhatsApp",
            style:
                "bg-emerald-50 text-[hsl(var(--success))] border-emerald-200",
            dot: "bg-[hsl(var(--success))]",
            avatar: "bg-[hsl(var(--success))]",
            icon: WhatsAppIcon,
        };
    }
    if (norm.includes("telegram")) {
        return {
            label: "Telegram",
            style:
                "bg-sky-50 text-sky-700 border-sky-200",
            dot: "bg-sky-500",
            avatar: "bg-sky-500",
            icon: TelegramIcon,
        };
    }
    if (norm.includes("instagram")) {
        return {
            label: "Instagram",
            style:
                "bg-pink-50 text-pink-700 border-pink-200",
            dot: "bg-pink-500",
            avatar: "bg-pink-500",
            icon: InstagramIcon,
        };
    }
    if (norm.includes("facebook")) {
        return {
            label: "Facebook",
            style:
                "bg-blue-50 text-[hsl(var(--primary))] border-blue-200",
            dot: "bg-[hsl(var(--primary))]",
            avatar: "bg-blue-500",
            icon: FacebookIcon,
        };
    }
    if (norm.includes("tiktok")) {
        return {
            label: "TikTok",
            style:
                "bg-slate-100 text-slate-900 border-slate-300",
            dot: "bg-slate-900",
            avatar: "bg-slate-500",
            icon: TikTokIcon,
        };
    }
    if (norm.includes("twitter") || norm.includes("x")) {
        return {
            label: "X (Twitter)",
            style:
                "bg-slate-100 text-slate-900 border-slate-300",
            dot: "bg-slate-900",
            avatar: "bg-slate-500",
            icon: XIcon,
        };
    }
    // Website / storefront / AI Test visitors engage through a chat, so the
    // badge is a chat bubble rather than a globe (real channels keep their icon).
    return {
        label: "Website",
        style:
            "bg-blue-50 text-blue-700 border-blue-200",
        dot: "bg-blue-500",
        avatar: "bg-blue-500",
        icon: MessageCircle,
    };
};

/* =========================================================
 CHANNEL FILTERS (fullapp-style chips with counts)
 ========================================================= */
const CHANNEL_FILTERS = [
    { label: "All", value: "All" },
    { label: "WhatsApp", value: "WhatsApp" },
    { label: "Instagram", value: "Instagram" },
    { label: "Facebook", value: "Facebook" },
    { label: "TikTok", value: "TikTok" },
    { label: "Website", value: "Website" },
];

/* =========================================================
 CUSTOMER DETAILS PANEL (fullapp-style cards)
========================================================= */
const CustomerPanelContent = ({ conversation, catalogMap, currency, profilePath, onCreateOrderFromProduct }) => {
    const orders = Array.isArray(conversation.orders) ? conversation.orders : [];
    const conversationsCount = Number(conversation.customerConversations ?? 1) || 1;
    const discussed = Array.isArray(conversation.productsDiscussed)
        ? conversation.productsDiscussed
        : [];

    const viewedProducts = discussed.slice(0, 3).map((name) => ({
        name,
        product: catalogMap.get(String(name).toLowerCase().trim()),
    }));

    return (
        <div className="space-y-3">
            {/* Profile card */}
            <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-col items-center text-center">
                    <div className="relative">
                        <CustomerAvatar
                            src={conversation.avatarUrl}
                            initials={conversation.initials || "C"}
                            name={conversation.name}
                            colorClass={getChannelBadge(conversation.channel).avatar}
                            size="lg"
                            className="shadow-sm"
                        />
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-background">
                            <SocialIcon name={conversation.channel} size={13} />
                        </span>
                    </div>
                    <h2 className="mt-2 text-sm font-bold text-foreground truncate max-w-full">
                        {conversation.name}
                    </h2>
                    <p className="flex items-center gap-1 text-[11px] text-[hsl(var(--success))]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--success))]" />
                        online
                    </p>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                    {conversation.phone && conversation.phone !== "—" && (
                        <p className="flex items-center gap-2">
                            <MessageCircle className="h-3.5 w-3.5 shrink-0 text-green-500" />
                            <span className="truncate">{conversation.phone}</span>
                        </p>
                    )}
                    {conversation.email && conversation.email !== "—" && (
                        <p className="flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                            <span className="truncate">{conversation.email}</span>
                        </p>
                    )}
                    {conversation.location && conversation.location !== "—" && (
                        <p className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                            <span className="truncate">{conversation.location}</span>
                        </p>
                    )}
                </div>

                <Link
                    to={profilePath}
                    className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg border border-border py-1.5 text-xs font-medium text-primary transition-colors hover:bg-accent cursor-pointer"
                >
                    View Full Profile <ExternalLink className="h-3 w-3" />
                </Link>
            </div>

            {/* Customer Activity */}
            <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Customer Activity
                </h3>
                <div className="divide-y divide-border">
                    <div className="flex items-center gap-2.5 py-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <ShoppingCart className="h-3.5 w-3.5" />
                        </span>
                        <p className="text-sm font-semibold tabular-nums text-foreground">
                            {orders.length}{" "}
                            <span className="ml-1 font-normal text-muted-foreground">Orders</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 py-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <MessageSquare className="h-3.5 w-3.5" />
                        </span>
                        <p className="text-sm font-semibold tabular-nums text-foreground">
                            {conversationsCount}{" "}
                            <span className="ml-1 font-normal text-muted-foreground">Conversations</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-2.5 py-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <CalendarDays className="h-3.5 w-3.5" />
                        </span>
                        <p className="text-sm font-semibold tabular-nums text-foreground">
                            {conversation.time || "—"}{" "}
                            <span className="ml-1 font-normal text-muted-foreground">Last activity</span>
                        </p>
                    </div>
                </div>
            </div>

            {/* Products Viewed */}
            <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Products Viewed
                </h3>
                {viewedProducts.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No products viewed yet.</p>
                ) : (
                    <div className="space-y-2.5">
                        {viewedProducts.map((p, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => onCreateOrderFromProduct(p.product?.id)}
                                title={`Create order for ${p.name}`}
                                className="flex w-full items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-accent cursor-pointer"
                            >
                                {p.product?.image ? (
                                    <img
                                        src={resolveMediaUrl(p.product.image)}
                                        alt={p.name}
                                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                    />
                                ) : (
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
                                        {String(p.name)[0]?.toUpperCase()}
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-foreground">
                                        {p.name}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                        {p.product?.price
                                            ? `${currency} ${Number(p.product.price).toFixed(2)}`
                                            : "In catalog"}
                                    </p>
                                </div>
                                <span className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-primary">
                                    <ShoppingBag className="h-3.5 w-3.5" />
                                    Create order
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Recent Orders */}
            <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Recent Orders
                </h3>
                {orders.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No orders yet.</p>
                ) : (
                    <div className="space-y-2.5">
                        {orders.slice(0, 4).map((o, i) => (
                            <div key={o.id || i} className="text-xs">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-foreground truncate">
                                        {o.product || o.id || "Order"}
                                    </span>
                                    <span className="font-bold text-foreground shrink-0">{o.amount}</span>
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-2">
                                    <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                                        {o.status || "Completed"}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <Link
                to="/orders"
                className="flex w-full items-center justify-center gap-1 rounded-lg border border-border py-1.5 text-xs font-medium text-primary transition-colors hover:bg-accent cursor-pointer"
            >
                View all orders <ExternalLink className="h-3 w-3" />
            </Link>
        </div>
    );
};

/* =========================================================
 INBOX COMPONENT — FIXED VIEWPORT 3-PANE LAYOUT
 ========================================================= */

const TypewriterText = ({ text = "", onDone }) => {
    const onDoneRef = useRef(onDone);
    useEffect(() => {
        onDoneRef.current = onDone;
    }, [onDone]);
    useEffect(() => {
        onDoneRef.current?.();
    }, []);
    return <>{text || ""}</>;
};

/* =========================================================
 CREATE ORDER DIALOG (ported from the Orders page modal)
========================================================= */
const CreateOrderDialog = ({
    open,
    defaultCustomerId,
    defaultProductId,
    customers,
    products,
    currency,
    onClose,
    onSubmit,
    submitting,
}) => {
    const [customerId, setCustomerId] = useState(defaultCustomerId || "");
    const [shippingFee, setShippingFee] = useState(0);
    const [lines, setLines] = useState([{ productId: defaultProductId || "", quantity: 1 }]);

    const updateLine = (index, patch) => {
        setLines((previous) =>
            previous.map((line, i) => (i === index ? { ...line, ...patch } : line))
        );
    };

    const addLine = () =>
        setLines((previous) => [...previous, { productId: "", quantity: 1 }]);

    const removeLine = (index) =>
        setLines((previous) => previous.filter((_, i) => i !== index));

    const subtotal = lines.reduce((sum, line) => {
        const product = products.find((p) => p.id === line.productId);
        return sum + (Number(product?.price) || 0) * (Number(line.quantity) || 1);
    }, 0);

    const canSubmit = Boolean(customerId && lines.some((line) => line.productId));

    return (
        <Dialog
            open={open}
            onClose={onClose}
            title="Create order"
            description="Add a customer and their products."
        >
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label>Customer</Label>
                    <Select
                        value={customerId}
                        onChange={(event) => setCustomerId(event.target.value)}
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
                    {lines.map((line, index) => (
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
                                        label: `${product.name} — ${formatMoney(product.price || 0, currency)}`,
                                    }))}
                                    aria-label={`Product ${index + 1}`}
                                />
                            </div>
                            <Input
                                type="number"
                                min={1}
                                value={line.quantity}
                                onChange={(event) =>
                                    updateLine(index, {
                                        quantity: Math.max(1, Number(event.target.value) || 1),
                                    })
                                }
                                className="w-20"
                                aria-label={`Quantity ${index + 1}`}
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 text-destructive"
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
                            min={0}
                            value={shippingFee}
                            onChange={(event) =>
                                setShippingFee(Math.max(0, Number(event.target.value) || 0))
                            }
                        />
                    </div>
                    <div className="flex items-end pb-1">
                        <p className="text-sm text-muted-foreground">
                            Total:{" "}
                            <span className="text-lg font-bold text-foreground">
                                {formatMoney(subtotal + shippingFee, currency)}
                            </span>
                        </p>
                    </div>
                </div>

                <Button
                    type="button"
                    className="w-full gap-1.5"
                    disabled={!canSubmit || submitting}
                    onClick={() => onSubmit({ customerId, lines, shippingFee })}
                >
                    {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <ShoppingBag className="h-4 w-4" />
                    )}
                    Create order
                </Button>
            </div>
        </Dialog>
    );
};

const Inbox = () => {
    const {
        conversations = [],
        setConversations,
        loading,
        error,
        refetch,
        selectConversation,
        sendMessage: apiSendMessage,
        reopenConversation: apiReopenConversation,
        deleteConversation,
        togglePin,
        openSimulation,
        resetSimulation,
        takeOver: apiTakeOver,
        returnToAI: apiReturnToAI,
        sendingStates = {},
        isOnline,
    } = useConversations();

    const { sendToAI } = useAIChat();
    const { settings } = useSettings();
    const { products = [] } = useProducts();

    const currency = settings?.general?.currency || "GHS";
    const timezone = settings?.general?.timezone || "Africa/Accra";
    const aiEnabled = settings?.ai?.enabled ?? true;
    const autoReply = settings?.ai?.autoReply ?? true;

    const [selectedId, setSelectedId] = useState(null);
    const [searchParams] = useSearchParams();
    const conversationParam = searchParams.get("conversation");
    const appliedConversationParamRef = useRef(null);
    const [search, setSearch] = useState("");
    const [message, setMessage] = useState("");
    const [showCustomerPanel, setShowCustomerPanel] = useState(false);
    const [deletePending, setDeletePending] = useState(false);
    const [resetPending, setResetPending] = useState(false);
    const [channelFilter, setChannelFilter] = useState("All");
    const [unreadOnly, setUnreadOnly] = useState(false);
    const [openOnly, setOpenOnly] = useState(false);
    const [mobileView, setMobileView] = useState("list"); // 'list' | 'chat'
    const [aiTestPending, setAiTestPending] = useState(false);

    // Newly-arrived AI replies are revealed with the fullapp typing effect
    const [animateMsgIds, setAnimateMsgIds] = useState(() => new Set());

    const messagesEndRef = useRef(null);
    // Guards against firing duplicate AI replies for the same incoming message.
    // Keyed on conversation + message count + content (not the message id): the
    // optimistic id (Date.now()) differs from the backend-assigned id, so keying
    // on id alone re-fires once the conversation is refreshed from the server.
    const aiRequestedForRef = useRef(new Set());
    // True while switching a human-taken-over chat back to the AI.
    const [aiModePending, setAiModePending] = useState(false);

    // Order creation (ported from the Orders page modal)
    const { createOrder } = useOrders();
    const { customers = [] } = useCustomers();
    const [orderOpen, setOrderOpen] = useState(false);
    const [orderProductId, setOrderProductId] = useState("");
    const [orderSubmitting, setOrderSubmitting] = useState(false);

    // Map real products from catalog for instant photo & price lookup
    const catalogMap = useMemo(() => {
        const map = new Map();
        if (Array.isArray(products)) {
            products.forEach((p) => {
                if (p.name) map.set(p.name.toLowerCase().trim(), p);
                if (p.id) map.set(p.id, p);
            });
        }
        return map;
    }, [products]);

    // Selected Conversation
    const selectedConversation = useMemo(() => {
        return conversations.find((c) => c.id === selectedId) || null;
    }, [conversations, selectedId]);

    // Safe fallback to ensure the three-pane shell never crashes
    const activeConversation = selectedConversation || {
        id: null,
        name: "No conversation selected",
        initials: "—",
        status: "offline",
        channel: "Inbox",
        mode: "none",
        conversationStatus: "idle",
        messages: [],
        productsDiscussed: [],
        orders: [],
        phone: "—",
        email: "—",
        location: "—",
    };

    const hasSelectedConversation = Boolean(selectedConversation);
    const isSimulation = activeConversation.isSimulation === true;

    // Product cards belong at the moment the products were first discussed (or
    // directly under a shared image), never glued to the bottom of the chat —
    // a bottom-glued grid hides every newer message above it and forces the
    // reader to keep scrolling up to see the latest agent response.
    const cardsByMessage = useMemo(() => {
        const byIndex = new Map();
        const msgs = activeConversation.messages || [];
        const names = activeConversation.productsDiscussed || [];
        const norm = (s) =>
            String(s || "").toLowerCase().replace(/[\u2018\u2019]/g, "'");
        names.forEach((name) => {
            const needle = norm(name).trim();
            if (!needle) return;
            for (let i = 0; i < msgs.length; i++) {
                if (norm(msgs[i].content).includes(needle)) {
                    if (!byIndex.has(i)) byIndex.set(i, []);
                    byIndex.get(i).push(name);
                    return;
                }
            }
        });
        return byIndex;
    }, [activeConversation.messages, activeConversation.productsDiscussed]);

    // Deep link: open the conversation from ?conversation= (used by notification clicks)
    useEffect(() => {
        (async () => {
            await Promise.resolve();
            if (
                conversationParam &&
                appliedConversationParamRef.current !== conversationParam
            ) {
                const target = conversations.find(
                    (c) => c.id === conversationParam
                );
                if (target) {
                    appliedConversationParamRef.current = conversationParam;
                    setSelectedId(target.id);
                    selectConversation(target.id);
                    return;
                }
            }

            // Auto-select first conversation on initial load if available
            if (conversations.length > 0 && !selectedId) {
                const firstId = conversations[0].id;
                setSelectedId(firstId);
                selectConversation(firstId);
            }
        })();
    }, [conversations, selectedId, conversationParam, selectConversation]);

    // Auto-scroll to bottom of messages
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [activeConversation.messages]);

    // Lock parent layout scrolling so only the 3 panes can scroll independently
    useEffect(() => {
        const mainEl = document.querySelector("main");
        if (mainEl) {
            const prevOverflow = mainEl.style.overflow;
            mainEl.style.overflow = "hidden";
            return () => {
                mainEl.style.overflow = prevOverflow;
            };
        }
    }, []);

    /* =======================================================
    FILTERING & SEARCH
    ======================================================= */
    const filteredConversations = useMemo(() => {
        const query = search.toLowerCase().trim();

        return conversations.filter((conversation) => {
            const name = String(conversation.name || "").toLowerCase();
            const lastMsg = String(conversation.lastMessage || "").toLowerCase();
            const ch = String(conversation.channel || "").toLowerCase();

            const matchesSearch =
                !query ||
                name.includes(query) ||
                lastMsg.includes(query) ||
                ch.includes(query);

            const matchesChannel =
                channelFilter === "All" ||
                ch.includes(channelFilter.toLowerCase());

            const matchesUnread =
                !unreadOnly || Number(conversation.unread || 0) > 0;

            const matchesOpen =
                !openOnly ||
                String(conversation.conversationStatus || "").toLowerCase() !==
                    "resolved";

            return matchesSearch && matchesChannel && matchesUnread && matchesOpen;
        });
    }, [conversations, search, channelFilter, unreadOnly, openOnly]);

    // Per-channel conversation counts for the filter chips (All + each channel)
    const channelCounts = useMemo(() => {
        const counts = { All: conversations.length };
        CHANNEL_FILTERS.forEach((f) => {
            if (f.value !== "All") counts[f.value] = 0;
        });
        for (const c of conversations) {
            const ch = String(c.channel || "").toLowerCase();
            CHANNEL_FILTERS.forEach((f) => {
                if (f.value !== "All" && ch.includes(f.value.toLowerCase())) {
                    counts[f.value] += 1;
                }
            });
        }
        return counts;
    }, [conversations]);

    /* =======================================================
    SELECTION & NAVIGATION
    ======================================================= */
    const handleSelectConversation = (id) => {
        setSelectedId(id);
        selectConversation(id);
        setMobileView("chat");
    };

    const goBackToList = () => {
        setMobileView("list");
    };

    /* =======================================================
    AI TEST — open a sandboxed conversation to try the agent
    ======================================================= */
    const handleOpenAITest = async () => {
        if (aiTestPending) return;
        setAiTestPending(true);
        try {
            const created = await openSimulation();
            if (created?.id) {
                setSelectedId(created.id);
                selectConversation(created.id);
                setMobileView("chat");
            }
        } catch (err) {
            console.error("Failed to open AI test conversation:", err);
        } finally {
            setAiTestPending(false);
        }
    };

    /* =======================================================
    SEND MESSAGE
    ======================================================= */
    const handleSendMessage = async (event) => {
        event.preventDefault();
        const trimmed = message.trim();
        if (!trimmed || !hasSelectedConversation) return;

        setMessage("");

        try {
            if (isSimulation) {
                // Sandbox: the seller plays the customer so the agent can be tested.
                await apiSendMessage(selectedConversation.id, trimmed, "customer");
            } else {
                // Replying from a real chat hands it to a human: the AI stops
                // answering until it is switched back on ("Let AI answer").
                if (selectedConversation.mode !== "human") {
                    await apiTakeOver(selectedConversation.id);
                }
                await apiSendMessage(selectedConversation.id, trimmed, "human");
            }
        } catch (err) {
            console.error("Failed to send message:", err);
            setMessage(trimmed);
            toast.error(err instanceof Error ? err.message : "Couldn't send that message");
        }
    };

    /* =======================================================
    LET AI ANSWER (switch a human-taken-over chat back to AI)
    ======================================================= */
    const handleLetAiAnswer = async () => {
        if (!selectedId || aiModePending) return;
        setAiModePending(true);
        try {
            await apiReturnToAI(selectedId);
        } catch (err) {
            console.error("Failed to switch AI back on:", err);
        } finally {
            setAiModePending(false);
        }
    };

    /* =======================================================
    CONVERSATION ACTIONS
    ======================================================= */
    const handleReopenConversation = async () => {
        if (!selectedId) return;
        try {
            await apiReopenConversation(selectedId);
        } catch (err) {
            console.error("Failed to reopen conversation:", err);
        }
    };

    const handleDeleteConversation = async () => {
        if (!selectedId) return;
        const name = activeConversation.name || "this customer";
        const confirmed = window.confirm(
            `Delete the conversation with ${name}?\n\nIt will be removed from your inbox. The customer record and their order history are kept. This cannot be undone.`
        );
        if (!confirmed) return;
        setDeletePending(true);
        try {
            await deleteConversation(selectedId);
            setSelectedId(null);
            setMobileView("list");
        } catch (err) {
            console.error("Failed to delete conversation:", err);
        } finally {
            setDeletePending(false);
        }
    };

    const handleTogglePin = async () => {
        if (!selectedId) return;
        try {
            await togglePin(selectedId);
        } catch (err) {
            console.error("Failed to pin conversation:", err);
        }
    };

    const handleResetTest = async () => {
        if (!selectedId) return;
        setResetPending(true);
        try {
            await resetSimulation(selectedId);
        } catch (err) {
            console.error("Failed to reset AI test conversation:", err);
        } finally {
            setResetPending(false);
        }
    };

    // Pre-select the conversation's customer (match on phone, email, then name).
    const orderDefaultCustomerId = useMemo(() => {
        const phone = String(activeConversation.phone || "").trim();
        const email = String(activeConversation.email || "").trim().toLowerCase();
        const name = String(activeConversation.name || "").trim().toLowerCase();
        if (phone && phone !== "—") {
            const byPhone = customers.find(
                (customer) => String(customer.phone || "").trim() === phone
            );
            if (byPhone) return byPhone.id;
        }
        if (email && email !== "—") {
            const byEmail = customers.find(
                (customer) =>
                    String(customer.email || "").trim().toLowerCase() === email
            );
            if (byEmail) return byEmail.id;
        }
        if (name) {
            const byName = customers.find(
                (customer) =>
                    String(customer.name || "").trim().toLowerCase() === name
            );
            if (byName) return byName.id;
        }
        return "";
    }, [customers, activeConversation.phone, activeConversation.email, activeConversation.name]);

    const profilePath = orderDefaultCustomerId
        ? `/customers/${orderDefaultCustomerId}`
        : "/customers";

    const handleOpenCreateOrder = (productId = "") => {
        setOrderProductId(productId);
        setOrderOpen(true);
    };

    const handleCreateOrder = async ({ customerId, lines, shippingFee }) => {
        const selectedLines = lines.filter((line) => line.productId);
        if (!customerId || selectedLines.length === 0) return;

        const customerName =
            (customers.find((customer) => customer.id === customerId) || {}).name || "";

        const items = selectedLines.map((line) => {
            const product = products.find((p) => p.id === line.productId) || {};
            const quantity = Math.max(1, Number(line.quantity) || 1);
            return {
                productId: line.productId,
                name: product.name || "Item",
                quantity,
                price: Number(product.price) || 0,
            };
        });

        const fee = Math.max(0, Number(shippingFee) || 0);
        const subtotal = items.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );

        setOrderSubmitting(true);
        try {
            await createOrder({
                customerId,
                customerName,
                productId: items[0].productId,
                productName: items.map((item) => item.name).join(" + "),
                price: subtotal + fee,
                quantity: 1,
                items,
                shippingFee: fee,
            });
            toast.success("Order created");
            setOrderOpen(false);
        } catch (err) {
            console.error("Failed to create order:", err);
            toast.error("Failed to create order");
        } finally {
            setOrderSubmitting(false);
        }
    };

    /* =======================================================
    AI AUTOMATIC RESPONSE HANDLING
    ======================================================= */
    useEffect(() => {
        if (!aiEnabled || !autoReply) return;
        // Server now auto-replies for AI mode; skip frontend to avoid duplicates.
        if (selectedConversation?.mode === "ai") return;
        if (
            selectedConversation &&
            Array.isArray(selectedConversation.messages) &&
            selectedConversation.messages.length > 0
        ) {
            const lastMessage =
                selectedConversation.messages[
                selectedConversation.messages.length - 1
                ];

            // Respond only to incoming customer messages while autopilot is on
            // (never to the seller's own human replies after re-enabling AI).
            // Messages with an external_id arrived from a channel webhook - the
            // backend pipeline already answers those, so firing here as well
            // would post a second, differently-styled reply.
            if (lastMessage && lastMessage.sender === "customer" && !lastMessage.external_id) {
                const hasAIResponse = selectedConversation.messages.some(
                    (msg, idx) =>
                        msg.sender === "ai" &&
                        idx > selectedConversation.messages.indexOf(lastMessage)
                );

                const messages = selectedConversation.messages;
                const requestKey = `${selectedConversation.id}::${messages.length}::${lastMessage.content}`;
                if (!hasAIResponse && !aiRequestedForRef.current.has(requestKey)) {
                    aiRequestedForRef.current.add(requestKey);
                    // Bound the set so it can't grow without limit.
                    if (aiRequestedForRef.current.size > 200) {
                        const iter = aiRequestedForRef.current.values();
                        aiRequestedForRef.current.delete(iter.next().value);
                    }
                    const conversationHistory = messages
                        // History is prior turns only: the message being sent
                        // is supplied separately and must not appear twice.
                        .slice(0, -1)
                        .slice(-6)
                        .map((msg) => ({
                            id: msg.id,
                            sender: msg.sender,
                            content: msg.content,
                            time: msg.time,
                        }));

                    sendToAI(
                        lastMessage.content,
                        selectedConversation.id,
                        conversationHistory
                    )
                        .then((aiResponse) => {
                            if (
                                aiResponse.requiresHandoff &&
                                selectedConversation.isSimulation !== true
                            ) {
                                setConversations((current) =>
                                    current.map((conv) =>
                                        conv.id === selectedId
                                            ? {
                                                ...conv,
                                                mode: "handoff",
                                                conversationStatus: "handed_off",
                                                needsHuman: true,
                                                handoffReason: aiResponse.handoffReason || null,
                                            }
                                            : conv
                                    )
                                );
                            } else {
                                const aiMessage = {
                                    id: Date.now(),
                                    sender: "ai",
                                    content:
                                        aiResponse.response ||
                                        aiResponse.handoffReason ||
                                        "",
                                    paymentLink: aiResponse.paymentLink || null,
                                    time: new Date().toLocaleTimeString([], {
                                        hour: "numeric",
                                        minute: "2-digit",
                                        timeZone: timezone,
                                    }),
                                };

                                // Persist the AI reply so it survives a refresh
                                // (backend /chat does not store messages itself).
                                api.conversations
                                    .sendMessage(selectedId, aiResponse.response, "ai")
                                    .catch(() => {});

                                // Reveal this fresh reply with the fullapp typing
                                // effect - except in the AI test sandbox, where the
                                // reply must render exactly like a channel reply
                                // (whole message, no typing) for style parity.
                                if (selectedConversation.isSimulation !== true) {
                                    setAnimateMsgIds((prev) => {
                                        const next = new Set(prev);
                                        next.add(aiMessage.id);
                                        return next;
                                    });
                                }

                                setConversations((current) =>
                                    current.map((conv) =>
                                        conv.id === selectedId
                                            ? {
                                                ...conv,
                                                lastMessage: aiResponse.response,
                                                time: aiMessage.time,
                                                messages: [...(conv.messages || []), aiMessage],
                                            }
                                            : conv
                                    )
                                );
                            }
                        })
                        .catch((err) => {
                            console.error("AI response error:", err);
                        });
                }
            }
        }
    }, [
        selectedConversation?.messages,
        selectedConversation?.mode,
        selectedId,
        sendToAI,
        aiEnabled,
        autoReply,
        timezone,
        setConversations,
        selectedConversation,
    ]);

    return (
        /* 
        LAYOUT GUARANTEE:
        The layout removes page padding for the inbox route, so this container
        is edge-to-edge. It fills the available height and never scrolls the
        page; only the 3 inner panes scroll independently.
        */
        <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[hsl(var(--background))]">
            {/* =====================================================
 THREE-PANE BODY (NO PAGE OVERFLOW)
 ====================================================== */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
                {/* ===================================================
 PANE 1 (LEFT): CONVERSATION LIST (INDEPENDENT SCROLL)
 ==================================================== */}
                <aside
                    className={`
 h-full min-h-0 w-full md:w-[280px] shrink-0 flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card))] overflow-hidden
 ${mobileView === "list" ? "flex" : "hidden md:flex"}
 `}
                >
                    {/* Fixed Header: Inbox title + AI Test + search + filters */}
                    <div className="shrink-0 p-3.5 border-b border-[hsl(var(--border))] space-y-2.5 bg-[hsl(var(--card))]">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="flex items-center gap-2 text-sm font-bold text-[hsl(var(--foreground))]">
                                Inbox
                                {conversations.length > 0 && (
                                    <span className="rounded-full bg-[hsl(var(--muted))] px-2 py-0.5 text-[10px] font-semibold text-[hsl(var(--muted-foreground))]">
                                        {conversations.length}
                                    </span>
                                )}
                            </h2>
                            <button
                                type="button"
                                onClick={handleOpenAITest}
                                disabled={aiTestPending}
                                title="Open a sandboxed conversation to test the AI agent"
                                className="inline-flex items-center gap-1 rounded-full bg-[hsl(var(--muted))] px-2 py-0.5 text-[11px] font-semibold text-[hsl(var(--muted-foreground))] transition hover:bg-[hsl(var(--border))] disabled:opacity-50 cursor-pointer"
                            >
                                {aiTestPending ? (
                                    <Loader2 size={12} className="animate-spin" />
                                ) : (
                                    <Sparkles size={12} />
                                )}
                                AI Test
                            </button>
                        </div>

                        <div className="relative">
                            <Search
                                size={14}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))] pointer-events-none"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search conversations..."
                                className="h-8 w-full rounded-lg bg-[hsl(var(--muted))] pl-8 pr-3 text-xs text-[hsl(var(--foreground))] outline-none placeholder:text-[hsl(var(--muted-foreground))] focus:ring-1 focus:ring-[hsl(var(--primary))] transition"
                            />
                        </div>

                        {/* Channel + Unread/Open filter chips (fullapp style) */}
                        <div className="flex flex-wrap gap-1">
                            {CHANNEL_FILTERS.map((f) => (
                                <button
                                    key={f.value}
                                    type="button"
                                    onClick={() => setChannelFilter(f.value)}
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                                        channelFilter === f.value
                                            ? "bg-[hsl(var(--primary))] text-white"
                                            : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--border))]"
                                    }`}
                                >
                                    {f.value !== "All" && (
                                        <SocialIcon
                                            name={f.value}
                                            size={12}
                                            colorMode={channelFilter === f.value ? "monochrome" : "colored"}
                                        />
                                    )}
                                    {f.label}
                                    <span className="text-[10px] opacity-70">
                                        {channelCounts[f.value] ?? 0}
                                    </span>
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={() => setUnreadOnly((v) => !v)}
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                                    unreadOnly
                                        ? "bg-[hsl(var(--primary))] text-white"
                                        : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--border))]"
                                }`}
                            >
                                Unread
                            </button>
                            <button
                                type="button"
                                onClick={() => setOpenOnly((v) => !v)}
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                                    openOnly
                                        ? "bg-[hsl(var(--primary))] text-white"
                                        : "bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--border))]"
                                }`}
                            >
                                Open
                            </button>
                        </div>
                    </div>

                    {/* SCROLL AREA 1: Only conversation list scrolls */}
                    <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[hsl(var(--border))]">
                        {loading ? (
                            <div className="p-8 text-center space-y-2.5">
                                <Loader2
                                    size={24}
                                    className="mx-auto text-[hsl(var(--primary))] animate-spin"
                                />
                                <p className="text-xs font-medium text-[hsl(var(--muted-foreground))]">
                                    Loading conversations...
                                </p>
                            </div>
                        ) : error && conversations.length === 0 ? (
                            <div className="p-6 text-center space-y-2">
                                <AlertCircle size={24} className="mx-auto text-[hsl(var(--destructive))]" />
                                <p className="text-xs font-semibold text-[hsl(var(--foreground))]">
                                    Failed to load conversations
                                </p>
                                <p className="text-[11px] text-[hsl(var(--muted-foreground))]">{error}</p>
                                <button
                                    type="button"
                                    onClick={refetch}
                                    className="mt-2 text-xs font-semibold text-[hsl(var(--primary))] hover:underline inline-flex items-center gap-1"
                                >
                                    <RotateCcw size={12} />
                                    <span>Retry</span>
                                </button>
                            </div>
                        ) : (
                            <>
                                {(error || !isOnline) && conversations.length > 0 && !isSimulation && (
                                    <div className="p-3 border-b border-amber-200 bg-amber-50/50">
                                        <div className="flex items-center gap-2 text-xs font-medium text-amber-700">
                                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100">
                                                <AlertTriangle size={12} />
                                            </span>
                                            <span>{!isOnline ? "Offline — showing saved data" : error}</span>
                                            {isOnline && error && (
                                                <button
                                                    type="button"
                                                    onClick={refetch}
                                                    className="ml-auto text-xs font-semibold text-amber-700 hover:underline inline-flex items-center gap-1"
                                                >
                                                    <RotateCcw size={11} />
                                                    <span>Retry</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )}
                                {filteredConversations.length === 0 ? (
                                    <div className="p-8 text-center space-y-2">
                                        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]">
                                            <Search size={18} />
                                        </div>
                                        <p className="text-xs font-semibold text-[hsl(var(--foreground))]">
                                            No conversations found
                                        </p>
                                        <p className="text-[11px] text-[hsl(var(--muted-foreground))]">
                                            Try another filter or search term.
                                        </p>
                                    </div>
                                ) : (
                                    filteredConversations.map((conv) => {
                                        const isSelected = conv.id === selectedId;
                                        const channelBadge = getChannelBadge(conv.channel);
                                        const unreadCount = Number(conv.unread || 0);

                                        return (
                                            <button
                                                key={conv.id}
                                                type="button"
                                                onClick={() => handleSelectConversation(conv.id)}
                                                className={`group flex w-full items-start gap-3 border-b border-[hsl(var(--border))]/60 px-3 py-3 text-left transition-all duration-150 cursor-pointer ${isSelected
                                                    ? "border-l-[3px] border-l-[hsl(var(--primary))] bg-[hsl(var(--primary))]/[0.04]"
                                                    : "border-l-[3px] border-l-transparent hover:bg-[hsl(var(--muted))]/50"
                                                    }`}
                                            >
                                                {/* Customer avatar with channel badge overlay */}
                                                <div className="relative shrink-0">
                                                    <CustomerAvatar
                                                        src={conv.avatarUrl}
                                                        initials={conv.initials || "C"}
                                                        name={conv.name}
                                                        colorClass={channelBadge.avatar}
                                                        size="sm"
                                                    />
                                                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[hsl(var(--card))] shadow-sm">
                                                        <channelBadge.icon size={12} />
                                                    </span>
                                                </div>

                                                {/* Metadata & Message */}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="flex min-w-0 items-center gap-1">
                                                            {conv.pinned && (
                                                                <Pin size={11} className="shrink-0 text-primary" />
                                                            )}
                                                            <span className="truncate text-sm font-semibold text-[hsl(var(--foreground))]">
                                                                {conv.name || "Unknown"}
                                                            </span>
                                                            {conv.channel && (
                                                                <span className="shrink-0 rounded-full bg-[hsl(var(--muted))] px-1.5 py-0.5 text-[9px] font-medium text-[hsl(var(--muted-foreground))]">
                                                                    {conv.channel}
                                                                </span>
                                                            )}
                                                        </span>
                                                        <span className="shrink-0 text-[10px] text-[hsl(var(--muted-foreground))]">
                                                            {conv.time || ""}
                                                        </span>
                                                    </div>

                                                    <p
                                                        className={`mt-0.5 truncate text-xs ${unreadCount > 0
                                                            ? "font-medium text-[hsl(var(--foreground))]"
                                                            : "text-[hsl(var(--muted-foreground))]"
                                                            }`}
                                                    >
                                                        {conv.lastMessage || "No messages yet"}
                                                    </p>

                                                    {/* Mode badges */}
                                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                        {conv.isSimulation ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ai">
                                                                <Sparkles size={10} />
                                                                AI Test
                                                            </span>
                                                        ) : conv.mode === "ai" ? (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-ai-soft px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-ai">
                                                                <Sparkles size={10} />
                                                                AI
                                                            </span>
                                                        ) : null}
                                                        {conv.mode === "human" && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-600">
                                                                <User size={10} />
                                                                Agent
                                                            </span>
                                                        )}
                                                        {(conv.needsHuman || conv.mode === "handoff") && (
                                                            <span
                                                                className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700"
                                                                title={conv.handoffReason || "The customer needs a team member"}
                                                            >
                                                                <AlertTriangle size={10} />
                                                                Needs human
                                                            </span>
                                                        )}
                                                        {(conv.publicStorefront ||
                                                            String(conv.channel || "").toLowerCase() === "website") && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-blue-700">
                                                                <MessageCircle size={10} />
                                                                Storefront
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {unreadCount > 0 && (
                                                    <span className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[hsl(var(--primary))] px-1 text-[10px] font-bold text-white">
                                                        {unreadCount > 9 ? "9+" : unreadCount}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })
                                )}
                            </>
                        )}
                    </div>
                </aside>

                {/* ===================================================
 PANE 2 (CENTER): ACTIVE CHAT (INDEPENDENT SCROLL)
 ==================================================== */}
                <section
                    className={`
 h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background
 ${mobileView === "chat" ? "flex" : "hidden md:flex"}
 `}
                >
                    {/* Fixed Chat Header */}
                    <header className="shrink-0 h-16 border-b border-border bg-card px-4 sm:px-6 flex items-center justify-between z-10">
                        <div className="flex items-center gap-3 min-w-0">
                            {/* Mobile Back Button */}
                            <button
                                type="button"
                                onClick={goBackToList}
                                className="md:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                                aria-label="Back to conversations"
                            >
                                <ArrowLeft size={18} />
                            </button>

                            {/* Customer avatar with channel badge */}
                            <div className="relative shrink-0">
                                <CustomerAvatar
                                    src={activeConversation.avatarUrl}
                                    initials={activeConversation.initials || "C"}
                                    name={activeConversation.name}
                                    colorClass={getChannelBadge(activeConversation.channel).avatar}
                                    size="md"
                                />
                                <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-card shadow-sm">
                                    {(() => {
                                        const ChannelIcon = getChannelBadge(activeConversation.channel).icon;
                                        return <ChannelIcon size={12} />;
                                    })()}
                                </span>
                            </div>

                            {/* Customer info */}
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <h2 className="truncate text-sm font-bold text-foreground">
                                        {activeConversation.name || "Unknown"}
                                    </h2>
                                    {activeConversation.channel && (
                                        <span className="hidden shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground sm:inline-block">
                                            {activeConversation.channel}
                                        </span>
                                    )}
                                    {isSimulation && (
                                        <span className="hidden shrink-0 items-center gap-0.5 rounded-full bg-ai-soft px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ai sm:inline-flex">
                                            <Sparkles size={10} />
                                            AI Test Mode
                                        </span>
                                    )}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                    {isSimulation ? (
                                        <span className="truncate">
                                            Sandboxed — orders created here are test orders
                                        </span>
                                    ) : (
                                        <>
                                            <span className="capitalize">
                                                {activeConversation.status === "online"
                                                    ? "Online"
                                                    : "Offline"}
                                            </span>
                                            <span>•</span>
                                            <span className="capitalize">
                                                {String(
                                                    activeConversation.conversationStatus || "active"
                                                ).replace("_", " ")}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowCustomerPanel(true)}
                                title="Customer details"
                                aria-label="Open customer details"
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted lg:hidden cursor-pointer"
                            >
                                <User size={16} />
                            </button>
                            {isSimulation && (
                                <button
                                    type="button"
                                    onClick={handleResetTest}
                                    disabled={resetPending}
                                    title="Reset AI test conversation"
                                    aria-label="Reset AI test conversation"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted disabled:opacity-50 cursor-pointer"
                                >
                                    {resetPending ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <RotateCcw size={16} />
                                    )}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={refetch}
                                title="Refresh"
                                aria-label="Refresh conversations"
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted cursor-pointer"
                            >
                                <RefreshCw size={16} />
                            </button>
                            <button
                                type="button"
                                onClick={handleDeleteConversation}
                                disabled={deletePending}
                                title="Delete from inbox"
                                aria-label="Delete conversation"
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-destructive transition hover:bg-destructive/10 disabled:opacity-50 cursor-pointer"
                            >
                                {deletePending ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Trash2 size={16} />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={handleTogglePin}
                                title={activeConversation.pinned ? "Unpin conversation" : "Pin conversation"}
                                aria-label={activeConversation.pinned ? "Unpin conversation" : "Pin conversation"}
                                className={`flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-muted cursor-pointer ${activeConversation.pinned
                                    ? "text-primary"
                                    : "text-muted-foreground"
                                    }`}
                            >
                                {activeConversation.pinned ? (
                                    <PinOff size={16} />
                                ) : (
                                    <Pin size={16} />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOpenCreateOrder()}
                                title="Create order"
                                aria-label="Create order"
                                className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground transition hover:bg-muted cursor-pointer"
                            >
                                <ShoppingBag size={15} />
                                <span className="hidden xl:inline">Order</span>
                            </button>
                        </div>
                    </header>

                    {/* SCROLL AREA 2: Only message history scrolls */}
                    {!hasSelectedConversation ? (
                        <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-8 text-center" style={chatWallpaperStyle}>
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-3 shadow-xs">
                                <MessageSquare size={28} />
                            </div>
                            <h3 className="text-base font-bold text-slate-800">
                                {loading
                                    ? "Loading your inbox..."
                                    : error && conversations.length === 0
                                        ? "Inbox is offline"
                                        : "Select a conversation"}
                            </h3>
                            <p className="mt-1 text-xs text-slate-500 max-w-sm">
                                {loading
                                    ? "Connecting to message stream..."
                                    : error && conversations.length === 0
                                        ? "Couldn't connect to conversations service. The interface is ready to retry."
                                        : "Choose a customer from the left list to view chat history and start replying."}
                            </p>
                            {(error && conversations.length === 0) && (
                                <button
                                    type="button"
                                    onClick={refetch}
                                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] text-white px-4 py-2 text-xs font-semibold shadow-sm hover:bg-blue-700 transition"
                                >
                                    <RotateCcw size={14} />
                                    Retry Connection
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="chat-wallpaper min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-4 sm:px-5" style={chatWallpaperStyle}>
                            {/* Date Separator */}
                            <div className="mb-3 flex items-center justify-center">
                                <span className="rounded-full bg-slate-200/70 px-3 py-1 text-[10px] font-semibold text-slate-600">
                                    Today
                                </span>
                            </div>

                            {(error || !isOnline) && !isSimulation && (
                                <div className="mb-3 flex items-center justify-center px-4 py-2 border-b border-amber-200/50 bg-amber-50/50">
                                    <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
                                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100">
                                            <AlertTriangle size={10} />
                                        </span>
                                        <span>{!isOnline ? "Offline — showing saved data" : error}</span>
                                    </span>
                                </div>
                            )}

                            {/* Messages */}
                            {activeConversation.messages.map((item, idx) => {
                                const isCustomer = item.sender === "customer";
                                const isAI = item.sender === "ai";
                                const isHuman = item.sender === "human";
                                const isTestCustomer = isCustomer && isSimulation;

                                const cardsHere = cardsByMessage.get(idx);
                                return (
                                    <React.Fragment key={item.id}>
                                    <div
                                        className={`mb-2 flex ${isCustomer ? "justify-start" : "justify-end"
                                            }`}
                                    >
                                        <div className="max-w-[85%] sm:max-w-[72%] xl:max-w-[64%]">
                                            <div
                                                className={`break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm [overflow-wrap:anywhere] ${isCustomer
                                                    ? "rounded-bl-md border border-border bg-card text-foreground"
                                                    : isAI
                                                        ? "rounded-2xl border border-border bg-card text-foreground"
                                                        : "rounded-br-md border border-border bg-muted text-foreground"
                                                    }`}
                                            >
                                                {isAI && (
                                                    <span className="mb-1 flex items-center gap-1">
                                                        <span className="inline-flex items-center gap-0.5 rounded-full bg-ai-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ai">
                                                            <Sparkles className="h-2.5 w-2.5" /> AI
                                                        </span>
                                                    </span>
                                                )}
                                                {item.mediaUrl && (
                                                    <img
                                                        src={resolveMediaUrl(item.mediaUrl)}
                                                        alt=""
                                                        className="mb-2 max-h-48 rounded-lg object-cover"
                                                    />
                                                )}
                                                <p className="whitespace-pre-line">
                                                    {isAI && animateMsgIds.has(item.id) ? (
                                                        <TypewriterText
                                                            text={item.content}
                                                            onDone={() =>
                                                                setAnimateMsgIds((prev) => {
                                                                    const next = new Set(prev);
                                                                    next.delete(item.id);
                                                                    return next;
                                                                })
                                                            }
                                                        />
                                                    ) : (
                                                        item.content
                                                    )}
                                                </p>
                                                {item.paymentLink?.url && (
                                                    <a
                                                        href={item.paymentLink.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        {item.paymentLink.label || "Pay by card or bank"}
                                                    </a>
                                                )}
                                                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
                                                    {isTestCustomer && (
                                                        <span className="flex items-center gap-0.5 rounded-full bg-ai-soft px-1.5 py-0.5 font-bold uppercase tracking-wide text-ai">
                                                            <Sparkles className="h-2.5 w-2.5" /> Test customer
                                                        </span>
                                                    )}
                                                    <span>{item.time}</span>
                                                    {isHuman && <CheckCheck className="h-3 w-3" />}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    {cardsHere && (
                                        <DiscussedProductGrid
                                            names={cardsHere}
                                            catalogMap={catalogMap}
                                            currency={currency}
                                        />
                                    )}
                                    </React.Fragment>
                                );
                            })}

                            <div ref={messagesEndRef} />
                        </div>
                    )}

                    {/* Fixed Bottom Message Composer */}
                    <div
                        className="shrink-0 border-t border-border bg-card px-3 pt-3 sm:px-4 z-10"
                        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))" }}
                    >
                        {activeConversation.conversationStatus === "resolved" && (
                            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-muted px-3 py-2 border border-border text-xs">
                                <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                                    <CheckCheck size={14} className="text-success" />
                                    Conversation was marked resolved
                                </span>
                                <button
                                    type="button"
                                    onClick={handleReopenConversation}
                                    className="font-bold text-primary hover:underline cursor-pointer"
                                >
                                    Reopen
                                </button>
                            </div>
                        )}

                        {hasSelectedConversation &&
                            !isSimulation &&
                            activeConversation.needsHuman && (
                                <div className="mb-2.5 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
                                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                                    <span className="text-amber-700">
                                        <strong>This customer needs a person.</strong>
                                        {activeConversation.handoffReason
                                            ? ` ${activeConversation.handoffReason}`
                                            : " The assistant asked for a teammate."}
                                        {" "}Replying here will take over the chat.
                                    </span>
                                </div>
                            )}

                        {hasSelectedConversation &&
                            !isSimulation &&
                            (activeConversation.mode === "human" ||
                                activeConversation.mode === "handoff") && (
                                <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
                                    <span className="flex items-center gap-1.5 font-medium text-amber-600">
                                        <Sparkles size={14} className="shrink-0" />
                                        You're handling this chat as a team member. The AI stays off until you let it answer again.
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleLetAiAnswer}
                                        disabled={aiModePending}
                                        className="shrink-0 font-bold text-primary hover:underline disabled:opacity-60 cursor-pointer"
                                    >
                                        {aiModePending ? "Switching…" : "Let AI answer"}
                                    </button>
                                </div>
                            )}

                        <form onSubmit={handleSendMessage} className="w-full">
                            <div className="flex items-end gap-2">
                                <button
                                    type="button"
                                    title="Attach file"
                                    aria-label="Attach file"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted cursor-pointer"
                                >
                                    <Paperclip className="h-[18px] w-[18px]" />
                                </button>
                                <button
                                    type="button"
                                    title="Insert image"
                                    aria-label="Insert image"
                                    className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted sm:inline-flex cursor-pointer"
                                >
                                    <Image className="h-[18px] w-[18px]" />
                                </button>
                                <textarea
                                    value={message}
                                    onChange={(e) => {
                                        setMessage(e.target.value);
                                        e.target.style.height = "auto";
                                        e.target.style.height = `${e.target.scrollHeight}px`;
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSendMessage(e);
                                        }
                                    }}
                                    rows={1}
                                    disabled={!hasSelectedConversation || (!isOnline && !isSimulation)}
                                    placeholder={
                                        !hasSelectedConversation
                                            ? "Select a conversation to reply..."
                                            : !isOnline && !isSimulation
                                                ? "You're offline — reconnect to send messages"
                                                : isSimulation
                                                    ? "Ask the AI anything..."
                                                    : "Type a message..."
                                    }
                                    className="max-h-28 min-h-[40px] min-w-0 flex-1 resize-none overflow-y-auto rounded-xl bg-muted px-3 py-2 text-base leading-normal text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
                                />
                                <button
                                    type="submit"
                                    disabled={
                                        !hasSelectedConversation ||
                                        !message.trim() ||
                                        (!isOnline && !isSimulation) ||
                                        sendingStates[selectedId] === "sending"
                                    }
                                    aria-label="Send message"
                                    className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-primary-foreground shadow-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${sendingStates[selectedId] === "sending"
                                        ? "bg-amber-600"
                                        : sendingStates[selectedId] === "failed"
                                            ? "bg-rose-600"
                                            : "bg-primary hover:bg-primary/90"
                                        }`}
                                >
                                    {sendingStates[selectedId] === "sending" ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : sendingStates[selectedId] === "failed" ? (
                                        <RotateCcw size={16} />
                                    ) : (
                                        <Send size={16} />
                                    )}
                                    <span className="hidden sm:inline">
                                        {sendingStates[selectedId] === "sending"
                                            ? "Sending..."
                                            : sendingStates[selectedId] === "failed"
                                                ? "Retry"
                                                : "Send"}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>
                </section>

                {/* ===================================================
 PANE 3 (RIGHT): CUSTOMER DETAILS
 ==================================================== */}
                <aside className="hidden lg:flex h-full min-h-0 w-[280px] shrink-0 flex-col gap-3 overflow-y-auto border-l border-border bg-muted/30 p-3">
                    <CustomerPanelContent
                        conversation={activeConversation}
                        catalogMap={catalogMap}
                        currency={currency}
                        profilePath={profilePath}
                        onCreateOrderFromProduct={handleOpenCreateOrder}
                    />
                </aside>
                {showCustomerPanel && (
                    <div
                        className="fixed inset-0 z-50 flex justify-end lg:hidden"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Customer details"
                    >
                        <button
                            type="button"
                            aria-label="Close customer details"
                            onClick={() => setShowCustomerPanel(false)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />
                        <div className="relative flex w-full max-w-md shrink-0 flex-col bg-background shadow-popover">
                            <div className="flex h-14 min-h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCustomerPanel(false)}
                                    aria-label="Back to conversation"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted cursor-pointer"
                                >
                                    <ArrowLeft size={18} />
                                </button>
                                <p className="flex-1 truncate text-sm font-bold text-foreground">Customer details</p>
                                <button
                                    type="button"
                                    onClick={() => setShowCustomerPanel(false)}
                                    aria-label="Close customer details"
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/30 p-3">
                                <CustomerPanelContent
                                    conversation={activeConversation}
                                    catalogMap={catalogMap}
                                    currency={currency}
                                    profilePath={profilePath}
                                    onCreateOrderFromProduct={handleOpenCreateOrder}
                                />
                            </div>
                        </div>
                    </div>
                )}
                {orderOpen && (
                    <CreateOrderDialog
                        open
                        defaultCustomerId={orderDefaultCustomerId}
                        defaultProductId={orderProductId}
                        customers={customers}
                        products={products}
                        currency={currency}
                        onClose={() => setOrderOpen(false)}
                        onSubmit={handleCreateOrder}
                        submitting={orderSubmitting}
                    />
                )}
            </div>
        </div>
    );
};

export default Inbox;

function DiscussedProductGrid({ names, catalogMap, currency }) {
    if (!names || names.length === 0) return null;
    return (
        <div className="mt-2 ml-auto w-full max-w-[92%] sm:max-w-[82%] xl:max-w-[74%]">
            <div className="grid grid-cols-2 gap-3">
                {names.map((productName, idx) => {
                    const catalogProduct = catalogMap.get(
                        String(productName).toLowerCase().trim()
                    );
                    const stock =
                        typeof catalogProduct?.stock === "number"
                            ? catalogProduct.stock
                            : null;

                    return (
                        <div
                            key={idx}
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <div className="relative aspect-square w-full overflow-hidden bg-muted">
                                {catalogProduct?.image ? (
                                    <img
                                        src={resolveMediaUrl(catalogProduct.image)}
                                        alt=""
                                        aria-hidden="true"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground/40">
                                        <ShoppingBag size={24} />
                                        <span className="text-[10px] font-medium">No photo yet</span>
                                    </div>
                                )}
                                {stock !== null && (
                                    <span
                                        className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${stock > 0
                                            ? "bg-background/90 text-foreground"
                                            : "bg-destructive/90 text-white"
                                            }`}
                                    >
                                        {stock > 0 ? `${stock} in stock` : "Out of stock"}
                                    </span>
                                )}
                            </div>
                            <div className="space-y-1 p-2.5">
                                <p className="truncate text-sm font-semibold text-foreground">
                                    {productName}
                                </p>
                                <p className="text-sm font-bold text-[hsl(var(--primary))]">
                                    {catalogProduct?.price
                                        ? `${currency} ${Number(
                                            catalogProduct.price
                                        ).toFixed(2)}`
                                        : "View Catalog"}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

