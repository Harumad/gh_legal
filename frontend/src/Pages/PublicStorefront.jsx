import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
    ShoppingBag,
    ShoppingCart,
    MessageCircle,
    Sparkles,
    Search,
    Package,
    Loader2,
    X,
    Send,
    Lock,
    UserRound,
    CheckCircle2,
    AlertCircle,
    CreditCard,
    ArrowRight,
} from "lucide-react";
import { api, resolveMediaUrl } from "../service/api";
import { useStorefrontCart } from "../hooks/useStorefrontCart";
import CartDrawer from "../Components/storefront/CartDrawer";
import CheckoutDialog from "../Components/storefront/CheckoutDialog";

/* =========================================================
 HELPERS
========================================================= */

const formatPrice = (price, currency = "GHS") => {
    const amount = Number(price) || 0;
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency,
            maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString()}`;
    }
};

const getStatusFromStock = (stock) => {
    if (stock <= 0) return "Out of stock";
    if (stock <= 4) return "Low stock";
    return "In stock";
};

const statusStyles = {
    "In stock": "bg-success-light text-success",
    "Low stock": "bg-warning-light text-warning",
    "Out of stock": "bg-error-light text-error",
};

const StorefrontImage = ({ product, className = "", alt = "" }) => {
    const [failed, setFailed] = useState(false);
    const source = product?.imageUrl || product?.image;
    if (!source || failed) {
        return (
            <div className={`flex items-center justify-center bg-muted text-muted-foreground ${className}`}>
                <ShoppingBag size={28} />
            </div>
        );
    }
    return (
        <img
            src={resolveMediaUrl(source)}
            alt={alt || product?.name || "Product"}
            loading="lazy"
            onError={() => setFailed(true)}
            className={className}
        />
    );
};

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

const messageSignature = (message) =>
    `${message?.sender || ""}:${String(message?.content || "").trim()}`;

/* Add server messages without duplicating the customer's optimistic copies. */
const mergeServerMessages = (existing, incoming) => {
    const remaining = new Map();
    for (const message of existing) {
        const key = messageSignature(message);
        remaining.set(key, (remaining.get(key) || 0) + 1);
    }
    const additions = [];
    for (const message of incoming || []) {
        if (!message?.content || !["customer", "ai", "human"].includes(message.sender)) continue;
        const key = messageSignature(message);
        const seen = remaining.get(key) || 0;
        if (seen > 0) {
            remaining.set(key, seen - 1);
            continue;
        }
        additions.push({
            id: message.id ? `server-${message.id}` : `server-${Date.now()}-${additions.length}`,
            sender: message.sender,
            content: message.content,
            paymentLink: message.paymentLink || null,
            productsMentioned: [],
        });
    }
    return additions.length ? [...existing, ...additions] : existing;
};

/* =========================================================
 PUBLIC STOREFRONT
========================================================= */

const PublicStorefront = () => {
    const { sellerId } = useParams();
    const [searchParams] = useSearchParams();
    const attribution = useMemo(
        () => ({
            productId: searchParams.get("product") || null,
            publicationId: searchParams.get("pub") || null,
            source: searchParams.get("src") || null,
        }),
        [searchParams]
    );
    const [storefront, setStorefront] = useState(null);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [sortBy, setSortBy] = useState("featured");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [selectedSize, setSelectedSize] = useState("");
    const [selectedColor, setSelectedColor] = useState("");
    const [cartOpen, setCartOpen] = useState(false);
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [orderStatus, setOrderStatus] = useState(null);
    const [orderStatusError, setOrderStatusError] = useState("");
    const [statusDismissed, setStatusDismissed] = useState(false);
    const {
        items: cartItems,
        addItem,
        updateQuantity,
        removeItem,
        clear: clearCart,
        itemCount,
        subtotal,
        lineKey,
    } = useStorefrontCart(sellerId);
    const [chatOpen, setChatOpen] = useState(false);
    const [chatMessage, setChatMessage] = useState("");
    const [chatMessages, setChatMessages] = useState([]);
    const [chatLoading, setChatLoading] = useState(false);
    const [isCustomerTyping, setIsCustomerTyping] = useState(false);
    const [animateMsgIds, setAnimateMsgIds] = useState(() => new Set());
    const [chatMode, setChatMode] = useState("ai");
    const chatModeRef = useRef("ai");
    const messagesEndRef = useRef(null);

    const orderToken = searchParams.get("orderToken");
    const currency = products[0]?.currency || "GHS";
    const canOrder = storefront?.allowOrdering !== false && storefront?.showPrices !== false;
    const storeName = storefront?.storeName || "Store";

    const openProduct = (product) => {
        setSelectedProduct(product);
        setSelectedSize(product?.sizes?.[0] || "");
        setSelectedColor(product?.colors?.[0] || "");
    };

    // Auto-scroll so newly appended messages (and any product cards below
    // the bubble) are visible without manual scrolling.
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [chatMessages]);

    /* =======================================================
    LOAD STOREFRONT DATA
    ======================================================= */

    useEffect(() => {
        const loadStorefront = async () => {
            try {
                setLoading(true);
                setError(null);

                const storefrontData = await api.storefront.get(sellerId);
                setStorefront(storefrontData);

                const productsData = await api.storefront.products(sellerId);
                setProducts(productsData);
                if (attribution.productId) {
                    const linkedProduct = (Array.isArray(productsData) ? productsData : []).find(
                        (item) => String(item.id) === String(attribution.productId)
                    );
                    if (linkedProduct) openProduct(linkedProduct);
                }
            } catch (err) {
                setError(err.message || "Failed to load storefront");
            } finally {
                setLoading(false);
            }
        };

        loadStorefront();
    }, [sellerId, attribution.productId]);

    useEffect(() => {
        document.title = `${storeName} â€” Shop Online`;
        const description = document.querySelector('meta[name="description"]');
        if (description) {
            description.setAttribute(
                "content",
                storefront?.storeDescription || `Shop the latest collection from ${storeName}.`
            );
        }
    }, [storeName, storefront?.storeDescription]);

    useEffect(() => {
        if (!orderToken || !sellerId) return undefined;
        let alive = true;
        let timer = null;
        const loadStatus = async () => {
            try {
                const data = await api.storefront.orderStatus(sellerId, orderToken);
                if (!alive) return;
                setOrderStatus(data);
                setOrderStatusError("");
                const status = String(data?.status || "").toLowerCase();
                const payment = String(data?.paymentStatus || "").toLowerCase();
                if (
                    payment === "paid" ||
                    ["completed", "delivered", "cancelled"].includes(status)
                ) {
                    clearInterval(timer);
                    timer = null;
                }
            } catch (err) {
                if (alive) setOrderStatusError(err.message || "We could not find that order.");
            }
        };
        loadStatus();
        timer = setInterval(loadStatus, 5000);
        return () => {
            alive = false;
            clearInterval(timer);
        };
    }, [orderToken, sellerId]);

    /* =======================================================
    FILTER PRODUCTS
    ======================================================= */

    const categories = useMemo(
        () =>
            Array.from(
                new Set(products.map((product) => product.category).filter(Boolean))
            ).sort((a, b) => String(a).localeCompare(String(b))),
        [products]
    );

    const filteredProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        const list = products.filter((product) => {
            const matchesQuery =
                !query ||
                String(product.name || "").toLowerCase().includes(query) ||
                String(product.category || "").toLowerCase().includes(query) ||
                String(product.description || "").toLowerCase().includes(query);
            const matchesCategory =
                selectedCategory === "All" || product.category === selectedCategory;
            return matchesQuery && matchesCategory;
        });
        if (sortBy === "price-low") {
            list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
        } else if (sortBy === "price-high") {
            list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
        } else if (sortBy === "name") {
            list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
        }
        return list.sort(
            (a, b) => (Number(a.stock) > 0 ? 0 : 1) - (Number(b.stock) > 0 ? 0 : 1)
        );
    }, [products, search, selectedCategory, sortBy]);

    const displayMode = storefront?.showAiAssistant === false ? "human" : chatMode;

    const productByName = useMemo(
        () => new Map(products.map((p) => [String(p.name).toLowerCase().trim(), p])),
        [products]
    );

    /* =======================================================
    CHAT HANDLERS
    ======================================================= */

    const sessionKey = `storefront_chat_session:${sellerId}`;
    const sessionTokenKey = `storefront_chat_token:${sellerId}`;
    const getSessionId = () => {
        try {
            return localStorage.getItem(sessionKey) || null;
        } catch {
            return null;
        }
    };
    const getSessionToken = () => {
        try {
            return localStorage.getItem(sessionTokenKey) || null;
        } catch {
            return null;
        }
    };
    const rememberSession = (id, token) => {
        try {
            if (id) localStorage.setItem(sessionKey, id);
            if (token) localStorage.setItem(sessionTokenKey, token);
        } catch {
            /* ignore storage errors (private mode, etc.) */
        }
    };

    useEffect(() => {
        if (!chatOpen) return undefined;
        const readSessionId = () => {
            try {
                return localStorage.getItem(`storefront_chat_session:${sellerId}`) || null;
            } catch {
                return null;
            }
        };
        const readSessionToken = () => {
            try {
                return localStorage.getItem(`storefront_chat_token:${sellerId}`) || null;
            } catch {
                return null;
            }
        };
        let cancelled = false;
        const poll = async () => {
            const sessionId = readSessionId();
            const sessionToken = readSessionToken();
            if (!sessionId || !sessionToken) return;
            try {
                const state = await api.storefront.chatState(sellerId, sessionId, sessionToken);
                if (cancelled) return;
                const nextMode =
                    storefront?.showAiAssistant === false || state.mode !== "ai"
                        ? "human"
                        : "ai";
                const modeChanged = nextMode !== chatModeRef.current;
                if (modeChanged) {
                    chatModeRef.current = nextMode;
                    setChatMode(nextMode);
                }
                setChatMessages((prev) => {
                    const merged = mergeServerMessages(prev, state.messages);
                    if (!modeChanged) return merged;
                    return [
                        ...merged,
                        {
                            sender: "system",
                            content:
                                nextMode === "human"
                                    ? "You're now chatting with a team member."
                                    : "The AI assistant is back. You can keep chatting here.",
                        },
                    ];
                });
            } catch {
                /* keep the chat usable if a poll fails */
            }
        };
        poll();
        const timer = setInterval(poll, 5000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [chatOpen, sellerId, storefront?.showAiAssistant]);

    const sendChatMessage = async (rawMessage, context = {}) => {
        const userMessage = String(rawMessage || "").trim();
        if (!userMessage || chatLoading) return;

        setChatMessages((prev) => [
            ...prev,
            { sender: "customer", content: userMessage },
        ]);
        setChatMessage("");
        setIsCustomerTyping(false);
        setChatLoading(true);

        try {
            const response = await api.storefront.chat(sellerId, {
                message: userMessage,
                conversationId: getSessionId(),
                productId: context.productId ?? attribution.productId,
                publicationId: context.publicationId ?? attribution.publicationId,
                source: context.source ?? attribution.source,
            }, getSessionToken());
            rememberSession(response.conversationId, response.guestToken);

            if (response.response && storefront?.showAiAssistant) {
                const msgId = `ai-${Date.now()}`;
                setChatMessages((prev) => [
                    ...prev,
                    {
                        id: msgId,
                        sender: "ai",
                        content: response.response,
                        productsMentioned: response.productsMentioned || [],
                        paymentLink: response.paymentLink || null,
                    },
                ]);
                setAnimateMsgIds((prev) => {
                    const next = new Set(prev);
                    next.add(msgId);
                    return next;
                });
            } else if (response.requiresHandoff || !storefront?.showAiAssistant) {
                chatModeRef.current = "human";
                setChatMode("human");
                setChatMessages((prev) => [
                    ...prev,
                    {
                        sender: "system",
                        content:
                            "A message has been sent to our human team. A team member will contact you here as soon as possible.",
                    },
                ]);
            }
        } catch {
            setChatMessages((prev) => [
                ...prev,
                {
                    sender: "system",
                    content: "Unable to send message. Please try again later.",
                },
            ]);
        } finally {
            setChatLoading(false);
        }
    };

    const handleSendMessage = () => sendChatMessage(chatMessage);

    const startProductOrder = (product) => {
        setSelectedProduct(null);
        setChatOpen(true);
        sendChatMessage(`I want to order ${product.name}`, { productId: product.id });
    };

    const addSelectedToCart = () => {
        if (!selectedProduct) return;
        addItem(selectedProduct, { size: selectedSize, color: selectedColor });
        setSelectedProduct(null);
        setCartOpen(true);
    };

    const quickAdd = (product, event) => {
        event?.stopPropagation();
        addItem(product, {
            size: product.sizes?.[0] || "",
            color: product.colors?.[0] || "",
        });
        setCartOpen(true);
    };

    /* =======================================================
    LOADING STATE
    ======================================================= */

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-gray-400" />
                    <p className="mt-2 text-sm text-gray-500">Loading storefront...</p>
                </div>
            </div>
        );
    }

    /* =======================================================
    ERROR STATE
    ======================================================= */

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <ShoppingBag className="mx-auto h-12 w-12 text-gray-400" />
                    <h1 className="mt-4 text-xl font-semibold text-gray-900">
                        Storefront Unavailable
                    </h1>
                    <p className="mt-2 text-sm text-gray-500">{error}</p>
                </div>
            </div>
        );
    }

    /* =======================================================
    STOREFRONT DISABLED
    ======================================================= */

    if (!storefront?.enabled) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <ShoppingBag className="mx-auto h-12 w-12 text-gray-400" />
                    <h1 className="mt-4 text-xl font-semibold text-gray-900">
                        Storefront Unavailable
                    </h1>
                    <p className="mt-2 text-sm text-gray-500">
                        This storefront is currently not available.
                    </p>
                </div>
            </div>
        );
    }

    /* =======================================================
    GUEST BROWSING DISABLED
    ======================================================= */

    if (!storefront.allowGuestBrowsing) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <Lock className="mx-auto h-12 w-12 text-gray-400" />
                    <h1 className="mt-4 text-xl font-semibold text-gray-900">
                        Login Required
                    </h1>
                    <p className="mt-2 text-sm text-gray-500">
                        Please log in to browse this store.
                    </p>
                    <button
                        onClick={() => (window.location.href = "/login")}
                        className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        Go to Login
                    </button>
                </div>
            </div>
        );
    }

    /* =======================================================
    MAIN STOREFRONT RENDER
    ======================================================= */

    return (
        <div className="min-h-screen bg-muted/30 text-foreground">
            <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between gap-4 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                            {storefront.logoUrl ? (
                                <StorefrontImage
                                    product={{ image: storefront.logoUrl, name: `${storeName} logo` }}
                                    className="h-12 w-12 shrink-0 rounded-xl object-contain"
                                />
                            ) : (
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                    <ShoppingBag size={22} />
                                </span>
                            )}
                            <div className="min-w-0">
                                <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">
                                    {storeName}
                                </h1>
                                {storefront.storeDescription && (
                                    <p className="hidden truncate text-xs text-muted-foreground sm:block">
                                        {storefront.storeDescription}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            {storefront.showCustomerChat && (
                                <button
                                    type="button"
                                    onClick={() => setChatOpen(true)}
                                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:bg-muted sm:px-4"
                                >
                                    <MessageCircle size={16} />
                                    <span className="hidden sm:inline">Chat with us</span>
                                </button>
                            )}
                            {canOrder && (
                                <button
                                    type="button"
                                    onClick={() => setCartOpen(true)}
                                    className="relative inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 sm:px-4"
                                >
                                    <ShoppingCart size={16} />
                                    <span className="hidden sm:inline">Cart</span>
                                    {itemCount > 0 && (
                                        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground ring-2 ring-card">
                                            {itemCount}
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                    <nav className="hidden items-center gap-6 border-t border-border/70 py-2 text-xs font-medium text-muted-foreground sm:flex">
                        <a href="#products" className="hover:text-foreground">Shop all</a>
                        {categories.slice(0, 5).map((category) => (
                            <button
                                key={category}
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(category);
                                    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="hover:text-foreground"
                            >
                                {category}
                            </button>
                        ))}
                    </nav>
                </div>
            </header>

            {orderToken && !statusDismissed && (orderStatus || orderStatusError) && (
                <div className="border-b border-gray-200 bg-white">
                    <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
                        <div className="flex items-start gap-3">
                            {orderStatusError ? (
                                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                            ) : orderStatus?.paymentStatus?.toUpperCase() === "PAID" ? (
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                            ) : (
                                <Package className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-gray-900">
                                    {orderStatus
                                        ? `Order ${orderStatus.orderNumber}`
                                        : "Order status"}
                                </p>
                                <p className="mt-0.5 text-sm text-gray-600">
                                    {orderStatusError
                                        ? orderStatusError
                                        : `${orderStatus.paymentStatus} Â· ${orderStatus.status} Â· ${formatPrice(
                                            orderStatus.total,
                                            orderStatus.currency
                                        )}`}
                                </p>
                                {orderStatus?.message && !orderStatusError && (
                                    <p className="mt-0.5 text-xs text-gray-500">{orderStatus.message}</p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setStatusDismissed(true)}
                                className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                                aria-label="Dismiss order status"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-10 overflow-hidden rounded-2xl bg-primary text-primary-foreground shadow-sm">
                    <div className="grid gap-8 p-8 md:grid-cols-[1.4fr_1fr] md:items-center md:p-12">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-foreground/70">
                                New season collection
                            </p>
                            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                                Style you can wear every day.
                            </h2>
                            <p className="mt-3 max-w-xl text-sm text-primary-foreground/80">
                                {storefront.storeDescription ||
                                    `Discover curated fashion picks from ${storeName}.`}
                            </p>
                            <a
                                href="#products"
                                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary-foreground px-4 py-2 text-sm font-semibold text-primary transition hover:opacity-90"
                            >
                                Browse the collection
                                <ArrowRight size={15} />
                            </a>
                        </div>
                        <div className="hidden grid-cols-2 gap-3 md:grid">
                            {products.slice(0, 4).map((product) => (
                                <StorefrontImage
                                    key={product.id}
                                    product={product}
                                    className="h-28 w-full rounded-xl object-cover ring-1 ring-primary-foreground/20"
                                />
                            ))}
                        </div>
                    </div>
                </section>

                <section id="products" className="scroll-mt-32">
                    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h2 className="text-xl font-bold tracking-tight">All products</h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"}
                                {selectedCategory !== "All" ? ` in ${selectedCategory}` : ""}
                            </p>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <div className="relative w-full sm:w-72">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search products, categories..."
                                    className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20"
                                />
                            </div>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                aria-label="Sort products"
                                className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                            >
                                <option value="featured">Featured</option>
                                <option value="price-low">Price: low to high</option>
                                <option value="price-high">Price: high to low</option>
                                <option value="name">Name: A to Z</option>
                            </select>
                        </div>
                    </div>

                    {categories.length > 0 && (
                        <div className="mb-6 flex flex-wrap gap-2">
                            {["All", ...categories].map((category) => (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() => setSelectedCategory(category)}
                                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${selectedCategory === category
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground"
                                        }`}
                                >
                                    {category}
                                </button>
                            ))}
                        </div>
                    )}

                    {filteredProducts.length === 0 ? (
                        <div className="rounded-xl border border-border bg-card px-6 py-16 text-center">
                            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-3 text-sm font-semibold">No products found</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {search || selectedCategory !== "All"
                                    ? "Try another search or category."
                                    : "This store hasn't added any products yet."}
                            </p>
                            {(search || selectedCategory !== "All") && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch("");
                                        setSelectedCategory("All");
                                    }}
                                    className="mt-4 text-sm font-semibold text-primary hover:underline"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredProducts.map((product) => {
                                const soldOut = product.stock <= 0;
                                return (
                                    <article
                                        key={product.id}
                                        className="group overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => openProduct(product)}
                                            className="block w-full text-left"
                                            aria-label={`View ${product.name}`}
                                        >
                                            <div className="relative aspect-square overflow-hidden bg-muted">
                                                <StorefrontImage
                                                    product={product}
                                                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                                />
                                                {soldOut && (
                                                    <span className="absolute left-3 top-3 rounded-full bg-foreground/85 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-background">
                                                        Sold out
                                                    </span>
                                                )}
                                            </div>
                                            <div className="p-4">
                                                {product.category && (
                                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                                                        {product.category}
                                                    </p>
                                                )}
                                                <h3 className="mt-1 truncate text-sm font-semibold">{product.name}</h3>
                                                {storefront.showPrices && (
                                                    <div className="mt-2 flex items-baseline gap-2">
                                                        <span className="text-base font-bold">
                                                            {formatPrice(product.price, product.currency || currency)}
                                                        </span>
                                                        {Number(product.compareAtPrice) > Number(product.price) && (
                                                            <span className="text-xs text-muted-foreground line-through">
                                                                {formatPrice(product.compareAtPrice, product.currency || currency)}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                                {storefront.showStock && (
                                                    <span className={`mt-3 inline-flex rounded-full px-2 py-1 text-[10px] font-medium ${statusStyles[getStatusFromStock(product.stock)]}`}>
                                                        {getStatusFromStock(product.stock)}
                                                    </span>
                                                )}
                                            </div>
                                        </button>
                                        {canOrder && !soldOut && (
                                            <div className="px-4 pb-4">
                                                <button
                                                    type="button"
                                                    onClick={(event) => quickAdd(product, event)}
                                                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs font-semibold transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
                                                >
                                                    <ShoppingCart size={14} />
                                                    Quick add
                                                </button>
                                            </div>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </main>

            {/* Product Detail Modal */}
            {selectedProduct && (
                <div className="fixed inset-0 z-50 overflow-y-auto">
                    <div className="flex min-h-full items-end justify-center px-4 pt-4 pb-20 text-center sm:block sm:p-0">
                        <div
                            className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
                            onClick={() => setSelectedProduct(null)}
                        />

                        <div className="relative transform overflow-hidden rounded-xl bg-white text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg">
                            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                <div className="sm:flex sm:items-start">
                                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                                        <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted">
                                            <StorefrontImage
                                                product={selectedProduct}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>

                                        <div className="mt-4">
                                            <h3 className="text-lg font-semibold text-gray-900">
                                                {selectedProduct.name}
                                            </h3>
                                            <p className="mt-1 text-sm text-gray-500">
                                                {selectedProduct.category}
                                            </p>

                                            {selectedProduct.description && (
                                                <p className="mt-2 text-sm text-gray-600">
                                                    {selectedProduct.description}
                                                </p>
                                            )}

                                            {/* Price - controlled by showPrices */}
                                            {storefront.showPrices && (
                                                <p className="mt-3 text-2xl font-bold">
                                                    {formatPrice(
                                                        selectedProduct.price,
                                                        selectedProduct.currency || currency
                                                    )}
                                                </p>
                                            )}

                                            {/* Stock - controlled by showStock */}
                                            {storefront.showStock && (
                                                <div className="mt-3 flex items-center gap-2">
                                                    <span
                                                        className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${statusStyles[
                                                            getStatusFromStock(selectedProduct.stock)
                                                            ]
                                                            }`}
                                                    >
                                                        {getStatusFromStock(selectedProduct.stock)}
                                                    </span>
                                                    {selectedProduct.stock > 0 && (
                                                        <span className="text-sm text-gray-500">
                                                            {selectedProduct.stock} in stock
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            {/* Sizes */}
                                            {selectedProduct.sizes &&
                                                selectedProduct.sizes.length > 0 && (
                                                    <div className="mt-3">
                                                        <p className="text-sm font-medium text-gray-700">
                                                            Size
                                                        </p>
                                                        <div className="mt-1 flex flex-wrap gap-2">
                                                            {selectedProduct.sizes.map((size) => (
                                                                <button
                                                                    key={size}
                                                                    type="button"
                                                                    onClick={() => setSelectedSize(size)}
                                                                    className={`rounded-lg border px-3 py-1 text-sm ${
                                                                        selectedSize === size
                                                                            ? "border-blue-600 bg-blue-50 font-medium text-blue-700"
                                                                            : "border-gray-300 text-gray-700 hover:border-gray-400"
                                                                    }`}
                                                                >
                                                                    {size}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                            {/* Colors */}
                                            {selectedProduct.colors &&
                                                selectedProduct.colors.length > 0 && (
                                                    <div className="mt-3">
                                                        <p className="text-sm font-medium text-gray-700">
                                                            Colour
                                                        </p>
                                                        <div className="mt-1 flex flex-wrap gap-2">
                                                            {selectedProduct.colors.map((color) => (
                                                                <button
                                                                    key={color}
                                                                    type="button"
                                                                    onClick={() => setSelectedColor(color)}
                                                                    className={`rounded-lg border px-3 py-1 text-sm ${
                                                                        selectedColor === color
                                                                            ? "border-blue-600 bg-blue-50 font-medium text-blue-700"
                                                                            : "border-gray-300 text-gray-700 hover:border-gray-400"
                                                                    }`}
                                                                >
                                                                    {color}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                            {canOrder &&
                                                (!storefront.showStock || selectedProduct.stock > 0) && (
                                                    <button
                                                        type="button"
                                                        onClick={addSelectedToCart}
                                                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
                                                    >
                                                        <ShoppingCart size={16} />
                                                        Add to cart
                                                    </button>
                                                )}

                                            {storefront.allowOrdering &&
                                                storefront.showCustomerChat &&
                                                (!storefront.showStock || selectedProduct.stock > 0) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => startProductOrder(selectedProduct)}
                                                        className="mt-2 w-full rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                                    >
                                                        Ask about this item
                                                    </button>
                                                )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                                <button
                                    type="button"
                                    onClick={() => setSelectedProduct(null)}
                                    className="mt-3 inline-flex w-full justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:mt-0 sm:w-auto sm:text-sm"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <footer className="border-t border-border bg-card">
                <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
                    <div className="lg:col-span-2">
                        <h3 className="text-sm font-bold">{storeName}</h3>
                        <p className="mt-2 max-w-md text-xs leading-relaxed text-muted-foreground">
                            {storefront.storeDescription ||
                                `Curated products, simple checkout and direct support from ${storeName}.`}
                        </p>
                    </div>
                    <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide">Shop</h4>
                        <div className="mt-3 flex flex-col gap-2 text-xs text-muted-foreground">
                            <a href="#products" className="hover:text-primary">All products</a>
                            {categories.slice(0, 3).map((category) => (
                                <button
                                    key={category}
                                    type="button"
                                    onClick={() => {
                                        setSelectedCategory(category);
                                        document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                                    }}
                                    className="text-left hover:text-primary"
                                >
                                    {category}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wide">Help</h4>
                        <div className="mt-3 flex flex-col gap-2 text-xs text-muted-foreground">
                            {storefront.showCustomerChat && (
                                <button type="button" onClick={() => setChatOpen(true)} className="text-left hover:text-primary">
                                    Contact support
                                </button>
                            )}
                            <a href="/terms" className="hover:text-primary">Terms</a>
                            <a href="/privacy" className="hover:text-primary">Privacy</a>
                        </div>
                    </div>
                </div>
                <div className="border-t border-border py-4 text-center text-[11px] text-muted-foreground">
                    Â© {new Date().getFullYear()} {storeName}. Powered by AILegal.
                </div>
            </footer>

            <CartDrawer
                open={cartOpen}
                onClose={() => setCartOpen(false)}
                items={cartItems}
                updateQuantity={updateQuantity}
                removeItem={removeItem}
                lineKey={lineKey}
                subtotal={subtotal}
                currency={currency}
                onCheckout={() => {
                    setCartOpen(false);
                    setCheckoutOpen(true);
                }}
            />

            <CheckoutDialog
                key={checkoutOpen ? "open" : "closed"}
                open={checkoutOpen}
                onClose={() => setCheckoutOpen(false)}
                sellerId={sellerId}
                items={cartItems}
                subtotal={subtotal}
                currency={currency}
                attribution={attribution}
                conversationId={getSessionId()}
                onOrderPlaced={() => {
                    clearCart();
                    setStatusDismissed(false);
                }}
            />

            {/* Chat Widget - both the floating button and ordering need
                showCustomerChat while the chat is the order channel. */}
            {storefront.showCustomerChat && !chatOpen && (
                <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition hover:bg-primary/90"
                >
                    <MessageCircle size={18} />
                    <span className="hidden sm:inline">Chat with us</span>
                </button>
            )}
            {chatOpen && (
                <div className="fixed bottom-4 right-4 z-50 flex max-h-[85vh] w-[min(92vw,22rem)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl">
                    {/* Chat Header */}
                    <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-gray-900">
                                {displayMode === "human" ? "Chat with our team" : "Chat with us"}
                            </h3>
                            {displayMode === "human" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">
                                    <UserRound size={10} />
                                    Team
                                </span>
                            ) : storefront.showAiAssistant && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-600">
                                    <Sparkles size={10} />
                                    AI
                                </span>
                            )}
                        </div>
                        <button
                            onClick={() => {
                                setChatOpen(false);
                                setIsCustomerTyping(false);
                            }}
                            className="text-gray-400 hover:text-gray-500"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {/* Chat Messages */}
                    <div className="h-64 overflow-y-auto p-4">
                        {chatMessages.length === 0 ? (
                            <div className="text-center text-sm text-gray-500">
                                <p>Hi! How can we help you today?</p>
                                {displayMode === "human" && (
                                    <p className="mt-2 text-xs text-gray-400">
                                        You're chatting with a team member.
                                    </p>
                                )}
                                {!storefront.showAiAssistant && (
                                    <p className="mt-2 text-xs text-gray-400">
                                        Our team typically responds within a few hours.
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {chatMessages.map((msg, index) => (
                                    <div key={index} className="space-y-2">
                                        <div
                                            className={`flex ${msg.sender === "customer"
                                                    ? "justify-end"
                                                    : "justify-start"
                                                }`}
                                        >
                                            <div
                                                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${msg.sender === "customer"
                                                        ? "bg-blue-600 text-white"
                                                        : msg.sender === "system"
                                                            ? "bg-gray-200 text-gray-600 italic"
                                                            : msg.sender === "human"
                                                                ? "bg-emerald-50 text-gray-900"
                                                                : "bg-gray-100 text-gray-900"
                                                    }`}
                                            >
                                                {msg.sender === "human" && (
                                                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                                                        Team member
                                                    </span>
                                                )}
                                                {msg.sender === "ai" && animateMsgIds.has(msg.id) ? (
                                                    <TypewriterText
                                                        text={msg.content}
                                                        onDone={() =>
                                                            setAnimateMsgIds((prev) => {
                                                                const next = new Set(prev);
                                                                next.delete(msg.id);
                                                                return next;
                                                            })
                                                        }
                                                    />
                                                ) : (
                                                    msg.content
                                                )}
                                            </div>
                                        </div>
                    {msg.sender === "ai" && msg.paymentLink?.url && (
                        <div className="flex justify-start">
                            <a
                                href={msg.paymentLink.url}
                                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                            >
                                <CreditCard size={16} />
                                {msg.paymentLink.label || "Pay by card or bank"}
                            </a>
                        </div>
                    )}
                    {msg.sender === "ai" &&
                        (Array.isArray(msg.productsMentioned) && msg.productsMentioned.length > 0 ? true : (() => {
                            // Fallback: scan content for catalog product names
                            const content = String(msg.content || "").toLowerCase();
                            let found = [];
                            for (const [name] of productByName.entries()) {
                                if (content.includes(name)) found.push(name);
                                if (found.length > 4) break;
                            }
                            return found.length > 0;
                        })()) && (
                            <div className="grid grid-cols-2 gap-2">
                                {(Array.isArray(msg.productsMentioned) && msg.productsMentioned.length > 0
                                        ? msg.productsMentioned
                                        : (() => {
                                            const content = String(msg.content || "").toLowerCase();
                                            let found = [];
                                            const seen = new Set();
                                            for (const [nameKey, prod] of productByName.entries()) {
                                                if (content.includes(nameKey) && !seen.has(nameKey)) {
                                                    seen.add(nameKey);
                                                    found.push(prod.name);
                                                    if (found.length > 4) break;
                                                }
                                            }
                                            // second pass: partial token match
                                            if (found.length === 0) {
                                                const cTokens = content.split(/\W+/);
                                                for (const [nameKey, prod] of productByName.entries()) {
                                                    if (seen.has(nameKey)) continue;
                                                    const nTokens = nameKey.split(/\W+/);
                                                    if (nTokens.some((t) => t.length > 3 && cTokens.includes(t))) {
                                                        seen.add(nameKey);
                                                        found.push(prod.name);
                                                        if (found.length > 4) break;
                                                    }
                                                }
                                            }
                                            return found;
                                        })()
                                ).map((name, pIdx) => {
                                    const key = String(name).toLowerCase().trim();
                                    let product = productByName.get(key);
                                    if (!product) {
                                        for (const [nameKey, prod] of productByName.entries()) {
                                            if (key.includes(nameKey) || nameKey.includes(key)) {
                                                product = prod;
                                                break;
                                            }
                                            // filename match
                                            if (prod.image && String(prod.image).toLowerCase().includes(key.split(" ")[0])) {
                                                product = prod;
                                                break;
                                            }
                                        }
                                    }
                                    // aggressive fallback
                                    if (!product) {
                                        const tokens = key.split(/\W+/).filter((t) => t.length > 3);
                                        for (const [nameKey, prod] of productByName.entries()) {
                                            const nt = nameKey.split(/\W+/);
                                            if (nt.some((t) => tokens.includes(t))) {
                                                product = prod;
                                                break;
                                            }
                                            if (prod.image) {
                                                const img = String(prod.image).toLowerCase();
                                                if (tokens.some((t) => img.includes(t))) {
                                                    product = prod;
                                                    break;
                                                }
                                            }
                                        }
                                    }
                                    if (!product) return null;
                                    return (
                                        <div
                                            key={pIdx}
                                            className="overflow-hidden rounded-lg border border-gray-200 bg-white"
                                        >
                                            <div className="aspect-square w-full overflow-hidden bg-muted">
                                                <StorefrontImage
                                                    product={product}
                                                    alt=""
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="space-y-0.5 p-2">
                                                <p className="truncate text-xs font-semibold text-gray-900">
                                                    {product.name}
                                                </p>
                                                {storefront.showPrices && (
                                                    <p className="text-xs font-bold text-blue-600">
                                                        {formatPrice(product.price, product.currency)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                                    </div>
                                ))}
                                {(chatLoading || isCustomerTyping) && (
                                    <div className="flex justify-start">
                                        <div className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-500">
                                            <span className="flex items-center gap-1">
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                <span>Typing...</span>
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>
                        )}
                    </div>

                    {/* Chat Input */}
                    <div className="border-t border-gray-200 p-3">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={chatMessage}
                                onChange={(e) => {
                                    setChatMessage(e.target.value);
                                    setIsCustomerTyping(e.target.value.length > 0);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage();
                                    }
                                }}
                                placeholder={
                                    displayMode === "human"
                                        ? "Message our team..."
                                        : storefront.showAiAssistant
                                            ? "Ask our AI assistant..."
                                            : "Type a message..."
                                }
                                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                disabled={chatLoading}
                            />
                            <button
                                onClick={handleSendMessage}
                                disabled={chatLoading || !chatMessage.trim()}
                                className="rounded-lg bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                <Send size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PublicStorefront;


