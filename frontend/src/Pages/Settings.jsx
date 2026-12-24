import { useEffect, useRef, useState } from "react";
import {
    Bot,
    Globe,
    Bell,
    BookOpen,
    Users,
    Shield,
    Upload,
    Plus,
    Trash2,
    Smartphone,
    MessageCircle,
    Save,
    RotateCcw,
    Lock,
    LogOut,
    History,
    X,
    Copy,
    KeyRound,
    Timer,
    Truck,
    Wallet,
    CreditCard,
    Bike,
    Link2,
    Activity,
    Check,
    CheckCircle2,
    RefreshCw,
    Laptop,
    Send,
    Sparkles,
    AlertTriangle,
    Megaphone,
    MapPin,
    Store,
} from "lucide-react";
import {
    Tabs,
    Button,
    Input,
    Label,
    Textarea,
    Select,
    Switch,
    Card,
    Badge,
    Dialog,
    EmptyState,
    ErrorState,
    Spinner,
    ConfirmDialog,
    useConfirm,
    toast,
} from "../Components/ui";
import { useSettings } from "../hooks/useSettings";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import useAuthStore from "../Store/AuthStore";
import { api, resolveMediaUrl } from "../service/api";
import { uploadImage } from "../service/ImageUpload";
import { cn } from "../utils/cn";
import { ChannelIcon } from "../Components/ChannelIcon";
import { formatDateTime } from "../utils/format";

/* =========================================================
 CONSTANTS
========================================================= */

const TAB_VALUES = ["general", "channels", "ai", "webhooks", "security"];

const TABS = [
    { value: "general", label: "General" },
    { value: "channels", label: "Channels" },
    { value: "ai", label: "AI assistant" },
    { value: "webhooks", label: "Webhooks" },
    { value: "security", label: "Security" },
];

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

/** The sixteen administrative regions of Ghana, quoted by the assistant. */
const GH_REGIONS = [
    "Greater Accra",
    "Ashanti",
    "Eastern",
    "Western",
    "Western North",
    "Central",
    "Volta",
    "Oti",
    "Bono",
    "Bono East",
    "Ahafo",
    "Northern",
    "Savannah",
    "North East",
    "Upper East",
    "Upper West",
];

const NATIONWIDE = "Nationwide";
const DEFAULT_REDELIVERY_FEE = 10;

const EMPTY_SHOP_LOCATION = {
    name: "",
    country: "Ghana",
    region: "",
    city: "",
    area: "",
    street: "",
    landmark: "",
    mapUrl: "",
    isPublic: false,
    hasPhysicalShop: true,
};

const EMPTY_SELLER_LOCATION = {
    name: "",
    country: "Ghana",
    region: "",
    city: "",
    area: "",
    street: "",
    landmark: "",
    mapUrl: "",
    isPublic: false,
};

const GOOGLE_MAPS_HOSTS = new Set([
    "google.com",
    "www.google.com",
    "maps.google.com",
    "www.maps.google.com",
    "maps.app.goo.gl",
    "goo.gl",
    "www.goo.gl",
]);

function googleMapsLinkError(value) {
    const raw = String(value ?? "").trim();
    if (!raw) return "";
    let url;
    try {
        url = new URL(raw);
    } catch {
        return "Enter a valid HTTPS Google Maps link.";
    }
    if (url.protocol !== "https:") return "The Google Maps link must start with https://.";
    if (url.username || url.password) return "The Google Maps link is not a valid public link.";
    const host = url.hostname.toLowerCase();
    if (!GOOGLE_MAPS_HOSTS.has(host)) return "Use a Google Maps link from google.com/maps or maps.app.goo.gl.";
    if ((host === "google.com" || host === "www.google.com") && !url.pathname.startsWith("/maps")) {
        return "Use a Google Maps link from google.com/maps.";
    }
    if ((host === "goo.gl" || host === "www.goo.gl") && !url.pathname.startsWith("/maps")) {
        return "Use a Google Maps link from goo.gl/maps.";
    }
    return "";
}

function hasLocationDetails(location) {
    if (!location) return false;
    return ["name", "region", "city", "area", "street", "landmark", "mapUrl"]
        .some((key) => String(location[key] ?? "").trim());
}

/** Curated areas per region â€” used for the shop-area dropdown and delivery-fee area selects. */
const GHANA_AREAS = {
    "Greater Accra": [
        "Lapaz", "Tuba", "Madina", "Circle", "Dansoman", "East Legon", "Achimota",
        "Tema", "Spintex", "Kaneshie", "Adenta", "Ashaiman", "Osu", "Labadi",
        "Weija", "Mallam", "Gbawe", "Amasaman", "Pokuase", "Dome", "Haatso",
        "Legon", "Ashaley Botwe", "Oyibi", "Katamanso", "Sakumono", "Community 25",
        "Nima", "Abeka", "Bukom", "Jamestown", "Korle Gonno", "Mamprobi",
        "Abelemkpe", "Taifa", "Kwabenya", "Ofankor", "Santa Maria", "Tesano",
        "Dzorwulu", "Airport Residential", "Cantonments", "Adabraka", "Ridge",
    ],
    "Ashanti": [
        "Kumasi", "Adum", "Asokwa", "Ahodwo", "Bantama", "Suame", "Tafo",
        "Kwadaso", "Ayeduase", "Bomso", "Nhyiaeso", "Santasi", "Atonsu", "Dichemso",
    ],
    "Central": ["Cape Coast", "Elmina", "Kasoa", "Winneba", "Saltpond", "Mankessim", "Swedru"],
    "Eastern": ["Koforidua", "Nkawkaw", "Nsawam", "Akim Oda", "Begoro", "Somanya"],
    "Western": ["Takoradi", "Sekondi", "Axim", "Tarkwa", "Prestea"],
    "Western North": ["Sefwi Wiawso", "Bibiani", "Juaboso"],
    "Northern": ["Tamale", "Savelugu", "Yendi", "Bimbilla"],
    "Volta": ["Ho", "Hohoe", "Keta", "Aflao"],
    "Oti": ["Dambai", "Jasikan", "Kadjebi"],
    "Bono": ["Sunyani", "Berekum", "Dormaa Ahenkro"],
    "Bono East": ["Techiman", "Kintampo", "Atebubu"],
    "Ahafo": ["Goaso", "Bechem", "Hwidiem"],
    "Upper East": ["Bolgatanga", "Bawku", "Navrongo"],
    "Upper West": ["Wa", "Lawra", "Tumu"],
    "Savannah": ["Damongo", "Salaga", "Bole"],
    "North East": ["Nalerigu", "Gambaga", "Walewale"],
};

const PAYMENT_METHOD_OPTIONS = [
    "MTN Mobile Money",
    "Telecel Cash",
    "AirtelTigo Money",
    "Bank Transfer",
    "Cash on Delivery",
    "Card payment",
];

const ORDER_EVENTS = [
    { value: "order.created", label: "Order created" },
    { value: "order.status_changed", label: "Order status changed" },
    { value: "order.payment_status_changed", label: "Payment status changed" },
];

/* Channels shown on the Channels tab - the same cards fullapp serves from its
   backend, with the same labels, descriptions and credential fields. Storefront
   live chat is not listed here; it is managed by the Storefront settings.
   `available` marks the ones a seller can connect today; the rest render in
   the same layout but read as unavailable rather than offering a Connect that
   would fail. Credential keys follow what this backend reads (access_token,
   bot_token, ...) while every label, hint and placeholder is fullapp's. */
const CHANNEL_CATALOG = [
    {
        channel: "whatsapp",
        displayName: "WhatsApp Business",
        description: "Customer DMs and order confirmations over the official WhatsApp API, with optional Status posts.",
        available: true,
        requiredCredentials: [
            { key: "access_token", label: "Meta access token (recommended for DMs)", type: "password", placeholder: "Permanent access token", hint: "Recommended. A permanent token from the WhatsApp Business Platform (app -> WhatsApp -> API Setup). Customer DMs through Meta are the official, ban-safe path.", required: false },
            { key: "phone_number_id", label: "Meta phone number ID", type: "text", placeholder: "e.g. 123456789012345", hint: "The phone number ID of your WhatsApp Business number, used with the Meta access token above.", required: false },
            { key: "app_secret", label: "Meta app secret", type: "password", placeholder: "App secret from your Meta app", hint: "Required for customer DMs. Meta -> App settings -> Basic -> App secret. It verifies that inbound messages really came from your app.", required: true },
            { key: "whatsappNumber", label: "WhatsApp order number", type: "text", placeholder: "e.g. 233241234567", hint: "Optional. The number customers message to order from your product posts. It is filled automatically from Meta when available; enter it manually if you use another WhatsApp connection.", required: false },
            { key: "verify_token", label: "Verify token", type: "text", placeholder: "Your own verify token", hint: "Optional token Meta echoes back during the webhook handshake.", required: false, advanced: true },
            { key: "channelId", label: "WhatsApp Channel ID", type: "text", placeholder: "120363...@newsletter", hint: "Optional. Your WhatsApp Channel id (120363...@newsletter) that receives your shop posts.", required: false, advanced: true },
            { key: "publishingToken", label: "Channel publishing token", type: "password", placeholder: "Bearer token", hint: "Optional. Separate gateway token used to post to your WhatsApp Channel. Defaults to the Whapi.Cloud token below.", required: false, advanced: true },
            { key: "publishingBaseUrl", label: "Publishing gateway base URL", type: "text", placeholder: "https://gate.whapi.cloud", hint: "Optional. Gateway endpoint used for channel publishing; defaults to https://gate.whapi.cloud.", required: false, advanced: true },
            { key: "postToStatus", label: "Also post to my WhatsApp Status", type: "checkbox", hint: "Optional and manual: each post is prepared for you to approve, then published as a status (story) that disappears after 24 hours. Needs the Whapi.Cloud token below.", required: false, advanced: true },
            { key: "token", label: "Whapi.Cloud token (advanced, optional)", type: "password", placeholder: "Paste your API token", hint: "Advanced and optional. A Whapi.Cloud session token, used for Status publishing and as an alternative way to receive DMs. It runs an unofficial session on the seller number, which WhatsApp can restrict, so use a separate number from your main shop line.", required: false, advanced: true },
            { key: "sessionId", label: "Whapi.Cloud session ID", type: "text", placeholder: "e.g. NIGHTW-W7KRQ", hint: "Optional. Whapi.Cloud session short id, used to route inbound DMs to this channel.", required: false, advanced: true },
            { key: "baseUrl", label: "Gateway base URL", type: "text", placeholder: "https://gate.whapi.cloud", hint: "Optional. Whapi.Cloud gateway. Defaults to https://gate.whapi.cloud.", required: false, advanced: true },
        ],
    },
    {
        channel: "telegram",
        displayName: "Telegram",
        description: "Two-way chat with your Telegram bot, order updates and notifications.",
        available: true,
        requiredCredentials: [
            { key: "bot_token", label: "Bot token", type: "password", placeholder: "123456:ABC-DEF...", hint: "The token from @BotFather. The bot that owns this token is the channel destination.", required: true },
            { key: "botUsername", label: "Bot username", type: "text", placeholder: "@my_bot", hint: "Optional. We fill this in automatically from Telegram; you can override it here.", required: false, advanced: true },
            { key: "channelUsername", label: "Telegram channel", type: "text", placeholder: "@my_channel", hint: "Needed only for product publishing: the channel the bot posts into, so the bot must be one of its admins. Answering customer chats does not need it.", required: false, advanced: true },
            { key: "channelId", label: "Channel ID", type: "text", placeholder: "-1001234567890", hint: "Optional. Numeric channel ID, used instead of the channel username when posting.", required: false, advanced: true },
            { key: "postToStory", label: "Also post to my Telegram Story", type: "checkbox", hint: "Optional. Additionally publish the post as a Story on your Telegram channel (24h). Needs a product image and a Business account connection.", required: false, advanced: true },
            { key: "businessConnectionId", label: "Business connection ID", type: "text", placeholder: "e.g. 12345:AFG7kl...", hint: "Required for Stories. Make the bot a Business account (@BotFather), add it to your supplies (Manage account -> Stories), then paste the business connection ID shown. The bot needs the can_manage_stories right.", required: false, advanced: true },
        ],
    },
    {
        channel: "facebook",
        displayName: "Facebook Page & Messenger",
        description: "Page posts, Messenger replies, comments and paused Click-to-WhatsApp ad drafts.",
        available: true,
        requiredCredentials: [
            { key: "accessToken", label: "Page access token", type: "password", placeholder: "Paste your page access token", hint: "A long-lived Page token with pages_messaging for replies and Page posting. We verify it with Meta before saving.", required: true, advanced: true },
            { key: "pageId", label: "Page ID", type: "text", placeholder: "e.g. 1234567890", hint: "Your Facebook Page ID. Meta login fills this in automatically; with a manual Page token, find it in your Page settings.", required: true, advanced: true },
            { key: "adAccountId", label: "Meta ad account ID", type: "text", placeholder: "e.g. act_1234567890", hint: "Optional. Needed only for paused Click-to-WhatsApp ad drafts. Use an ad account with a payment method and ads_management permission.", required: false, advanced: true },
            { key: "adsAccessToken", label: "Meta ads access token", type: "password", placeholder: "Optional user or system-user token", hint: "Optional. A user or system-user token with ads_management and pages_manage_ads. Facebook login saves this automatically; add it only if you connected with a manual Page token.", required: false, advanced: true },
        ],
    },
    {
        channel: "sms",
        displayName: "SMS",
        description: "Send campaign texts to customers through Arkesel or mNotify. Standard message rates apply.",
        available: true,
        requiredCredentials: [
            { key: "provider", label: "SMS provider", type: "select", options: [{ value: "arkesel", label: "Arkesel" }, { value: "mnotify", label: "mNotify" }], hint: "Choose the provider that issued your API key. Arkesel is the default.", required: false },
            { key: "api_key", label: "Provider API key", type: "password", placeholder: "Paste your SMS API key", hint: "Created in your Arkesel or mNotify dashboard. Stored encrypted.", required: true },
            { key: "sender_id", label: "Sender ID", type: "text", placeholder: "e.g. MYSHOP", hint: "The name customers see. Up to 11 letters, numbers, spaces, - or _.", required: true },
        ],
    },
    {
        channel: "email",
        displayName: "Email",
        description: "Send campaign email from your own SMTP mailbox. Works with Google Workspace, Zoho, Mailgun and similar providers.",
        available: true,
        requiredCredentials: [
            { key: "smtp_host", label: "SMTP host", type: "text", placeholder: "smtp.example.com", hint: "Your mail provider's SMTP server, for example smtp.gmail.com or smtp.zoho.com.", required: true },
            { key: "smtp_port", label: "SMTP port", type: "text", placeholder: "587", hint: "Usually 587 for STARTTLS or 465 for SSL.", required: true },
            { key: "smtp_security", label: "SMTP security", type: "select", options: [{ value: "starttls", label: "STARTTLS (recommended)" }, { value: "ssl", label: "SSL" }, { value: "none", label: "None" }], hint: "STARTTLS is used by most providers on port 587; SSL usually uses port 465.", required: false },
            { key: "smtp_username", label: "SMTP username", type: "text", placeholder: "you@example.com", hint: "Usually the mailbox address. Leave blank only for a relay that does not require login.", required: false },
            { key: "smtp_password", label: "SMTP password", type: "password", placeholder: "App password", hint: "Use an app password if your provider requires one. Stored encrypted.", required: false },
            { key: "from_email", label: "From address", type: "text", placeholder: "shop@example.com", hint: "The verified sender address customers will see.", required: true },
            { key: "from_name", label: "From name", type: "text", placeholder: "Your shop", hint: "Optional display name shown beside the From address.", required: false },
        ],
    },
    {
        channel: "instagram",
        displayName: "Instagram",
        description: "Publish product posts to your Instagram feed from the marketing studio.",
        available: true,
        requiredCredentials: [
            { key: "accessToken", label: "IG access token", type: "password", placeholder: "Paste your IG access token", hint: "A Meta access token with instagram_basic and instagram_content_publish. We verify it with Meta before saving.", required: true },
            { key: "pageId", label: "IG user ID", type: "text", placeholder: "e.g. 178414...", hint: "Your Instagram Business account ID. Meta accepts the token only for this account.", required: true },
        ],
    },
    {
        channel: "tiktok",
        displayName: "TikTok",
        description: "Connect your TikTok account securely. Publishing stays off until TikTok approves the Content Posting API.",
        available: true,
        requiredCredentials: [],
    },
    {
        channel: "snapchat",
        displayName: "Snapchat",
        description: "Stories, placements and AR shoppable snaps.",
        available: false,
        requiredCredentials: [],
    },
];

/* Common mailbox presets. Sellers should not have to remember SMTP host, port
   and security values; choosing a provider fills them in and they stay editable. */
const EMAIL_PRESETS = [
    { value: "gmail", label: "Gmail / Google Workspace", host: "smtp.gmail.com", port: "587", security: "starttls", hint: "Use a Google App Password, not your normal password." },
    { value: "zoho", label: "Zoho Mail", host: "smtp.zoho.com", port: "587", security: "starttls", hint: "Use a Zoho app-specific password if two-factor authentication is on." },
    { value: "outlook", label: "Outlook / Microsoft 365", host: "smtp.office365.com", port: "587", security: "starttls", hint: "Microsoft may require an app password or SMTP AUTH enabled on the mailbox." },
    { value: "mailgun", label: "Mailgun", host: "smtp.mailgun.org", port: "587", security: "starttls", hint: "Use the SMTP credentials from your Mailgun domain settings." },
    { value: "other", label: "Other / custom SMTP", host: "", port: "587", security: "starttls", hint: "Ask your mail provider for the SMTP host and port." },
];

/* Kept for future platform-run channels. Email and SMS are seller-configured,
   so they must never show a misleading "Provided by AILegal AI" state. */
const PLATFORM_PROVIDED = new Set();

/* =========================================================
 AI PILL
========================================================= */

function AiPill() {
    return (
        <span className="inline-flex items-center gap-0.5 rounded-full bg-ai-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ai">
            <Sparkles className="h-2.5 w-2.5" /> AI
        </span>
    );
}

/* =========================================================
 COMPONENT
========================================================= */

const Settings = () => {
    const { settings, loading, error, saving, updateSettings, refetch } = useSettings();
    const { isOnline } = useOnlineStatus();
    const profile = useAuthStore((s) => s.profile);

    const [activeTab, setActiveTab] = useState(() => {
        const p = new URLSearchParams(window.location.search).get("tab");
        return p && TAB_VALUES.includes(p) ? p : "general";
    });

    const [saved, setSaved] = useState(false);
    const [saveError, setSaveError] = useState("");
    const [paystackSecret, setPaystackSecret] = useState("");
    const [paystackCopied, setPaystackCopied] = useState(false);

    /* -------------------- GENERAL ========================================= */

    const [general, setGeneral] = useState({
        businessName: "",
        businessCategory: "Fashion & Apparel",
        businessEmail: "",
        businessPhone: "",
        currency: "GHS",
        timezone: "Africa/Accra",
        language: "English",
        logoUrl: "",
        industry: "Fashion & apparel",
        country: "Ghana",
        businessRegion: null,
        businessArea: null,
        shopLocation: null,
        sellerLocation: null,
        greetingMessage: "Hello, welcome to our store. How can we help?",
        awayMessage: "We're away right now...",
        welcomeMessage: "Hi! Welcome to our store. How can we help you today?",
        orderConfirmation: "Your order has been received and is being processed.",
        deliveryTime: "2-3 business days",
        deliveryFees: [],
        redeliveryFeeAmount: null,
        paymentMethods: [],
        momoDestination: { accountName: "", accountNumber: "", enabled: false },
        paystack: {
            enabled: false,
            connected: false,
            mode: null,
            businessName: "",
            publicKey: "",
            secretKeySet: false,
            connectedAt: 0,
            webhookUrl: "",
        },
        riders: [],
        slaConfig: { enabled: true, firstResponseMinutes: 30 },
    });

    /* =======================================================
    AI
    ======================================================= */

    const [aiSettings, setAiSettings] = useState({
        enabled: true,
        autoReply: true,
        customerMemory: true,
        humanHandoff: true,
        orderAssistance: true,
        responseStyle: "Professional",
        confidenceThreshold: "Medium",
        aiTone: "professional",
        aiProvider: "groq",
        aiModel: "groq/compound-mini",
        aiHandoverThreshold: 0.5,
        returnPolicy: "Returns are accepted within 7 days for unworn items with tags.",
        exchangePolicy: "Size exchanges are available within 7 days subject to stock.",
    });
    const [aiSaving, setAiSaving] = useState(false);
    const [aiError, setAiError] = useState("");

    /* =======================================================
    CUSTOMER EXPERIENCE
    ======================================================= */

    const [customerSettings, setCustomerSettings] = useState({
        welcomeMessage: "Hi! Welcome to our store. How can we help you today?",
        orderConfirmation: "Your order has been received and is being processed.",
    });

    /* =======================================================
    NOTIFICATIONS
    ======================================================= */

    const [notifications, setNotifications] = useState({
        emailNotifications: null,
        browserNotifications: null,
    });

    /* =======================================================
    CHANNELS
    ======================================================= */

    const [channels, setChannels] = useState({});
    const [channelsLoading, setChannelsLoading] = useState(true);
    const [channelSaving, setChannelSaving] = useState(null);
    const [channelError, setChannelError] = useState("");

    /* =======================================================
    STOREFRONT
    ======================================================= */

    const [storefront, setStorefront] = useState({
        enabled: false,
        storeName: "",
        storeDescription: "Discover quality fashion, dresses, shoes and accessories.",
        showStock: true,
        showCustomerChat: true,
        allowOrdering: true,
    });

    /* =======================================================
    KNOWLEDGE BASE
    ======================================================= */

    const [knowledge, setKnowledge] = useState({
        productInformation: true,
        faq: true,
        faqContent: "",
        deliveryPolicy: true,
        deliveryPolicyContent: "",
        returnPolicy: true,
        returnPolicyContent: "",
        paymentPolicy: true,
        paymentPolicyContent: "",
        businessInformation: true,
        businessInformationContent: "",
        orderInformation: true,
        orderInformationContent: "",
    });

    /* =======================================================
    TEAM
    ======================================================= */

    const [teamMembers, setTeamMembers] = useState([]);
    const [teamLoading, setTeamLoading] = useState(false);
    const [teamError, setTeamError] = useState("");
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteForm, setInviteForm] = useState({ name: "", email: "", role: "Agent" });

    /* =======================================================
    SECURITY
    ======================================================= */

    const [security, setSecurity] = useState({
        twoFactor: false,
        loginNotifications: true,
        sessionTimeout: "30 minutes",
    });

    const [show2FAModal, setShow2FAModal] = useState(false);
    const [twoFAStatus, setTwoFAStatus] = useState({ enabled: false });
    const [twoFASetup, setTwoFASetup] = useState(null);
    const [twoFACode, setTwoFACode] = useState("");
    const [twoFALoading, setTwoFALoading] = useState(false);
    const [twoFAError, setTwoFAError] = useState("");

    const [passwordData, setPasswordData] = useState({ current: "", newPass: "" });
    const [passwordError, setPasswordError] = useState("");
    const [passwordSuccess, setPasswordSuccess] = useState("");
    const [passwordLoading, setPasswordLoading] = useState(false);

    const [sessions, setSessions] = useState([]);
    const [sessionsLoading, setSessionsLoading] = useState(false);
    const [sessionsError, setSessionsError] = useState("");

    const [loginHistory, setLoginHistory] = useState([]);
    const [loginHistoryLoading, setLoginHistoryLoading] = useState(false);

    /* =======================================================
    WEBHOOKS (kept locally; fashion has no webhook backend yet)
    ======================================================= */

    const [webhooks, setWebhooks] = useState([]);
    const [webhookUrl, setWebhookUrl] = useState("");
    const [webhookSecret, setWebhookSecret] = useState("");
    const [webhookEvents, setWebhookEvents] = useState([]);
    const [createdSecret, setCreatedSecret] = useState(null);

    const logoInputRef = useRef(null);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const confirm = useConfirm();

    /* =======================================================
    LOAD / SYNC
    ======================================================= */

    useEffect(() => {
        (async () => {
            await Promise.resolve();
            if (!settings) return;
            if (settings.general) setGeneral((c) => ({ ...c, ...settings.general }));
            if (settings.ai) setAiSettings((c) => ({ ...c, ...settings.ai }));
            if (settings.customer) setCustomerSettings((c) => ({ ...c, ...settings.customer }));
            if (settings.notifications) setNotifications((c) => ({ ...c, ...settings.notifications }));
            if (settings.channels) setChannels((c) => ({ ...c, ...settings.channels }));
            if (settings.storefront) setStorefront((c) => ({ ...c, ...settings.storefront }));
            if (settings.knowledge) setKnowledge((c) => ({ ...c, ...settings.knowledge }));
            if (Array.isArray(settings.team)) setTeamMembers(settings.team);
            if (Array.isArray(settings.webhooks)) setWebhooks(settings.webhooks);
            if (settings.security) setSecurity((c) => ({ ...c, ...settings.security }));
        })();
    }, [settings]);

    useEffect(() => {
        (async () => {
            await Promise.resolve();
            if (profile && profile.businessName && !general.businessName) {
                setGeneral((c) => ({ ...c, businessName: profile.businessName, businessEmail: profile.email || c.businessEmail }));
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile]);

    useEffect(() => {
        refreshChannels();
        fetchTeamMembers();
        fetchTwoFAStatus();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* =======================================================
    UPDATERS
    ======================================================= */

    const updateGeneral = (field, value) => setGeneral((c) => ({ ...c, [field]: value }));


    const updateAI = async (field, value) => {
        setAiSettings((c) => ({ ...c, [field]: value }));
        setAiError("");
        setAiSaving(true);
        try {
            await updateSettings({ ai: { [field]: value } });
        } catch (err) {
            setAiSettings((c) => ({ ...c, [field]: typeof value === "boolean" ? !value : c[field] }));
            setAiError(err.message || "Failed to save AI setting");
        } finally {
            setAiSaving(false);
        }
    };

    const updateCustomer = (field, value) => setCustomerSettings((c) => ({ ...c, [field]: value }));

    const updateKnowledge = async (field, value) => {
        setKnowledge((c) => ({ ...c, [field]: value }));
        try {
            await updateSettings({ knowledge: { [field]: value } });
        } catch (err) {
            console.error(err);
        }
    };

    const updateSecurity = (field, value) => setSecurity((c) => ({ ...c, [field]: value }));


    const updateStorefrontLocal = (field, value) => setStorefront((c) => ({ ...c, [field]: value }));

    /* =======================================================
    CHANNEL ACTIONS
    ======================================================= */

    const applyChannel = (channelType, patch) =>
        setChannels((prev) => ({ ...prev, [channelType]: { ...prev[channelType], ...patch } }));

    const channelFromResult = (ch) => ({
        enabled: ch.enabled,
        status: ch.status,
        displayName: ch.displayName || "",
        credentials: ch.credentials ?? null,
        configuredCredentials: ch.configuredCredentials ?? [],
        metadata: ch.metadata ?? null,
        lastConnectedAt: ch.lastConnectedAt,
    });

    // Kept outside the mount effect so the cards and the manage dialog can
    // re-read the server after a save without reloading the page. Silent by
    // design: `channelsLoading` starts true and is cleared on the first load,
    // so a background refresh does not flicker the grid back to a spinner.
    const refreshChannels = async () => {
        try {
            const data = await api.channels.list();
            const map = {};
            (Array.isArray(data) ? data : []).forEach((ch) => {
                map[ch.type] = channelFromResult(ch);
            });
            setChannels((prev) => ({ ...prev, ...map }));
        } catch (err) {
            console.error("Failed to fetch channels:", err);
        } finally {
            setChannelsLoading(false);
        }
    };

    const updateChannel = async (channelType, enabled) => {
        setChannelError("");
        setChannelSaving(channelType);
        try {
            if (enabled) {
                await api.channels.create({ type: channelType, enabled: true });
                const connected = await api.channels.connect(channelType);
                applyChannel(channelType, channelFromResult(connected));
            } else {
                await api.channels.disconnect(channelType);
                applyChannel(channelType, { enabled: false, status: "disconnected" });
            }
            await refreshChannels();
        } catch (err) {
            setChannelError(err.message || `Failed to update ${channelType} channel`);
        } finally {
            setChannelSaving(null);
        }
    };

    // Turning off a platform-provided channel opts this workspace out instead
    // of disconnecting a connection it never made, and keeps whatever
    // credentials are already stored.
    const turnOffChannel = async (channelType) => {
        setChannelError("");
        setChannelSaving(channelType);
        try {
            const state = channels[channelType];
            await api.channels.create({
                type: channelType,
                enabled: false,
                credentials: state?.credentials ?? null,
                metadata: { ...(state?.metadata || {}), optedOut: true },
            });
            await refreshChannels();
        } catch (err) {
            setChannelError(err.message || `Failed to update ${channelType} channel`);
        } finally {
            setChannelSaving(null);
        }
    };

    const connectWhatsApp = async (credentials) => {
        const result = await api.channels.whatsapp.setup({ credentials });
        applyChannel("whatsapp", channelFromResult(result.channel));
        return result;
    };

    const connectTelegram = async (credentials) => {
        const result = await api.channels.telegram.setup({ credentials });
        applyChannel("telegram", channelFromResult(result.channel));
        return result;
    };

    const connectInstagram = async (credentials) => {
        const result = await api.channels.instagram.setup({ credentials });
        applyChannel("instagram", channelFromResult(result.channel));
        return result;
    };

    /* =======================================================
    TEAM
    ======================================================= */

    async function fetchTeamMembers() {
        setTeamLoading(true);
        try {
            const data = await api.team.list();
            setTeamMembers(Array.isArray(data) ? data : []);
        } catch (err) {
            setTeamError(err.message || "Failed to load team members");
        } finally {
            setTeamLoading(false);
        }
    }

    const handleAddTeamMember = async () => {
        if (!inviteForm.name.trim() || !inviteForm.email.trim()) {
            setTeamError("Name and email are required");
            return;
        }
        setTeamError("");
        try {
            const member = await api.team.add({ name: inviteForm.name.trim(), email: inviteForm.email.trim(), role: inviteForm.role });
            setTeamMembers((prev) => [...prev, member]);
            setShowInviteModal(false);
            setInviteForm({ name: "", email: "", role: "Agent" });
        } catch (err) {
            setTeamError(err.message || "Failed to add team member");
        }
    };

    const removeTeamMember = (member) => {
        confirm.ask({
            variant: "danger",
            title: `Remove ${member.name}?`,
            description: "They lose access to this workspace immediately. This cannot be undone.",
            confirmLabel: "Remove member",
            onConfirm: async () => {
                try {
                    await api.team.remove(member.id);
                    setTeamMembers((prev) => prev.filter((m) => m.id !== member.id));
                } catch (err) {
                    setTeamError(err.message || "Failed to remove team member");
                }
            },
        });
    };

    /* =======================================================
    2FA / PASSWORD / SESSIONS
    ======================================================= */

    async function fetchTwoFAStatus() {
        try {
            const status = await api.twoFactor.status();
            setTwoFAStatus(status || { enabled: false });
            setSecurity((c) => ({ ...c, twoFactor: !!status?.enabled }));
        } catch {
            /* endpoint may be unavailable */
        }
    }

    const handle2FASetup = async () => {
        setTwoFAError("");
        setTwoFALoading(true);
        try {
            const setup = await api.twoFactor.setup();
            setTwoFASetup(setup);
        } catch (err) {
            setTwoFAError(err.message || "Could not start 2FA setup");
        } finally {
            setTwoFALoading(false);
        }
    };

    const handle2FAConfirm = async () => {
        if (!twoFACode.trim()) {
            setTwoFAError("Please enter the verification code");
            return;
        }
        setTwoFAError("");
        setTwoFALoading(true);
        try {
            await api.twoFactor.confirm(twoFACode.trim());
            await fetchTwoFAStatus();
            setShow2FAModal(false);
            setTwoFACode("");
            setTwoFASetup(null);
        } catch (err) {
            setTwoFAError(err.message || "Invalid verification code");
        } finally {
            setTwoFALoading(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        setPasswordError("");
        setPasswordSuccess("");
        if (!passwordData.current || !passwordData.newPass) {
            setPasswordError("All fields are required");
            return;
        }
        if (passwordData.newPass.length < 6) {
            setPasswordError("Password must be at least 6 characters");
            return;
        }
        setPasswordLoading(true);
        try {
            await api.account.changePassword(passwordData.current, passwordData.newPass);
            setPasswordSuccess("Password updated successfully");
            setPasswordData({ current: "", newPass: "" });
        } catch (err) {
            setPasswordError(err.message || "Failed to update password");
        } finally {
            setPasswordLoading(false);
        }
    };

    const fetchSessions = async () => {
        setSessionsLoading(true);
        setSessionsError("");
        try {
            const data = await api.sessions.list();
            setSessions(Array.isArray(data) ? data : []);
        } catch (err) {
            setSessionsError(err.message || "Failed to load sessions");
        } finally {
            setSessionsLoading(false);
        }
    };

    useEffect(() => {
        (async () => {
            await fetchSessions();
        })();
    }, []);

    const revokeSession = (session) => {
        confirm.ask({
            variant: "danger",
            title: "Revoke this session?",
            description: "That device will be signed out and will need to sign in again.",
            confirmLabel: "Revoke",
            onConfirm: async () => {
                try {
                    await api.sessions.revoke(session.id);
                    setSessions((prev) => prev.filter((s) => s.id !== session.id));
                } catch (err) {
                    setSessionsError(err.message || "Failed to revoke session");
                }
            },
        });
    };

    const fetchLoginHistory = async () => {
        setLoginHistoryLoading(true);
        try {
            const history = await api.security.loginHistory(50);
            setLoginHistory(Array.isArray(history) ? history : []);
        } catch (err) {
            console.warn("Failed to fetch login history:", err);
        } finally {
            setLoginHistoryLoading(false);
        }
    };

    /* =======================================================
    WEBHOOKS
    ======================================================= */

    const toggleWebhookEvent = (value) =>
        setWebhookEvents((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));

    const persistWebhooks = async (next) => {
        setWebhooks(next);
        try {
            await updateSettings({ webhooks: next });
        } catch (err) {
            setSaveError(err.message || "Could not save webhook endpoints");
        }
    };

    const addWebhook = async () => {
        if (!webhookUrl.trim() || webhookEvents.length === 0) return;
        const secret = webhookSecret.trim() || Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
        await persistWebhooks([
            ...webhooks,
            { id: Date.now().toString(36), url: webhookUrl.trim(), events: webhookEvents, secret, isActive: true, createdAt: new Date().toISOString() },
        ]);
        setCreatedSecret(webhookSecret.trim() ? null : secret);
        setWebhookUrl("");
        setWebhookSecret("");
        setWebhookEvents([]);
    };

    const removeWebhook = (endpoint) => {
        confirm.ask({
            variant: "danger",
            title: "Delete this endpoint?",
            description: "Events will stop being delivered here. This cannot be undone.",
            confirmLabel: "Delete endpoint",
            onConfirm: async () => {
                await persistWebhooks(webhooks.filter((ep) => ep.id !== endpoint.id));
                setCreatedSecret(null);
            },
        });
    };

    /* =======================================================
    LOGO
    ======================================================= */

    const handleLogoUpload = async (file) => {
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            setSaveError("Logo must be under 5 MB");
            return;
        }
        setUploadingLogo(true);
        try {
            // The picture is stored on our own server, so the agent and the
            // storefront can both use it.
            const url = await uploadImage(file);
            updateGeneral("logoUrl", url);
        } catch (e) {
            setSaveError(e instanceof Error ? e.message : "Upload failed");
        } finally {
            setUploadingLogo(false);
        }
    };

    /* =======================================================
    SAVE / RESET
    ======================================================= */

    const copyPaystackWebhook = async () => {
        const url = general.paystack?.webhookUrl;
        if (!url) return;
        try {
            await navigator.clipboard.writeText(url);
            setPaystackCopied(true);
            setTimeout(() => setPaystackCopied(false), 2000);
        } catch {
            toast.error("Could not copy the webhook URL");
        }
    };

    const handleSave = async () => {
        setSaveError("");
        const locationError = googleMapsLinkError(general.shopLocation?.mapUrl)
            || googleMapsLinkError(general.sellerLocation?.mapUrl);
        if (locationError) {
            setSaveError(locationError);
            return;
        }
        try {
            await updateSettings({
                general: {
                    ...general,
                    paystack: {
                        ...(general.paystack ?? {}),
                        secretKey: paystackSecret.trim(),
                    },
                },
                ai: aiSettings,
                customer: customerSettings,
                notifications,
                channels,
                storefront,
                knowledge,
                team: teamMembers,
                webhooks,
                security,
            });
            setPaystackSecret("");
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
        } catch (err) {
            setSaveError(err.message || "Failed to save settings");
        }
    };

    /* =======================================================
    RENDER
    ======================================================= */

    if (loading) {
        return (
            <div className="flex items-center justify-center py-24">
                <Spinner size="xl" />
            </div>
        );
    }

    if (error && !settings) {
        return <ErrorState description="We couldn't load your settings. Please try again." onRetry={() => refetch()} />;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
                    <p className="text-sm text-muted-foreground">Configure your business, channels, AI assistant, and security.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" className="gap-1.5" onClick={refetch} disabled={saving}>
                        <RotateCcw className="h-4 w-4" /> Reset
                    </Button>
                    <Button type="button" className="gap-1.5" onClick={handleSave} disabled={saving}>
                        {saving ? <Spinner size="sm" /> : saved ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
                        {saved ? "Saved" : "Save changes"}
                    </Button>
                </div>
            </div>

            {saveError && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/[0.04] px-4 py-2 text-xs font-medium text-destructive">
                    {saveError}
                </div>
            )}

            {(error || !isOnline) && settings && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-2 text-xs font-medium text-warning">
                    {!isOnline ? "Offline â€” showing saved settings" : "Connection issue â€” using cached settings"}
                </div>
            )}

            <Tabs value={activeTab} onChange={setActiveTab} tabs={TABS} />

            {activeTab === "general" && (
                <GeneralTab
                    general={general}
                    updateGeneral={updateGeneral}
                    logoInputRef={logoInputRef}
                    uploadingLogo={uploadingLogo}
                    handleLogoUpload={handleLogoUpload}
                    confirm={confirm}
                    updateCustomer={updateCustomer}
                    customerSettings={customerSettings}
                    storefront={storefront}
                    updateStorefrontLocal={updateStorefrontLocal}
                    profile={profile}
                    paystackSecret={paystackSecret}
                    setPaystackSecret={setPaystackSecret}
                    copyPaystackWebhook={copyPaystackWebhook}
                    paystackCopied={paystackCopied}
                />
            )}

            {activeTab === "channels" && (
                <ChannelsTab
                    channels={channels}
                    channelsLoading={channelsLoading}
                    channelSaving={channelSaving}
                    channelError={channelError}
                    updateChannel={updateChannel}
                    turnOffChannel={turnOffChannel}
                    connectWhatsApp={connectWhatsApp}
                    connectTelegram={connectTelegram}
                    connectInstagram={connectInstagram}
                    refreshChannels={refreshChannels}
                    profile={profile}
                />
            )}

            {activeTab === "ai" && (
                <AiTab
                    aiSettings={aiSettings}
                    updateAI={updateAI}
                    aiSaving={aiSaving}
                    aiError={aiError}
                    knowledge={knowledge}
                    updateKnowledge={updateKnowledge}
                    onSave={handleSave}
                />
            )}

            {activeTab === "webhooks" && (
                <WebhooksTab
                    webhooks={webhooks}
                    webhookUrl={webhookUrl}
                    setWebhookUrl={setWebhookUrl}
                    webhookSecret={webhookSecret}
                    setWebhookSecret={setWebhookSecret}
                    webhookEvents={webhookEvents}
                    toggleWebhookEvent={toggleWebhookEvent}
                    addWebhook={addWebhook}
                    removeWebhook={removeWebhook}
                    createdSecret={createdSecret}
                    setCreatedSecret={setCreatedSecret}
                    confirm={confirm}
                />
            )}

            {activeTab === "security" && (
                <SecurityTab
                    security={security}
                    updateSecurity={updateSecurity}
                    twoFAStatus={twoFAStatus}
                    on2FA={() => {
                        setShow2FAModal(true);
                        setTwoFASetup(null);
                        setTwoFACode("");
                        setTwoFAError("");
                        handle2FASetup();
                    }}
                    passwordData={passwordData}
                    setPasswordData={setPasswordData}
                    passwordError={passwordError}
                    passwordSuccess={passwordSuccess}
                    passwordLoading={passwordLoading}
                    onSubmitPassword={handlePasswordChange}
                    sessions={sessions}
                    sessionsLoading={sessionsLoading}
                    sessionsError={sessionsError}
                    revokeSession={revokeSession}
                    onRevokeAll={fetchSessions}
                    loginHistory={loginHistory}
                    loginHistoryLoading={loginHistoryLoading}
                    onLoadHistory={fetchLoginHistory}
                    teamMembers={teamMembers}
                    teamLoading={teamLoading}
                    teamError={teamError}
                    onInvite={() => setShowInviteModal(true)}
                    removeTeamMember={removeTeamMember}
                />
            )}

            {/* ================= 2FA ================= */}
            <Dialog
                open={show2FAModal}
                onClose={() => setShow2FAModal(false)}
                title="Set up two-factor authentication"
                description="Scan the QR code with your authenticator app (e.g. Google Authenticator)."
            >
                {twoFAError && (
                    <div className="mb-3 rounded-lg border border-destructive/30 bg-destructive/[0.04] px-3 py-2 text-xs text-destructive">{twoFAError}</div>
                )}
                {twoFALoading && !twoFASetup ? (
                    <div className="flex justify-center py-8">
                        <Spinner />
                    </div>
                ) : twoFASetup ? (
                    <div className="space-y-4">
                        {(twoFASetup.qrCode || twoFASetup.qrDataUrl) && (
                            <img
                                src={twoFASetup.qrCode || twoFASetup.qrDataUrl}
                                alt="2FA QR code"
                                className="mx-auto h-44 w-44 rounded-lg border border-border"
                            />
                        )}
                        {twoFASetup.secret && (
                            <div className="space-y-1.5">
                                <Label>Or enter this key manually</Label>
                                <code className="block select-all rounded-lg bg-muted p-3 text-center text-xs">{twoFASetup.secret}</code>
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <Label>Verification code</Label>
                            <Input
                                value={twoFACode}
                                onChange={(e) => setTwoFACode(e.target.value)}
                                placeholder="6-digit code"
                                className="text-center text-lg tracking-[0.5em]"
                                maxLength={6}
                            />
                        </div>
                        <Button className="w-full gap-1.5" disabled={twoFACode.length !== 6 || twoFALoading} onClick={handle2FAConfirm}>
                            {twoFALoading ? <Spinner size="sm" /> : <Shield className="h-4 w-4" />} Enable 2FA
                        </Button>
                    </div>
                ) : null}
            </Dialog>

            {/* ================= INVITE TEAM ================= */}
            <Dialog
                open={showInviteModal}
                onClose={() => setShowInviteModal(false)}
                title="Invite a team member"
                description="They receive an email invitation to join this workspace."
            >
                <div className="space-y-3">
                    {teamError && (
                        <div className="rounded-lg border border-destructive/30 bg-destructive/[0.04] px-3 py-2 text-xs text-destructive">{teamError}</div>
                    )}
                    <div className="space-y-1.5">
                        <Label>Name</Label>
                        <Input value={inviteForm.name} onChange={(e) => setInviteForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Ama Osei" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Email</Label>
                        <Input value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))} placeholder="name@example.com" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Role</Label>
                        <Select
                            value={inviteForm.role}
                            onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
                            options={[
                                { value: "Agent", label: "Agent" },
                                { value: "Manager", label: "Manager" },
                                { value: "Admin", label: "Admin" },
                            ]}
                        />
                    </div>
                    <Button className="w-full gap-1.5" onClick={handleAddTeamMember}>
                        <Send className="h-4 w-4" /> Send invitation
                    </Button>
                </div>
            </Dialog>

            <ConfirmDialog {...confirm.props} />
        </div>
    );
};

/* =========================================================
 GENERAL TAB
========================================================= */

function GeneralTab({ general, updateGeneral, logoInputRef, uploadingLogo, handleLogoUpload, updateCustomer, customerSettings, storefront, updateStorefrontLocal, profile, paystackSecret, setPaystackSecret, copyPaystackWebhook, paystackCopied }) {
    const set = updateGeneral;
    const riderIdRef = useRef(0);
    const [locationErrors, setLocationErrors] = useState({});
    const [storefrontCopied, setStorefrontCopied] = useState(false);
    const publicStorefrontUrl = profile?.uid
        ? `${window.location.origin}/store/${profile.uid}`
        : "";

    const feeRegionOptions = [
        ...GH_REGIONS,
        NATIONWIDE,
        ...(general.deliveryFees ?? [])
            .map((f) => String(f?.region ?? "").trim())
            .filter((r) => r && !GH_REGIONS.includes(r) && r !== NATIONWIDE),
    ].filter((r, i, all) => all.indexOf(r) === i);

    const regionOptions = [
        { value: "", label: "Not set" },
        ...GH_REGIONS.map((r) => ({ value: r, label: r })),
    ];

    const riderRegions = (general.deliveryFees ?? []).map((f) => f?.region).filter(Boolean);

    const addRider = () => {
        const name = (general.newRiderName ?? "").trim();
        if (!name) return;
        updateGeneral("riders", [
            ...(general.riders ?? []),
            { id: `rider-${(riderIdRef.current += 1)}`, name, phone: general.newRiderPhone ?? "", plate: general.newRiderPlate ?? "", regions: riderRegions, isActive: true },
        ]);
        updateGeneral("newRiderName", "");
        updateGeneral("newRiderPhone", "");
        updateGeneral("newRiderPlate", "");
    };

    const updateLocation = (key, field, value) => {
        const defaults = key === "shopLocation" ? EMPTY_SHOP_LOCATION : EMPTY_SELLER_LOCATION;
        const current = { ...defaults, ...(general[key] ?? {}) };
        const next = { ...current, [field]: value };
        if (key === "shopLocation" && field === "region") next.area = "";
        set(key, next);
    };

    const clearLocation = (key) => {
        set(key, null);
        setLocationErrors((prev) => ({ ...prev, [key]: "" }));
    };

    const useLegacyShop = () => {
        set("shopLocation", {
            ...EMPTY_SHOP_LOCATION,
            country: general.country || "Ghana",
            region: general.businessRegion || "",
            area: general.businessArea || "",
        });
    };

    const renderLocationCard = (key) => {
        const isShop = key === "shopLocation";
        const defaults = isShop ? EMPTY_SHOP_LOCATION : EMPTY_SELLER_LOCATION;
        const location = { ...defaults, ...(general[key] ?? {}) };
        const onlineOnly = isShop && location.hasPhysicalShop === false;
        const canShare = hasLocationDetails(location) || onlineOnly;
        const error = locationErrors[key] || "";
        return (
            <Card key={key} className="space-y-4 p-6">
                <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            {isShop ? <Store className="h-5 w-5 text-primary" /> : <MapPin className="h-5 w-5 text-primary" />}
                            <h2 className="font-semibold">{isShop ? "Shop location" : "Seller location"}</h2>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {isShop
                                ? "A physical shop customers can visit. Use a separate seller location if your collection point or office is elsewhere."
                                : "A separate business, collection, or operating location. This is not copied from your shop location."}
                        </p>
                    </div>
                    <Badge variant={location.isPublic && canShare && !onlineOnly ? "success" : "secondary"}>
                        {location.isPublic && canShare && !onlineOnly ? "Public" : "Private"}
                    </Badge>
                </div>

                {isShop && (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-2">
                        <div>
                            <p className="text-sm font-medium">We have a physical shop</p>
                            <p className="text-[11px] text-muted-foreground">Turn this off if you only sell online.</p>
                        </div>
                        <Switch
                            checked={location.hasPhysicalShop !== false}
                            onCheckedChange={(v) => updateLocation(key, "hasPhysicalShop", v)}
                            aria-label="We have a physical shop"
                        />
                    </div>
                )}

                {isShop && !general[key] && (general.businessRegion || general.businessArea) && (
                    <div className="rounded-lg border border-border/70 bg-muted/40 p-3 text-xs text-muted-foreground">
                        <p>
                            Your delivery shop region is {general.businessRegion || "not set"}
                            {general.businessArea ? ` (${general.businessArea})` : ""}. It stays private until you add a Shop Location.
                        </p>
                        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={useLegacyShop}>
                            Use current region and area
                        </Button>
                    </div>
                )}

                {onlineOnly ? (
                    <p className="rounded-lg border border-border/70 bg-muted/40 p-3 text-xs text-muted-foreground">
                        You operate online, so the assistant will say you do not have a physical shop. Add a Seller Location if customers can collect or visit you elsewhere.
                    </p>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                        {!isShop && (
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label>Location name (optional)</Label>
                                <Input
                                    value={location.name ?? ""}
                                    onChange={(e) => updateLocation(key, "name", e.target.value)}
                                    placeholder="e.g. Collection point"
                                />
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <Label>Country</Label>
                            <Input value={location.country ?? ""} onChange={(e) => updateLocation(key, "country", e.target.value)} placeholder="Ghana" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Region</Label>
                            <Select
                                value={location.region ?? ""}
                                onChange={(e) => updateLocation(key, "region", e.target.value)}
                                options={[{ value: "", label: "Not set" }, ...GH_REGIONS.map((r) => ({ value: r, label: r }))]}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>City or town</Label>
                            <Input value={location.city ?? ""} onChange={(e) => updateLocation(key, "city", e.target.value)} placeholder="e.g. Accra" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Area or neighbourhood</Label>
                            <Input value={location.area ?? ""} onChange={(e) => updateLocation(key, "area", e.target.value)} placeholder="e.g. Osu" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Street address (optional)</Label>
                            <Input value={location.street ?? ""} onChange={(e) => updateLocation(key, "street", e.target.value)} placeholder="e.g. 12 Oxford Street" />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Landmark (optional)</Label>
                            <Input value={location.landmark ?? ""} onChange={(e) => updateLocation(key, "landmark", e.target.value)} placeholder="e.g. Opposite the pharmacy" />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label>Google Maps link (optional)</Label>
                            <Input
                                type="url"
                                value={location.mapUrl ?? ""}
                                onChange={(e) => {
                                    updateLocation(key, "mapUrl", e.target.value);
                                    setLocationErrors((prev) => ({ ...prev, [key]: "" }));
                                }}
                                onBlur={() => setLocationErrors((prev) => ({ ...prev, [key]: googleMapsLinkError(location.mapUrl) }))}
                                placeholder="https://maps.app.goo.gl/..."
                            />
                            {error ? (
                                <p className="text-xs text-destructive">{error}</p>
                            ) : (
                                <p className="text-[11px] text-muted-foreground">Only HTTPS Google Maps links are accepted. The link is never fetched by our server.</p>
                            )}
                        </div>
                    </div>
                )}

                <div className="flex items-start justify-between gap-3 rounded-lg border border-border/70 px-3 py-3">
                    <div className="space-y-1">
                        <p className="text-sm font-medium">Share with customers</p>
                        <p className="text-[11px] text-muted-foreground">
                            {onlineOnly
                                ? "Off while you operate online."
                                : canShare
                                    ? "The assistant may share this location only while this is on."
                                    : "Add a location detail before sharing."}
                        </p>
                    </div>
                    <Switch
                        checked={location.isPublic === true}
                        onCheckedChange={(v) => updateLocation(key, "isPublic", v)}
                        disabled={!canShare || onlineOnly}
                        aria-label={`Share ${isShop ? "shop" : "seller"} location with customers`}
                    />
                </div>

                <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] text-muted-foreground">
                        Private locations are never sent to the AI as text.
                    </p>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 text-destructive"
                        disabled={!general[key]}
                        onClick={() => clearLocation(key)}
                    >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                </div>
            </Card>
        );
    };

    return (
        <div className="max-w-2xl space-y-6">
            <Card className="space-y-4 p-6">
                <h2 className="font-semibold">Business profile</h2>
                <div className="space-y-1.5">
                    <Label>Logo</Label>
                    <div className="flex items-center gap-3">
                        {general.logoUrl ? (
                            <img src={resolveMediaUrl(general.logoUrl)} alt="Business logo" className="h-14 w-14 rounded-lg border border-border object-cover" />
                        ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                                No logo
                            </div>
                        )}
                        <div className="space-y-2">
                            <div className="flex gap-2">
                                <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={uploadingLogo} onClick={() => logoInputRef.current?.click()}>
                                    {uploadingLogo ? <Spinner size="sm" /> : <Upload className="h-3.5 w-3.5" />} Upload
                                </Button>
                                {general.logoUrl && (
                                    <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-destructive" onClick={() => set("logoUrl", null)}>
                                        <X className="h-3.5 w-3.5" /> Remove
                                    </Button>
                                )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">PNG, JPG or WebP, up to 10 MB.</p>
                        </div>
                    </div>
                    <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        aria-label="Upload logo"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleLogoUpload(file);
                            e.target.value = "";
                        }}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Business name</Label>
                    <Input value={general.businessName ?? ""} onChange={(e) => set("businessName", e.target.value)} placeholder="Your store name" aria-label="Business name" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label>Industry</Label>
                        <Input value={general.businessCategory ?? ""} onChange={(e) => set("businessCategory", e.target.value)} placeholder="Fashion & apparel" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Country</Label>
                        <Input value={general.country ?? "Ghana"} onChange={(e) => set("country", e.target.value)} placeholder="Ghana" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Language</Label>
                        <Input value={general.language ?? ""} onChange={(e) => set("language", e.target.value)} placeholder="English" />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="businessRegion">Shop region</Label>
                        <Select
                            id="businessRegion"
                            value={general.businessRegion ?? ""}
                            onChange={(e) => {
                                set("businessRegion", e.target.value || null);
                                // Clear area when region changes so stale areas don't persist
                                set("businessArea", null);
                            }}
                            options={regionOptions}
                        />
                        <p className="text-xs text-muted-foreground">
                            Where your shop is. Delivery inside this region is same-day; everywhere else uses the lead time below.
                        </p>
                    </div>
                    {general.businessRegion && GHANA_AREAS[general.businessRegion] && (
                        <div className="space-y-1.5">
                            <Label htmlFor="businessArea">Shop area</Label>
                            <Select
                                id="businessArea"
                                value={general.businessArea ?? ""}
                                onChange={(e) => set("businessArea", e.target.value || null)}
                                options={[
                                    { value: "", label: "Select area" },
                                    ...GHANA_AREAS[general.businessRegion].map((a) => ({ value: a, label: a })),
                                ]}
                            />
                            <p className="text-xs text-muted-foreground">
                                The specific area your shop operates in. Used for delivery fee lookups.
                            </p>
                        </div>
                    )}
                    <div className="space-y-1.5">
                        <Label>Business email</Label>
                        <Input type="email" value={general.businessEmail ?? ""} onChange={(e) => set("businessEmail", e.target.value)} placeholder="store@example.com" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Business phone</Label>
                        <Input type="tel" value={general.businessPhone ?? ""} onChange={(e) => set("businessPhone", e.target.value)} placeholder="024 000 0000" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Currency</Label>
                        <Select
                            value={general.currency ?? "GHS"}
                            onChange={(e) => set("currency", e.target.value)}
                            options={[
                                { value: "GHS", label: "GHS â€” Ghana Cedi" },
                                { value: "USD", label: "USD â€” US Dollar" },
                                { value: "GBP", label: "GBP â€” British Pound" },
                                { value: "EUR", label: "EUR â€” Euro" },
                            ]}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Time zone</Label>
                        <Select
                            value={general.timezone ?? "Africa/Accra"}
                            onChange={(e) => set("timezone", e.target.value)}
                            options={[
                                { value: "Africa/Accra", label: "Africa/Accra" },
                                { value: "UTC", label: "UTC" },
                                { value: "Europe/London", label: "Europe/London" },
                            ]}
                        />
                    </div>
                </div>
            </Card>

            {renderLocationCard("shopLocation")}
            {renderLocationCard("sellerLocation")}

            <Card className="space-y-4 p-6">
                <h2 className="font-semibold">Customer-facing messages</h2>
                <div className="space-y-1.5">
                    <Label>Greeting message</Label>
                    <Textarea
                        value={general.greetingMessage ?? ""}
                        onChange={(e) => set("greetingMessage", e.target.value)}
                        rows={2}
                        placeholder="Hello, welcome to our store. How can we help?"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Away message</Label>
                    <Textarea
                        value={general.awayMessage ?? ""}
                        onChange={(e) => set("awayMessage", e.target.value)}
                        rows={2}
                        placeholder="We're away right now..."
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Order confirmation</Label>
                    <Textarea
                        value={customerSettings.orderConfirmation ?? ""}
                        onChange={(e) => updateCustomer("orderConfirmation", e.target.value)}
                        rows={2}
                        placeholder="Your order has been received and is being processed."
                    />
                </div>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Truck className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Delivery</h2>
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="deliveryTime">Delivery lead time outside your region</Label>
                    <Input
                        id="deliveryTime"
                        value={general.deliveryTime ?? ""}
                        onChange={(e) => set("deliveryTime", e.target.value)}
                        placeholder="e.g. 2-3 business days"
                    />
                    <p className="text-xs text-muted-foreground">
                        Applies to orders going to other regions. Orders inside your shop region are same-day, so this figure is only quoted for everywhere else.
                    </p>
                    <p className="text-xs text-muted-foreground">
                        The assistant quotes arrival dates from this â€” it promises the last day of the range, counting business days only. Leave empty to promise nothing.
                    </p>
                </div>
                <div className="space-y-1.5">
                    <Label>Delivery fees by region and area</Label>
                    {(general.deliveryFees ?? []).length === 0 && (
                        <p className="text-xs text-muted-foreground">
                            No delivery fees yet â€” add one so the assistant can quote a price instead of guessing.
                        </p>
                    )}
                    {(general.deliveryFees ?? []).map((row, idx) => {
                        const isShopRegion = row.region && row.region === general.businessRegion;
                        const areaList = GHANA_AREAS[row.region] ?? [];
                        return (
                        <div key={idx} className="flex flex-wrap items-center gap-2">
                            <Select
                                value={String(row.region ?? "")}
                                onChange={(e) => {
                                    const next = [...(general.deliveryFees ?? [])];
                                    next[idx] = { ...next[idx], region: e.target.value, area: "" };
                                    set("deliveryFees", next);
                                }}
                                options={[{ value: "", label: "Choose a region" }, ...feeRegionOptions.map((r) => ({ value: r, label: r }))]}
                                aria-label={`Region ${idx + 1}`}
                                className="w-40"
                            />
                            {isShopRegion && areaList.length > 0 ? (
                                <div className="min-w-32 flex-1">
                                    <Select
                                        value={String(row.area ?? "")}
                                        onChange={(e) => {
                                            const next = [...(general.deliveryFees ?? [])];
                                            next[idx] = { ...next[idx], area: e.target.value };
                                            set("deliveryFees", next);
                                        }}
                                        options={[{ value: "", label: "All areas" }, ...areaList.map((a) => ({ value: a, label: a }))]}
                                        aria-label={`Area for region ${idx + 1}`}
                                    />
                                </div>
                            ) : isShopRegion ? (
                                <div className="min-w-32 flex-1">
                                    <Input
                                        value={String(row.area ?? "")}
                                        onChange={(e) => {
                                            const next = [...(general.deliveryFees ?? [])];
                                            next[idx] = { ...next[idx], area: e.target.value };
                                            set("deliveryFees", next);
                                        }}
                                        placeholder="Area (optional)"
                                        aria-label={`Area for region ${idx + 1}`}
                                    />
                                </div>
                            ) : (
                                <span className="min-w-32 flex-1 text-xs text-muted-foreground">
                                    {row.region ? `Ships to ${row.region}` : "Select a region"}
                                </span>
                            )}
                            <div className="w-32">
                                <Input
                                    type="number"
                                    min={0}
                                    value={row.fee === undefined || row.fee === null || Number.isNaN(Number(row.fee)) ? "" : String(row.fee)}
                                    onChange={(e) => {
                                        const next = [...(general.deliveryFees ?? [])];
                                        next[idx] = { ...next[idx], fee: e.target.value === "" ? 0 : Number(e.target.value) };
                                        set("deliveryFees", next);
                                    }}
                                    placeholder="Fee"
                                    aria-label={`Fee for region ${idx + 1}`}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                aria-label={`Remove region ${idx + 1}`}
                                onClick={() => set("deliveryFees", (general.deliveryFees ?? []).filter((_, i) => i !== idx))}
                            >
                                <X className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                        );
                    })}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="gap-1.5"
                        onClick={() => set("deliveryFees", [...(general.deliveryFees ?? []), { region: "", area: "", fee: 0 }])}
                    >
                        <Plus className="h-3.5 w-3.5" /> Add region or area
                    </Button>
                    <p className="text-xs text-muted-foreground">
                        Pick a region for the whole of it, or name an area inside it to charge that area differently. Leave the area empty for a region-wide price. Choose &quot;Nationwide&quot; for the flat rate everywhere else.
                    </p>
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="redeliveryFeeAmount">Redelivery charge for cash orders</Label>
                    <div className="flex items-center gap-2">
                        <div className="w-32">
                            <Input
                                id="redeliveryFeeAmount"
                                type="number"
                                min={0}
                                step="0.5"
                                value={general.redeliveryFeeAmount === null || general.redeliveryFeeAmount === undefined ? "" : String(general.redeliveryFeeAmount)}
                                onChange={(e) => set("redeliveryFeeAmount", e.target.value === "" ? null : Number(e.target.value))}
                                placeholder={String(DEFAULT_REDELIVERY_FEE)}
                            />
                        </div>
                        <span className="text-sm text-muted-foreground">GHS</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Charged only when a customer confirms a cash order and is then not there, or asks to come another day. Leave empty to use GHS {DEFAULT_REDELIVERY_FEE}.
                    </p>
                </div>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Bike className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Delivery riders</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                    Cash on delivery is only offered in a region a rider covers. With nobody registered for a region, the assistant tells customers it cannot take cash there.
                </p>
                {(general.riders ?? []).length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
                        <p className="text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">{general.riders.length}</span> registered
                            {riderRegions.length > 0 ? `, covering ${[...new Set(riderRegions)].join(", ")}` : ""}.
                        </p>
                    </div>
                )}
                <div className="space-y-2">
                    {(general.riders ?? []).map((r) => (
                        <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-sm">
                            <div className="min-w-0">
                                <p className="font-medium">{r.name}</p>
                                <p className="text-xs text-muted-foreground">{r.phone || "No phone"} Â· {r.plate || "No plate"}</p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onClick={() => set("riders", (general.riders ?? []).filter((x) => x.id !== r.id))}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    ))}
                </div>
                <div className="space-y-1.5">
                    <Label>Add a rider</Label>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-40 flex-1">
                            <Input value={general.newRiderName ?? ""} onChange={(e) => set("newRiderName", e.target.value)} placeholder="e.g. Kofi Mensah" aria-label="Rider name" />
                        </div>
                        <div className="min-w-32 flex-1">
                            <Input value={general.newRiderPhone ?? ""} onChange={(e) => set("newRiderPhone", e.target.value)} placeholder="Phone, e.g. 024 123 4567" aria-label="Rider phone" />
                        </div>
                        <div className="min-w-32 flex-1">
                            <Input value={general.newRiderPlate ?? ""} onChange={(e) => set("newRiderPlate", e.target.value)} placeholder="Plate, e.g. GR 1234-22" aria-label="Rider plate" />
                        </div>
                        <Button type="button" className="gap-1.5" disabled={!(general.newRiderName ?? "").trim()} onClick={addRider}>
                            <Plus className="h-4 w-4" /> Add rider
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Riders cover your delivery regions above. Cash on delivery is only offered where a rider is registered.
                    </p>
                </div>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Payment methods</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                    Saved as a reference for your team. Customer payment instructions come from the Mobile Money destination above and your connected payment provider.
                </p>
                {(general.paymentMethods ?? []).length === 0 && (
                    <p className="text-xs text-muted-foreground">
                        No payment methods yet â€” add at least one so the assistant can answer payment questions instead of guessing.
                    </p>
                )}
                {(general.paymentMethods ?? []).map((pay, idx) => (
                    <div key={idx} className="space-y-2 rounded-lg border border-border p-3">
                        <div className="flex items-center gap-2">
                            <div className="flex-1">
                                <Select
                                    value={pay.method}
                                    onChange={(e) => {
                                        const next = [...(general.paymentMethods ?? [])];
                                        next[idx] = { ...next[idx], method: e.target.value };
                                        set("paymentMethods", next);
                                    }}
                                    options={PAYMENT_METHOD_OPTIONS.map((m) => ({ value: m, label: m }))}
                                    aria-label={`Payment method ${idx + 1}`}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                aria-label={`Remove payment method ${idx + 1}`}
                                onClick={() => set("paymentMethods", (general.paymentMethods ?? []).filter((_, i) => i !== idx))}
                            >
                                <X className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label>Mobile money / account number</Label>
                                <Input
                                    value={pay.number ?? ""}
                                    onChange={(e) => {
                                        const next = [...(general.paymentMethods ?? [])];
                                        next[idx] = { ...next[idx], number: e.target.value };
                                        set("paymentMethods", next);
                                    }}
                                    placeholder="e.g. 0244 123 456"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label>Registered account name</Label>
                                <Input
                                    value={pay.accountName ?? ""}
                                    onChange={(e) => {
                                        const next = [...(general.paymentMethods ?? [])];
                                        next[idx] = { ...next[idx], accountName: e.target.value };
                                        set("paymentMethods", next);
                                    }}
                                    placeholder="Name on the account (e.g. Ama Osei)"
                                />
                            </div>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                            The registered name may be different from your shop name. This is a reference only.
                        </p>
                    </div>
                ))}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => set("paymentMethods", [...(general.paymentMethods ?? []), { method: PAYMENT_METHOD_OPTIONS[0], number: "", accountName: "" }])}
                >
                    <Plus className="h-3.5 w-3.5" /> Add payment method
                </Button>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Smartphone className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Mobile Money payments</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                    Customers send money straight to this number, then you confirm each payment from your own MoMo statement once it arrives. Nothing is held on your behalf in between.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label>Registered account name</Label>
                        <Input
                            value={general.momoDestination?.accountName ?? ""}
                            onChange={(e) => set("momoDestination", { ...(general.momoDestination ?? {}), accountName: e.target.value })}
                            placeholder="Name on the MoMo account (e.g. Ama Osei)"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>MoMo number to receive payment</Label>
                        <Input
                            value={general.momoDestination?.accountNumber ?? ""}
                            onChange={(e) => set("momoDestination", { ...(general.momoDestination ?? {}), accountNumber: e.target.value })}
                            placeholder="e.g. 0244 123 456"
                        />
                    </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Accept Mobile Money payments</p>
                        <p className="text-xs text-muted-foreground">
                            {(general.momoDestination?.accountNumber ?? "").trim()
                                ? "The assistant can send a customer this number and track the order until you confirm the money."
                                : "Add the number you want to receive money on first."}
                        </p>
                    </div>
                    <Switch
                        checked={!!general.momoDestination?.enabled}
                        onCheckedChange={(v) => set("momoDestination", { ...(general.momoDestination ?? {}), enabled: v })}
                        disabled={!(general.momoDestination?.accountNumber ?? "").trim()}
                        aria-label="Accept Mobile Money payments"
                    />
                </div>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex flex-wrap items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Card and bank payments</h2>
                    {general.paystack?.connected ? (
                        <Badge variant="success">Connected</Badge>
                    ) : (
                        <Badge variant="secondary">Not connected</Badge>
                    )}
                    {general.paystack?.mode === "demo" && <Badge variant="warning">Demo test keys</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">
                    Connect your own Paystack account so customers pay you directly. AILegal never holds the money; Paystack settles it to your account. Your AILegal plan is billed separately.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label>Paystack business name</Label>
                        <Input
                            value={general.paystack?.businessName ?? ""}
                            onChange={(e) => set("paystack", { ...(general.paystack ?? {}), businessName: e.target.value })}
                            placeholder="Name shown in your Paystack dashboard"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Public key (optional)</Label>
                        <Input
                            value={general.paystack?.publicKey ?? ""}
                            onChange={(e) => set("paystack", { ...(general.paystack ?? {}), publicKey: e.target.value })}
                            placeholder="pk_live_... or pk_test_..."
                        />
                    </div>
                </div>
                <div className="space-y-1.5">
                    <Label>{general.paystack?.secretKeySet ? "Replace secret key (optional)" : "Secret key"}</Label>
                    <Input
                        type="password"
                        autoComplete="off"
                        value={paystackSecret}
                        onChange={(e) => {
                            const value = e.target.value;
                            setPaystackSecret(value);
                            if (value.trim() && !general.paystack?.connected) {
                                set("paystack", { ...(general.paystack ?? {}), enabled: true });
                            }
                        }}
                        placeholder="sk_live_... or sk_test_..."
                    />
                    <p className="text-xs text-muted-foreground">
                        Stored encrypted and never shown again. Find it in Paystack Dashboard â†’ Settings â†’ API Keys &amp; Webhooks.
                    </p>
                </div>
                {general.paystack?.webhookUrl && (
                    <div className="space-y-1.5">
                        <Label>Webhook URL to paste in Paystack</Label>
                        <div className="flex items-center gap-2">
                            <Input value={general.paystack.webhookUrl} readOnly className="font-mono text-xs" />
                            <Button type="button" variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={copyPaystackWebhook}>
                                {paystackCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                {paystackCopied ? "Copied" : "Copy"}
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Add this once in your Paystack dashboard so card payments are confirmed automatically.
                        </p>
                    </div>
                )}
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Accept card and bank payments</p>
                        <p className="text-xs text-muted-foreground">
                            {general.paystack?.connected
                                ? "Customers can pay through your connected Paystack account."
                                : paystackSecret.trim()
                                    ? "Save to connect this account."
                                    : "Add your secret key first."}
                        </p>
                    </div>
                    <Switch
                        checked={!!general.paystack?.enabled}
                        onCheckedChange={(v) => set("paystack", { ...(general.paystack ?? {}), enabled: v })}
                        disabled={!general.paystack?.connected && !paystackSecret.trim()}
                        aria-label="Accept card and bank payments"
                    />
                </div>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Timer className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Response SLA</h2>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Enable response SLA timers</p>
                        <p className="text-xs text-muted-foreground">Saved as an internal target. Timers and escalation are not enforced in the inbox yet.</p>
                    </div>
                    <Switch
                        checked={general.slaConfig?.enabled ?? true}
                        onCheckedChange={(v) => set("slaConfig", { ...(general.slaConfig ?? {}), enabled: v })}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Target first response (minutes)</Label>
                    <Input
                        type="number"
                        min={1}
                        max={1440}
                        value={general.slaConfig?.firstResponseMinutes ?? 30}
                        onChange={(e) => set("slaConfig", { ...(general.slaConfig ?? {}), firstResponseMinutes: Number(e.target.value) })}
                    />
                    <p className="text-xs text-muted-foreground">
                        Applies to NORMAL priority. High-priority chats get half this time, urgent a third, and low-priority double.
                    </p>
                </div>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <MessageCircle className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Customer experience</h2>
                </div>
                <div className="space-y-1.5">
                    <Label>Welcome message</Label>
                    <Textarea
                        rows={2}
                        value={customerSettings.welcomeMessage ?? ""}
                        onChange={(e) => updateCustomer("welcomeMessage", e.target.value)}
                        placeholder="Shown to customers when they open a chat"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Order confirmation</Label>
                    <Textarea
                        rows={2}
                        value={customerSettings.orderConfirmation ?? ""}
                        onChange={(e) => updateCustomer("orderConfirmation", e.target.value)}
                        placeholder="Sent to a customer after they place an order"
                    />
                </div>
                <p className="text-xs text-muted-foreground">
                    Customers can always start a chat and check out as guests, and the assistant collects phone numbers and email addresses in conversation whenever they are needed.
                </p>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Globe className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Storefront</h2>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Enable storefront</p>
                        <p className="text-xs text-muted-foreground">Publish a public page where customers can browse and order.</p>
                    </div>
                    <Switch checked={!!storefront.enabled} onCheckedChange={(v) => updateStorefrontLocal("enabled", v)} aria-label="Enable storefront" />
                </div>
                <div className="space-y-1.5">
                    <Label>Store name</Label>
                    <Input
                        value={storefront.storeName ?? ""}
                        onChange={(e) => updateStorefrontLocal("storeName", e.target.value)}
                        placeholder={general.businessName || "Your store name"}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Store description</Label>
                    <Textarea
                        rows={2}
                        value={storefront.storeDescription ?? ""}
                        onChange={(e) => updateStorefrontLocal("storeDescription", e.target.value)}
                        placeholder="A short description shown on your storefront"
                    />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Allow ordering</p>
                        <p className="text-xs text-muted-foreground">Let customers add items to a cart and check out.</p>
                    </div>
                    <Switch checked={!!storefront.allowOrdering} onCheckedChange={(v) => updateStorefrontLocal("allowOrdering", v)} aria-label="Allow storefront ordering" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Show stock</p>
                        <p className="text-xs text-muted-foreground">Display available quantities and hide out-of-stock products.</p>
                    </div>
                    <Switch checked={!!storefront.showStock} onCheckedChange={(v) => updateStorefrontLocal("showStock", v)} aria-label="Show storefront stock" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                        <p className="text-sm font-medium">Show customer chat</p>
                        <p className="text-xs text-muted-foreground">Keep the chat and AI assistant available on the storefront.</p>
                    </div>
                    <Switch checked={!!storefront.showCustomerChat} onCheckedChange={(v) => updateStorefrontLocal("showCustomerChat", v)} aria-label="Show storefront customer chat" />
                </div>
                {publicStorefrontUrl && (
                    <div className="space-y-1.5">
                        <Label>Public storefront link</Label>
                        <div className="flex gap-2">
                            <Input value={publicStorefrontUrl} readOnly className="flex-1" />
                            <Button
                                type="button"
                                variant="outline"
                                className="gap-1.5"
                                onClick={async () => {
                                    try {
                                        await navigator.clipboard.writeText(publicStorefrontUrl);
                                        setStorefrontCopied(true);
                                        setTimeout(() => setStorefrontCopied(false), 1500);
                                    } catch {
                                        setStorefrontCopied(false);
                                    }
                                }}
                            >
                                {storefrontCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                {storefrontCopied ? "Copied" : "Copy"}
                            </Button>
                            <Button type="button" variant="outline" className="gap-1.5" onClick={() => window.open(publicStorefrontUrl, "_blank", "noopener,noreferrer")}>
                                <Globe className="h-4 w-4" />
                                Open
                            </Button>
                        </div>
                        {!storefront.enabled && (
                            <p className="text-xs text-muted-foreground">Enable the storefront and save to make this link live.</p>
                        )}
                    </div>
                )}
                <p className="text-xs text-muted-foreground">
                    Customers can browse and check out as guests, and the assistant collects phone numbers and email addresses when needed.
                </p>
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Bell className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Notifications</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                    In-app alerts are always on for new conversations, human handoffs, new orders and low stock. Email and browser push are not connected yet.
                </p>
            </Card>
        </div>
    );
}

/* =========================================================
 CHANNELS TAB
========================================================= */

function ChannelsTab({ channels, channelsLoading, channelSaving, channelError, updateChannel, turnOffChannel, connectWhatsApp, connectTelegram, connectInstagram, refreshChannels, profile }) {
    const [manageItem, setManageItem] = useState(null);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const tiktok = params.get("tiktok");
        if (!tiktok) return;
        if (tiktok === "connected") {
            toast.success("TikTok connected");
            refreshChannels?.();
        } else {
            toast.error(params.get("reason") || "TikTok connection failed");
        }
        params.delete("tiktok");
        params.delete("reason");
        const query = params.toString();
        window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
        // The OAuth result is a one-time URL hint, not component state.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // A platform-run channel reads as inherited until the seller takes it
    // over. No current channel uses this; email and SMS are seller-owned.
    const statusOf = (channel) => {
        if (channelSaving === channel) return "connecting";
        const metadata = channels[channel]?.metadata || {};
        const state = channels[channel];
        if (PLATFORM_PROVIDED.has(channel) && !metadata.owned && !metadata.optedOut) return "inherited";
        const connected = !!state?.enabled || !!state?.connected || String(state?.status || "").toLowerCase() === "connected";
        if (metadata.linkOnly && !connected) return "link-only";
        if (!connected) return "disconnected";
        return "connected";
    };

    const configuredKeys = (state) =>
        new Set([
            ...(state?.configuredCredentials || []),
            ...Object.entries(state?.credentials || {})
                .filter(([, v]) => String(v ?? "").trim() !== "")
                .map(([k]) => k),
        ]);

    return (
        <div className="space-y-6">
            {channelError && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/[0.04] px-4 py-2 text-xs font-medium text-destructive">
                    {channelError}
                </div>
            )}

            {channelsLoading ? (
                <div className="flex items-center justify-center py-16">
                    <Spinner size="lg" />
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {CHANNEL_CATALOG.map((item) => {
                        const state = channels[item.channel];
                        const status = statusOf(item.channel);
                        const available = item.available !== false;
                        const configured = configuredKeys(state);
                        const missing = item.requiredCredentials.filter((f) => f.required && !configured.has(f.key));
                        const needsSetup = status === "connected" && missing.length > 0;
                        return (
                            <Card key={item.channel} className="flex flex-col p-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted/40">
                                        <ChannelIcon channel={item.channel} className="h-5 w-5" />
                                    </div>
                                    {!available ? (
                                        <Badge variant="secondary">Not available yet</Badge>
                                    ) : status === "connecting" ? (
                                        <Badge variant="secondary" className="gap-1">
                                            <Spinner size="sm" /> Connectingâ€¦
                                        </Badge>
                                    ) : needsSetup ? (
                                        <Badge variant="warning" className="gap-1">
                                            <AlertTriangle className="h-3 w-3" /> Needs setup
                                        </Badge>
                                    ) : status === "link-only" ? (
                                        <Badge variant="secondary">Order link saved</Badge>
                                    ) : status === "connected" ? (
                                        <div className="flex flex-col items-end gap-1.5">
                                            <Badge variant="success" className="gap-1">
                                                <CheckCircle2 className="h-3 w-3" /> Connected
                                            </Badge>
                                            <AiPill />
                                        </div>
                                    ) : status === "inherited" ? (
                                        <div className="flex flex-col items-end gap-1.5">
                                            <Badge variant="secondary">Provided by AILegal AI</Badge>
                                            <AiPill />
                                        </div>
                                    ) : (
                                        <Badge variant="secondary">Disconnected</Badge>
                                    )}
                                </div>
                                <h2 className="mt-3 font-semibold">{item.displayName}</h2>
                                <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                                {item.channel === "whatsapp" &&
                                    (status === "connected" || status === "link-only") &&
                                    state?.metadata?.whatsappNumber && (
                                        <p className="mt-2 text-xs font-medium text-success">
                                            {status === "connected" ? "Receiving messages on " : "Order number saved: "}
                                            +{state.metadata.whatsappNumber}
                                        </p>
                                    )}
                                {needsSetup && (
                                    <p className="mt-2 text-xs font-medium text-warning">
                                        {`Add ${missing.map((f) => f.label.split(" (")[0]).join(", ")} to receive and send messages.`}
                                    </p>
                                )}
                                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                                    {available ? (
                                        <button
                                            type="button"
                                            onClick={() => setManageItem(item)}
                                            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                                        >
                                            Manage
                                        </button>
                                    ) : (
                                        <span className="text-xs font-medium text-muted-foreground">Credentials not accepted yet</span>
                                    )}
                                    {!available ? (
                                        <span className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground">
                                            Coming soon
                                        </span>
                                    ) : (
                                        <Button
                                            variant={status === "connected" || status === "inherited" ? "outline" : "default"}
                                            size="sm"
                                            className={cn("gap-1.5", (status === "connected" || status === "inherited") && "text-destructive")}
                                            disabled={status === "connecting"}
                                            onClick={() => {
                                                if (status === "connected") {
                                                    updateChannel(item.channel, false);
                                                } else if (status === "inherited") {
                                                    turnOffChannel(item.channel);
                                                } else if (item.channel === "tiktok" || item.requiredCredentials.length > 0) {
                                                    setManageItem(item);
                                                } else {
                                                    updateChannel(item.channel, true);
                                                }
                                            }}
                                        >
                                            {status === "connecting" ? <Spinner size="sm" /> : null}
                                            {status === "connected" ? "Disconnect" : status === "inherited" ? "Turn off" : "Connect"}
                                        </Button>
                                    )}
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            <ChannelManageDialog
                key={manageItem?.channel ?? "closed"}
                item={manageItem}
                state={manageItem ? channels[manageItem.channel] : null}
                onClose={() => setManageItem(null)}
                connectWhatsApp={connectWhatsApp}
                connectTelegram={connectTelegram}
                connectInstagram={connectInstagram}
                refreshChannels={refreshChannels}
                profile={profile}
            />
        </div>
    );
}

/* =========================================================
 CHANNEL MANAGE DIALOG
========================================================= */

/*
 * Facebook Page login. The manual Page-token fields below still work, but a
 * seller should not have to copy tokens by hand: this starts Meta's official
 * OAuth flow and stores the Page token on the server.
 */
function FacebookPageConnect({ refreshChannels }) {
    const [status, setStatus] = useState(null);
    const [busy, setBusy] = useState(null);
    const [testPsid, setTestPsid] = useState("");
    const [messageResult, setMessageResult] = useState(null);

    const load = async () => {
        try {
            setStatus(await api.social.facebook.status());
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not check the Facebook connection");
        }
    };

    useEffect(() => {
        let active = true;
        api.social.facebook
            .status()
            .then((next) => {
                if (active) setStatus(next);
            })
            .catch(() => {
                /* the panel simply stays on "checking" until the seller retries */
            });
        return () => {
            active = false;
        };
    }, []);

    const connect = async () => {
        setBusy("connect");
        try {
            const result = await api.social.facebook.connect();
            const target = result?.startUrl || result?.url;
            if (!target) throw new Error("Facebook login could not be started");
            window.location.href = target;
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Facebook login could not be started");
            setBusy(null);
        }
    };

    const verify = async () => {
        setBusy("verify");
        try {
            const next = await api.social.facebook.verify();
            setStatus(next);
            if (next.verified) toast.success("Facebook Page is connected and verified");
            else toast.error(next.reason || "Facebook rejected the saved token");
            refreshChannels?.();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not verify the Facebook Page");
        } finally {
            setBusy(null);
        }
    };

    const sendTest = async () => {
        const psid = testPsid.trim();
        if (!psid) {
            setMessageResult({ ok: false, message: "Enter the Facebook PSID of the person who messaged your Page." });
            return;
        }
        setBusy("test-message");
        setMessageResult(null);
        try {
            const result = await api.social.facebook.testMessage({
                psid,
                message: "Hello from AILegal AI. Your Facebook Page connection works.",
            });
            setMessageResult(result);
            if (result?.ok) toast.success(result.message || "Test message sent");
            else toast.error(result?.message || "Facebook rejected the test message");
        } catch (e) {
            const message = e instanceof Error ? e.message : "Could not send the test message";
            setMessageResult({ ok: false, message });
            toast.error(message);
        } finally {
            setBusy(null);
        }
    };

    const disconnect = async () => {
        setBusy("disconnect");
        try {
            await api.social.facebook.disconnect();
            toast.success("Facebook Page disconnected");
            await load();
            refreshChannels?.();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not disconnect the Facebook Page");
        } finally {
            setBusy(null);
        }
    };

    const connected = status?.connected;
    const badge = !status
        ? null
        : connected
            ? { label: status.verified ? "Connected and verified" : "Connected", variant: "success" }
            : { label: "Not connected", variant: "secondary" };

    return (
        <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2">
                <Label className="text-sm font-semibold">Facebook Page login</Label>
                {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
                Connect the Page AILegal AI should publish to. Facebook sends a Page token to the server; it is never shown here.
            </p>
            {status?.whatsappAdsEnabled && (
                <p className={`text-xs font-medium ${status.whatsappAdsReady ? "text-success" : "text-warning"}`}>
                    WhatsApp ads:{" "}
                    {status.whatsappAdsReady
                        ? "ready â€” paused Click-to-WhatsApp drafts can be prepared in Products."
                        : status.whatsappAdReason || "not ready yet."}
                </p>
            )}
            {!status ? (
                <Spinner size="sm" />
            ) : !status.appConfigured ? (
                <p className="text-xs font-medium text-warning">
                    Facebook login is not configured on this server yet. Set META_APP_ID and META_APP_SECRET on the backend.
                </p>
            ) : connected ? (
                <>
                    <p className="text-xs text-muted-foreground">
                        {status.pageName || "Your Page"}
                        {status.pageId ? ` (${status.pageId})` : ""}
                        {status.tokenExpiresAt
                            ? ` - token renews before ${new Date(status.tokenExpiresAt * 1000).toLocaleDateString()}`
                            : ""}
                    </p>
                    {status.reason && <p className="text-xs text-destructive">{status.reason}</p>}
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" loading={busy === "verify"} disabled={!!busy} onClick={verify}>
                            Verify now
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive" loading={busy === "disconnect"} disabled={!!busy} onClick={disconnect}>
                            Disconnect
                        </Button>
                    </div>
                    <div className="space-y-2 rounded-lg border border-border p-3">
                        <Label className="text-sm font-semibold">Send a test message</Label>
                        <p className="text-xs text-muted-foreground">
                            Message your Page from the Facebook account you want to test, then paste that
                            person&apos;s PSID here. Meta only allows replies within 24 hours of their last message.
                        </p>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                                value={testPsid}
                                onChange={(e) => setTestPsid(e.target.value)}
                                placeholder="Facebook PSID e.g. 1234567890"
                                inputMode="numeric"
                            />
                            <Button
                                size="sm"
                                className="shrink-0 whitespace-nowrap"
                                loading={busy === "test-message"}
                                disabled={!!busy}
                                onClick={sendTest}
                            >
                                <Send className="h-4 w-4" /> Send test
                            </Button>
                        </div>
                        {messageResult && (
                            <p className={`text-xs font-medium ${messageResult.ok ? "text-success" : "text-destructive"}`}>
                                {messageResult.message}
                            </p>
                        )}
                    </div>
                </>
            ) : (
                <>
                    {status.reason && <p className="text-xs text-destructive">{status.reason}</p>}
                    <Button size="sm" loading={busy === "connect"} disabled={!!busy} onClick={connect}>
                        Connect with Facebook
                    </Button>
                </>
            )}
        </div>
    );
}

function TikTokConnect({ refreshChannels }) {
    const [status, setStatus] = useState(null);
    const [busy, setBusy] = useState(null);

    const load = async () => {
        try {
            setStatus(await api.social.tiktok.status());
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not check the TikTok connection");
        }
    };

    useEffect(() => {
        let active = true;
        api.social.tiktok
            .status()
            .then((next) => {
                if (active) setStatus(next);
            })
            .catch(() => {
                /* leave the panel on "checking" until the seller retries */
            });
        return () => {
            active = false;
        };
    }, []);

    const connect = async () => {
        setBusy("connect");
        try {
            const result = await api.social.tiktok.connect();
            if (!result?.url) throw new Error("TikTok login could not be started");
            window.location.href = result.url;
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "TikTok login could not be started");
            setBusy(null);
        }
    };

    const disconnect = async () => {
        setBusy("disconnect");
        try {
            await api.social.tiktok.disconnect();
            toast.success("TikTok disconnected");
            await load();
            refreshChannels?.();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not disconnect TikTok");
        } finally {
            setBusy(null);
        }
    };

    const connected = status?.connected;
    const badge = !status
        ? null
        : connected
            ? { label: "Connected", variant: "success" }
            : status.configured
                ? { label: "Not connected", variant: "secondary" }
                : { label: "Server setup needed", variant: "warning" };

    return (
        <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2">
                <Label className="text-sm font-semibold">TikTok account login</Label>
                {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
                Connecting verifies your TikTok account and stores the tokens encrypted on the server.
            </p>
            {!status ? (
                <Spinner size="sm" />
            ) : !status.configured ? (
                <p className="text-xs font-medium text-warning">
                    TikTok login is not configured on this server yet. Set TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET on the backend.
                </p>
            ) : connected ? (
                <>
                    <p className="text-xs text-muted-foreground">
                        {status.displayName || "Your TikTok account"}
                        {status.openId ? ` (${status.openId})` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">{status.publishReason}</p>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={load} disabled={!!busy}>
                            Refresh
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive" loading={busy === "disconnect"} disabled={!!busy} onClick={disconnect}>
                            Disconnect
                        </Button>
                    </div>
                </>
            ) : (
                <>
                    {status.expired && (
                        <p className="text-xs text-destructive">The saved TikTok token expired. Connect again to restore access.</p>
                    )}
                    <Button size="sm" loading={busy === "connect"} disabled={!!busy} onClick={connect}>
                        Connect TikTok
                    </Button>
                    {status.redirectUri && (
                        <p className="break-all text-[11px] text-muted-foreground">
                            Callback URL for the TikTok app: <code className="font-mono">{status.redirectUri}</code>
                        </p>
                    )}
                </>
            )}
        </div>
    );
}

const WHATSAPP_EMBEDDED_SIGNUP_EVENT = "WA_EMBEDDED_SIGNUP";

function loadFacebookSdk(appId, version = "v21.0") {
    return new Promise((resolve, reject) => {
        const init = () => {
            if (!window.FB) return;
            window.FB.init({ appId, version, xfbml: false, cookie: false });
            resolve(window.FB);
        };
        if (window.FB) {
            init();
            return;
        }
        let settled = false;
        const finish = () => {
            if (settled) return;
            settled = true;
            init();
        };
        const fail = () => {
            if (settled) return;
            settled = true;
            reject(new Error("Facebook login could not load. Check your connection and try again."));
        };
        window.fbAsyncInit = finish;
        if (document.getElementById("facebook-jssdk")) {
            let tries = 0;
            const poll = () => {
                if (window.FB) {
                    finish();
                    return;
                }
                tries += 1;
                if (tries > 100) {
                    fail();
                    return;
                }
                setTimeout(poll, 50);
            };
            poll();
            return;
        }
        const script = document.createElement("script");
        script.id = "facebook-jssdk";
        script.src = "https://connect.facebook.net/en_US/sdk.js";
        script.async = true;
        script.defer = true;
        script.onload = finish;
        script.onerror = fail;
        document.body.appendChild(script);
    });
}

function WhatsAppConnect({ refreshChannels, onConnected, onConfigChange, connected = false, number = "" }) {
    const [config, setConfig] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [session, setSession] = useState(null);
    const [connectedNumber, setConnectedNumber] = useState(number || "");
    const [justConnected, setJustConnected] = useState(false);
    const [testPhone, setTestPhone] = useState("");
    const [testBusy, setTestBusy] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [testError, setTestError] = useState("");
    const [copied, setCopied] = useState(false);
    const sessionRef = useRef(null);
    const shownNumber = connectedNumber || number;
    const isConnected = connected || justConnected;

    useEffect(() => {
        let active = true;
        api.channels.whatsapp
            .embeddedSignupConfig()
            .then((next) => {
                if (!active) return;
                setConfig(next);
                onConfigChange?.(!!next?.configured);
                if (next?.configured) {
                    loadFacebookSdk(next.appId, next.graphVersion).catch(() => {
                        /* the button retries loading the SDK when clicked */
                    });
                }
            })
            .catch(() => {
                if (!active) return;
                setConfig({ configured: false });
                onConfigChange?.(false);
            });
        return () => {
            active = false;
        };
    }, [onConfigChange]);

    useEffect(() => {
        const onMessage = (event) => {
            let originHost;
            try {
                originHost = new URL(event.origin).hostname;
            } catch {
                return;
            }
            if (originHost !== "facebook.com" && !originHost.endsWith(".facebook.com")) return;
            let data = event.data;
            if (typeof data === "string") {
                try {
                    data = JSON.parse(data);
                } catch {
                    return;
                }
            }
            if (!data || data.type !== WHATSAPP_EMBEDDED_SIGNUP_EVENT) return;
            if (data.event === "FINISH") {
                const info = data.data || {};
                const next = {
                    wabaId: String(info.waba_id || info.wabaId || ""),
                    phoneNumberId: String(info.phone_number_id || info.phoneNumberId || ""),
                };
                if (next.wabaId && next.phoneNumberId) {
                    sessionRef.current = next;
                    setSession(next);
                    setError("");
                }
            } else if (data.event === "CANCEL") {
                setBusy(false);
            } else if (data.event === "ERROR") {
                setBusy(false);
                setError((data.data && (data.data.error_message || data.data.errorMessage)) || "Meta could not finish the WhatsApp connection.");
            }
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, []);

    const connect = async () => {
        if (!config?.configured) return;
        setBusy(true);
        setError("");
        sessionRef.current = null;
        setSession(null);
        try {
            const FB = await loadFacebookSdk(config.appId, config.graphVersion);
            const code = await new Promise((resolve, reject) => {
                FB.login(
                    (response) => {
                        const nextCode = response?.authResponse?.code;
                        if (nextCode) resolve(nextCode);
                        else reject(new Error("Meta login was cancelled or did not return a code."));
                    },
                    {
                        config_id: config.configId,
                        response_type: "code",
                        override_default_response_type: true,
                        extras: { setup: {} },
                    },
                );
            });

            let info = sessionRef.current;
            for (let i = 0; i < 40 && !info; i += 1) {
                await new Promise((resolve) => setTimeout(resolve, 100));
                info = sessionRef.current;
            }
            if (!info) {
                throw new Error("Meta did not return the WhatsApp account details. Close the popup and try again.");
            }

            const result = await api.channels.whatsapp.embeddedSignup({
                code,
                wabaId: info.wabaId,
                phoneNumberId: info.phoneNumberId,
            });
            const nextNumber =
                result?.channel?.metadata?.whatsappNumber ||
                result?.channel?.credentials?.whatsappNumber ||
                "";
            if (nextNumber) setConnectedNumber(nextNumber);
            setJustConnected(true);
            setTestResult(null);
            setTestError("");
            toast.success(result?.message || "WhatsApp Business connected");
            await refreshChannels?.();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Could not connect WhatsApp Business");
            await refreshChannels?.();
        } finally {
            setBusy(false);
        }
    };

    const copyNumber = async () => {
        if (!shownNumber) return;
        try {
            await navigator.clipboard.writeText(shownNumber);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error("Could not copy the number");
        }
    };

    const sendTest = async () => {
        const phone = testPhone.trim();
        if (!phone) {
            setTestError("Enter the WhatsApp number to send the test to.");
            return;
        }
        setTestBusy(true);
        setTestError("");
        setTestResult(null);
        try {
            const result = await api.channels.whatsapp.testSend({
                phone,
                message: "Hello from AILegal",
            });
            setTestResult(result);
            toast.success("Test message sent");
        } catch (e) {
            setTestError(e instanceof Error ? e.message : "Could not send the test message");
        } finally {
            setTestBusy(false);
        }
    };

    if (!config) {
        return (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                <Spinner size="sm" /> Checking one-click WhatsApp setupâ€¦
            </div>
        );
    }

    return (
        <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-3">
            {isConnected && shownNumber && (
                <div className="space-y-2 rounded-lg border border-success/40 bg-success/5 p-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-success">
                        <CheckCircle2 className="h-4 w-4" /> WhatsApp is connected
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <code className="font-mono text-sm">+{shownNumber}</code>
                        <Button size="sm" variant="outline" onClick={copyNumber}>
                            <Copy className="h-4 w-4" /> {copied ? "Copied" : "Copy number"}
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Customer DMs to this number reach the AI agent automatically.
                    </p>
                    <div className="flex justify-end">
                        <Button size="sm" variant="ghost" onClick={() => onConnected?.()}>
                            Done
                        </Button>
                    </div>
                </div>
            )}

            {isConnected && shownNumber && (
                <div className="space-y-2 rounded-lg border border-border p-3">
                    <Label className="text-sm font-semibold">Send a test message</Label>
                    <p className="text-xs text-muted-foreground">
                        Confirm the connection by sending yourself a message. Meta only allows free-form
                        messages within 24 hours of the customerâ€™s last message, so message this number
                        from your test phone first.
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                            value={testPhone}
                            onChange={(e) => setTestPhone(e.target.value)}
                            placeholder="e.g. 233241234567"
                            inputMode="tel"
                        />
                        <Button
                            size="sm"
                            className="shrink-0 whitespace-nowrap"
                            loading={testBusy}
                            disabled={testBusy}
                            onClick={sendTest}
                        >
                            <Send className="h-4 w-4" /> Send test
                        </Button>
                    </div>
                    {testError && <p className="text-xs font-medium text-destructive">{testError}</p>}
                    {testResult && (
                        <p className="text-xs font-medium text-success">
                            Sent to +{testResult.to || testPhone}. Check WhatsApp.
                        </p>
                    )}
                </div>
            )}

            {!config.configured ? (
                <div className="space-y-1.5 rounded-lg border border-border p-3">
                    <Label className="text-sm font-semibold">One-click WhatsApp Business login</Label>
                    <p className="text-xs font-medium text-warning">
                        Not enabled on this server yet. Set META_APP_ID, META_APP_SECRET and META_WHATSAPP_CONFIG_ID on the backend to turn it on.
                    </p>
                    <p className="text-xs text-muted-foreground">
                        You can still connect manually with the credentials below.
                    </p>
                </div>
            ) : (
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <Label className="text-sm font-semibold">
                            {isConnected && shownNumber
                                ? "Reconnect WhatsApp Business"
                                : "One-click WhatsApp Business login"}
                        </Label>
                        {!(isConnected && shownNumber) && <Badge variant="secondary">Recommended</Badge>}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Log in with Meta, pick your WhatsApp Business account and phone number, and we register the number,
                        subscribe the webhook and start answering customer messages. The token stays on the server.
                    </p>
                    {session?.phoneNumberId && (
                        <p className="text-xs text-muted-foreground">
                            Selected phone number ID: <code className="font-mono">{session.phoneNumberId}</code>
                        </p>
                    )}
                    {error && <p className="text-xs font-medium text-destructive">{error}</p>}
                    <Button size="sm" loading={busy} disabled={busy} onClick={connect}>
                        {busy
                            ? "Connectingâ€¦"
                            : isConnected && shownNumber
                                ? "Reconnect with WhatsApp Business"
                                : "Connect with WhatsApp Business"}
                    </Button>
                </div>
            )}
        </div>
    );
}

function ChannelManageDialog({ item, state, onClose, connectWhatsApp, connectTelegram, connectInstagram, refreshChannels, profile }) {
    const channel = item?.channel;
    const available = item?.available !== false;
    const connected = !!state?.enabled || !!state?.connected || String(state?.status || "").toLowerCase() === "connected";
    const isWhatsApp = channel === "whatsapp";
    const isTelegram = channel === "telegram";
    const isInstagram = channel === "instagram";
    const isFacebook = channel === "facebook";
    const isTikTok = channel === "tiktok";
    const isEmail = channel === "email";
    const isSms = channel === "sms";
    const fields = item?.requiredCredentials ?? [];
    const advancedLabel = isFacebook
        ? "Connect with a Page token instead"
        : isWhatsApp
            ? "Advanced: publishing and WhatsApp Status"
            : isTelegram
                ? "Advanced: publishing and Telegram Stories"
                : "Advanced and optional settings";
    const primaryFields = fields.filter((f) => !f.advanced);
    const advancedFields = fields.filter((f) => f.advanced);
    // A saved secret is never sent back to the browser. Show a masked marker
    // instead of an empty box so a refresh does not look like the token was
    // lost, and keep the marker out of the save payload.
    const SAVED_SECRET = "********";

    const [displayName, setDisplayName] = useState(item?.displayName ?? "");
    const [displayNameDirty, setDisplayNameDirty] = useState(false);
    const [values, setValues] = useState({});
    const [cleared, setCleared] = useState({});
    const [advancedOpen, setAdvancedOpen] = useState(false);
    const [emailPreset, setEmailPreset] = useState(() => {
        const host = String(state?.credentials?.smtp_host || "").trim().toLowerCase();
        return EMAIL_PRESETS.find((preset) => preset.host && preset.host === host)?.value || "";
    });
    const [instagramAccounts, setInstagramAccounts] = useState([]);
    const [discoveringInstagram, setDiscoveringInstagram] = useState(false);
    const [whatsappOneClick, setWhatsappOneClick] = useState(null);
    const [saving, setSaving] = useState(false);
    const [testingEmail, setTestingEmail] = useState(false);
    const [testingSms, setTestingSms] = useState(false);
    const [testPhone, setTestPhone] = useState("");
    const [testingTelegram, setTestingTelegram] = useState(false);
    const [telegramCheck, setTelegramCheck] = useState(null);
    const [whatsappWebhook, setWhatsappWebhook] = useState(null);
    const [manualWhatsAppOpen, setManualWhatsAppOpen] = useState(false);
    const [registering, setRegistering] = useState(false);
    const [rotatingSecret, setRotatingSecret] = useState(false);
    const [copied, setCopied] = useState(null);

    const credentials = state?.credentials || {};
    const configured = new Set([
        ...(state?.configuredCredentials || []),
        ...Object.entries(credentials)
            .filter(([, v]) => String(v ?? "").trim() !== "")
            .map(([k]) => k),
    ]);
    const webhookInfo = state?.metadata?.webhookInfo || null;
    const savedTelegramCheck = state?.metadata?.channelCheck || null;
    const shownTelegramCheck = telegramCheck || savedTelegramCheck;
    const hasWebhookSecret = configured.has("webhook_secret");
    const instagramTokenAvailable =
        (configured.has("accessToken") && !cleared.accessToken)
        || !!String(values.accessToken || "").trim();
    const publishable = fields.some((f) => ["channelUsername", "channelId", "pageId", "pageAccessToken"].includes(f.key));
    // Meta signs the raw body rather than echoing a secret, so the callback URL
    // carries `?secret=` to identify the workspace - the exact URL the seller
    // pastes into their Meta app, as in fullapp.
    const inboundUrl = isWhatsApp
        ? `${API_BASE}/webhook/whatsapp/${profile?.uid || ""}?secret=${profile?.uid || ""}`
        : isTelegram
            ? `${API_BASE}/webhook/telegram/${profile?.uid || ""}`
            : null;

    const copy = async (key, text) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(key);
            setTimeout(() => setCopied(null), 1500);
        } catch {
            toast.error("Could not copy to clipboard");
        }
    };

    useEffect(() => {
        if (!isWhatsApp || !connected) return undefined;
        let active = true;
        api.channels.whatsapp.webhookConfig()
            .then((result) => {
                if (active) setWhatsappWebhook(result);
            })
            .catch(() => {
                if (active) setWhatsappWebhook(null);
            });
        return () => {
            active = false;
        };
    }, [isWhatsApp, connected]);

    // The API returns only non-secret credential values. Send only fields the
    // seller touched; the backend keeps stored secrets when they are omitted.
    const buildCredentials = () => {
        const merged = {};
        for (const f of fields) {
            if (f.type === "checkbox") {
                const stored = String(credentials[f.key] ?? "") === "true";
                const checked = values[f.key] === undefined ? stored : values[f.key] === "true";
                merged[f.key] = checked ? "true" : "false";
            } else if (values[f.key]?.trim() && values[f.key] !== SAVED_SECRET) {
                merged[f.key] = values[f.key].trim();
            } else if (cleared[f.key]) {
                merged[f.key] = null;
            }
        }
        return merged;
    };

    const applyEmailPreset = (presetValue) => {
        setEmailPreset(presetValue);
        const preset = EMAIL_PRESETS.find((p) => p.value === presetValue);
        if (!preset) return;
        setValues((prev) => ({
            ...prev,
            ...(preset.host ? { smtp_host: preset.host } : {}),
            smtp_port: preset.port,
            smtp_security: preset.security,
        }));
        setCleared((prev) => ({
            ...prev,
            ...(preset.host ? { smtp_host: false } : {}),
            smtp_port: false,
            smtp_security: false,
        }));
    };

    const applyInstagramAccount = (account) => {
        if (!account?.userId) return;
        setValues((prev) => ({ ...prev, pageId: account.userId }));
        setCleared((prev) => ({ ...prev, pageId: false }));
        if (!displayNameDirty && account.username) {
            setDisplayName(`@${account.username}`);
            setDisplayNameDirty(true);
        }
    };

    const discoverInstagram = async () => {
        setDiscoveringInstagram(true);
        setInstagramAccounts([]);
        try {
            const result = await api.channels.instagram.discover(buildCredentials());
            const accounts = Array.isArray(result?.accounts) ? result.accounts : [];
            setInstagramAccounts(accounts);
            if (accounts.length === 1) {
                applyInstagramAccount(accounts[0]);
                toast.success(`Found @${accounts[0].username || "your Instagram account"}`);
            } else if (accounts.length > 1) {
                toast.success(`Found ${accounts.length} Instagram accounts. Choose one below.`);
            } else {
                toast.error("No Instagram account was found for that token.");
            }
        } catch (err) {
            toast.error(err.message || "Could not find the Instagram account");
        } finally {
            setDiscoveringInstagram(false);
        }
    };

    const submit = async () => {
        if (isWhatsApp && !connected && whatsappOneClick && Object.keys(values).length === 0 && configured.size === 0) {
            toast.error("Use the one-click WhatsApp Business login above, or fill the manual fields to connect.");
            return;
        }
        setSaving(true);
        try {
            const merged = buildCredentials();
            let result = null;
            let telegramCheckResult = null;
            if (isWhatsApp) {
                result = await connectWhatsApp(merged);
            } else if (isTelegram) {
                result = await connectTelegram(merged);
                telegramCheckResult = result?.channelCheck || result?.channel?.metadata?.channelCheck || null;
                if (telegramCheckResult) setTelegramCheck(telegramCheckResult);
            } else if (isInstagram) {
                result = await connectInstagram(merged);
            } else {
                if (isEmail) {
                    // Do not show Email as connected unless the mailbox really
                    // accepts the host, port, security and login.
                    await api.channels.email.verify(merged);
                }
                await api.channels.create({
                    type: channel,
                    enabled: true,
                    displayName: displayName.trim() || undefined,
                    credentials: Object.keys(merged).length ? merged : null,
                    metadata: { ...(state?.metadata || {}), owned: true, optedOut: false },
                });
            }
            const name = displayName.trim();
            if ((isWhatsApp || isTelegram || isInstagram) && displayNameDirty && name) {
                await api.channels.update(channel, { displayName: name });
            }
            const linkOnlySaved = isWhatsApp && result?.channel?.metadata?.linkOnly;
            const webhookRegistered = isWhatsApp && !!result?.webhookSubscribed;
            const firstWhatsAppConnection = isWhatsApp && !connected && !!result?.verify_token;
            if (firstWhatsAppConnection && !webhookRegistered) {
                setWhatsappWebhook({
                    connected: true,
                    webhook_url: result.webhook_url || inboundUrl,
                    verify_token: result.verify_token,
                });
            }
            if (isTelegram && telegramCheckResult && !telegramCheckResult.ok) {
                toast.error(telegramCheckResult.error || "Telegram saved, but the channel check failed");
            } else {
                toast.success(
                    linkOnlySaved
                        ? "WhatsApp order number saved"
                        : webhookRegistered
                            ? "WhatsApp connected and the webhook is registered."
                            : firstWhatsAppConnection
                                ? "WhatsApp connected. Copy the webhook URL and verify token below into Meta."
                                : connected
                                    ? "Channel updated"
                                    : "Channel connected"
                );
            }
            await refreshChannels();
            if (!firstWhatsAppConnection || webhookRegistered) onClose();
        } catch (err) {
            toast.error(err.message || "Save failed");
        } finally {
            setSaving(false);
        }
    };

    const testEmailConnection = async () => {
        setTestingEmail(true);
        try {
            const result = await api.channels.email.verify(buildCredentials());
            toast.success(result.message || "SMTP connection works");
        } catch (err) {
            toast.error(err.message || "SMTP check failed");
        } finally {
            setTestingEmail(false);
        }
    };

    const testSmsConnection = async () => {
        if (!testPhone.trim()) {
            toast.error("Enter a phone number for the test SMS");
            return;
        }
        setTestingSms(true);
        try {
            const result = await api.channels.sms.test({
                to: testPhone.trim(),
                credentials: buildCredentials(),
            });
            toast.success(result.message || "Test SMS sent");
        } catch (err) {
            toast.error(err.message || "Test SMS failed");
        } finally {
            setTestingSms(false);
        }
    };

    const registerWebhook = async () => {
        setRegistering(true);
        try {
            await api.channels.telegram.webhook();
            toast.success("Webhook registered with Telegram");
        } catch (err) {
            toast.error(err.message || "Webhook registration failed");
        } finally {
            // Refresh on failure too: the backend records {ok:false, error}
            // into metadata.webhookInfo and the status block must show it.
            await refreshChannels();
            setRegistering(false);
        }
    };

    const testTelegramConnection = async () => {
        setTestingTelegram(true);
        try {
            const result = await api.channels.telegram.verify();
            setTelegramCheck(result);
            if (result?.ok) {
                toast.success(`@${result.botUsername} can post to ${result.channelTitle || result.channel}`);
            } else {
                toast.error(result?.error || "Telegram check failed");
            }
            await refreshChannels();
        } catch (err) {
            toast.error(err.message || "Telegram check failed");
        } finally {
            setTestingTelegram(false);
        }
    };

    const rotateSecret = async () => {
        setRotatingSecret(true);
        try {
            await api.channels.telegram.rotateWebhookSecret();
            toast.success("Webhook secret rotated");
            await refreshChannels();
        } catch (err) {
            toast.error(err.message || "Rotate failed");
        } finally {
            setRotatingSecret(false);
        }
    };

    const renderField = (f) => {
        const isConfigured = configured.has(f.key);
        if (f.type === "checkbox") {
            const stored = String(credentials[f.key] ?? "") === "true";
            const checked = values[f.key] === undefined ? stored : values[f.key] === "true";
            return (
                <div key={f.key} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                    <div className="space-y-0.5">
                        <Label>{f.label}</Label>
                        {f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
                    </div>
                    <Switch
                        checked={checked}
                        onChange={(v) => setValues((s) => ({ ...s, [f.key]: String(v) }))}
                    />
                </div>
            );
        }

        if (f.type === "select") {
            const storedValue = String(credentials[f.key] ?? "");
            const selected = values[f.key] !== undefined
                ? values[f.key]
                : storedValue || f.options?.[0]?.value || "";
            return (
                <div key={f.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`ch-${channel}-${f.key}`}>
                            {f.label}
                            {f.required && !isConfigured && <span className="text-destructive"> *</span>}
                        </Label>
                        {isConfigured && (
                            <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                                Saved
                            </span>
                        )}
                    </div>
                    <Select
                        id={`ch-${channel}-${f.key}`}
                        value={selected}
                        onChange={(e) => setValues((s) => ({ ...s, [f.key]: e.target.value }))}
                        options={f.options || []}
                        aria-label={f.label}
                    />
                    {f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
                </div>
            );
        }

        const storedValue = String(credentials[f.key] ?? "");
        const secretSaved = f.type === "password" && isConfigured && !cleared[f.key];
        const displayValue = cleared[f.key]
            ? ""
            : values[f.key] !== undefined
                ? values[f.key]
                : secretSaved
                    ? SAVED_SECRET
                    : storedValue;
        return (
            <div key={f.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`ch-${channel}-${f.key}`}>
                        {f.label}
                        {f.required && !isConfigured && <span className="text-destructive"> *</span>}
                    </Label>
                    {isConfigured && !cleared[f.key] && (
                        <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
                            Saved
                        </span>
                    )}
                </div>
                <div className="relative">
                    <Input
                        id={`ch-${channel}-${f.key}`}
                        type={f.type === "password" ? "password" : "text"}
                        value={displayValue}
                        onFocus={(e) => {
                            if (secretSaved && values[f.key] === undefined) e.target.select();
                        }}
                        onChange={(e) => {
                            let next = e.target.value;
                            if (secretSaved && next !== SAVED_SECRET) {
                                next = next.replace(SAVED_SECRET, "");
                            }
                            setValues((v) => ({ ...v, [f.key]: next }));
                            if (cleared[f.key]) setCleared((s) => ({ ...s, [f.key]: false }));
                        }}
                        placeholder={
                            cleared[f.key]
                                ? "Will be removed when you save"
                                : isConfigured
                                    ? "Saved - leave blank to keep"
                                    : f.placeholder
                        }
                        autoComplete="off"
                        aria-label={f.label}
                    />
                    {isConfigured && !cleared[f.key] && (
                        <button
                            type="button"
                            onClick={() => setCleared((s) => ({ ...s, [f.key]: true }))}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-destructive"
                            aria-label={`Clear ${f.label}`}
                            title="Remove this saved value"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
                {f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
                {cleared[f.key] && (
                    <p className="text-[11px] text-muted-foreground">
                        This will be removed when you save. Type a new value to replace it instead.
                    </p>
                )}
            </div>
        );
    };

    return (
        <Dialog
            open={!!item}
            onClose={onClose}
            title={item ? `Manage ${item.displayName}` : "Manage channel"}
            description={item ? `Configure ${item.displayName}.` : undefined}
        >
            {item && (
                <div className="space-y-5">
                    {!available ? (
                        <span className="block rounded-lg border border-border px-3 py-2 text-center text-xs font-medium text-muted-foreground">
                            Coming soon
                        </span>
                    ) : (
                        <>
                            {!isTikTok && (
                                <div className="space-y-1.5">
                                    <Label>Display name</Label>
                                    <Input
                                        value={displayName}
                                        onChange={(e) => {
                                            setDisplayName(e.target.value);
                                            setDisplayNameDirty(true);
                                        }}
                                        placeholder="Channel name"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Optional. We use the name from the provider when this is blank.
                                    </p>
                                </div>
                            )}

                            {channel === "facebook" && (
                                <FacebookPageConnect refreshChannels={refreshChannels} />
                            )}

                            {isTikTok && (
                                <TikTokConnect refreshChannels={refreshChannels} />
                            )}

                            {isWhatsApp && (
                                <WhatsAppConnect
                                    refreshChannels={refreshChannels}
                                    onConnected={onClose}
                                    onConfigChange={setWhatsappOneClick}
                                    connected={connected}
                                    number={state?.metadata?.whatsappNumber || state?.credentials?.whatsappNumber || ""}
                                />
                            )}

                            {isWhatsApp && whatsappOneClick && (
                                <div className="flex justify-end">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 text-xs text-muted-foreground"
                                        onClick={() => setManualWhatsAppOpen((open) => !open)}
                                    >
                                        {manualWhatsAppOpen ? "Hide manual setup" : "Advanced: use manual Meta credentials"}
                                    </Button>
                                </div>
                            )}

                            {/*
                              Which WhatsApp transport to pick is the one thing a seller cannot
                              guess, and getting it wrong puts their shop number at risk: Meta is
                              the official, ban-safe path while Whapi drives an unofficial session
                              that WhatsApp can restrict.
                            */}
                            {isWhatsApp && (
                                <div className="space-y-1.5 rounded-xl border border-border bg-muted/30 p-3">
                                    <Label className="text-sm font-semibold">Which WhatsApp connection should I use?</Label>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        <span className="font-medium text-foreground">Customer DMs â€” use Meta.</span>{" "}
                                        The one-click login above is the official, ban-safe path for automated replies. If one-click is
                                        not enabled on this server, fill the Meta access token, phone number ID and app secret below
                                        instead. The app secret is what lets us verify incoming messages really came from Meta.
                                    </p>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        <span className="font-medium text-foreground">Status posts â€” advanced, optional.</span>{" "}
                                        Posting to your WhatsApp Status needs the Whapi.Cloud token. Whapi drives an unofficial session
                                        on the number you connect, which WhatsApp can restrict, so run it on a second number â€” not your
                                        main shop line. Each Status post is a draft you approve before it goes out.
                                    </p>
                                </div>
                            )}

                            {fields.length > 0 && (!isWhatsApp || !whatsappOneClick || manualWhatsAppOpen) && (
                                <div className="space-y-3">
                                    <div>
                                        <Label className="text-sm font-semibold">Connection credentials</Label>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {isWhatsApp
                                                ? "For customer DMs, add the Meta access token, phone number ID and app secret. For an order link only, add just your WhatsApp order number."
                                                : connected
                                                    ? "Leave a field blank to keep the saved value."
                                                    : "Only the fields marked * are needed to connect."}
                                        </p>
                                    </div>

                                    {isEmail && (
                                        <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3">
                                            <Label htmlFor="email-provider-preset">Mail provider</Label>
                                            <Select
                                                id="email-provider-preset"
                                                value={emailPreset}
                                                onChange={(e) => applyEmailPreset(e.target.value)}
                                                placeholder="Choose a provider to fill the SMTP details"
                                                options={EMAIL_PRESETS.map((preset) => ({ value: preset.value, label: preset.label }))}
                                            />
                                            <p className="text-[11px] text-muted-foreground">
                                                {EMAIL_PRESETS.find((preset) => preset.value === emailPreset)?.hint
                                                    || "Pick your provider and we fill the host, port and security for you."}
                                            </p>
                                        </div>
                                    )}

                                    {primaryFields.map(renderField)}

                                    {isInstagram && (
                                        <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <Label className="text-sm font-semibold">Instagram account</Label>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="shrink-0 gap-1.5"
                                                    onClick={discoverInstagram}
                                                    disabled={discoveringInstagram || !instagramTokenAvailable}
                                                >
                                                    {discoveringInstagram ? <Spinner size="sm" /> : <RefreshCw className="h-3.5 w-3.5" />}
                                                    Find my account
                                                </Button>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Paste your access token above, then let us find the Instagram user ID for you.
                                            </p>
                                            {!instagramTokenAvailable && (
                                                <p className="text-[11px] font-medium text-warning">
                                                    Add the access token above to enable account lookup.
                                                </p>
                                            )}
                                            {instagramAccounts.length > 1 && (
                                                <Select
                                                    value={values.pageId ?? ""}
                                                    onChange={(e) => {
                                                        const account = instagramAccounts.find((a) => a.userId === e.target.value);
                                                        if (account) applyInstagramAccount(account);
                                                    }}
                                                    placeholder="Choose the Instagram account"
                                                    options={instagramAccounts.map((account) => ({
                                                        value: account.userId,
                                                        label: account.username ? `@${account.username}` : account.userId,
                                                    }))}
                                                    aria-label="Choose Instagram account"
                                                />
                                            )}
                                            {instagramAccounts.length === 1 && (
                                                <p className="text-xs font-medium text-success">
                                                    Found {instagramAccounts[0].username ? `@${instagramAccounts[0].username}` : "your account"}; the ID is filled in below.
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    {advancedFields.length > 0 && (
                                        <details
                                            className="rounded-lg border border-border bg-muted/20 p-3"
                                            onToggle={(e) => setAdvancedOpen(e.currentTarget.open)}
                                        >
                                            <summary className="cursor-pointer text-sm font-semibold">
                                                {advancedLabel}
                                            </summary>
                                            <p className="mt-1 text-[11px] text-muted-foreground">
                                                {isFacebook
                                                    ? "Use this only when Facebook login is unavailable. Paste a Page token and Page ID, then connect."
                                                    : "Not needed to receive messages. Open this only for publishing, Stories or a custom gateway."}
                                            </p>
                                            <div className="mt-3 space-y-3">
                                                {advancedFields.map(renderField)}
                                            </div>
                                        </details>
                                    )}
                                </div>
                            )}

                            {isTelegram && connected && (
                                <div className="space-y-2 rounded-xl border border-border p-3">
                                    <div className="flex items-center gap-2">
                                        <Link2 className="h-4 w-4 text-muted-foreground" />
                                        <Label className="text-sm font-semibold">Inbound webhook â€” auto-registered for you</Label>
                                    </div>
                                    {webhookInfo?.publicUrlReachable === false ? (
                                        <div className="space-y-1">
                                            <p className="text-xs font-medium text-destructive">
                                                Your public tunnel is not reachable, so Telegram cannot deliver any messages to your inbox.
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                The webhook is registered, but nothing is serving{" "}
                                                <code className="font-mono">{webhookInfo.publicUrlError || "the public URL"}</code>. Restart your tunnel
                                                (for example <code className="font-mono">ngrok http 8000</code>), then re-register the webhook.
                                            </p>
                                        </div>
                                    ) : webhookInfo?.ok ? (
                                        <div className="flex items-center gap-1.5 text-xs font-medium text-success">
                                            <CheckCircle2 className="h-3.5 w-3.5" /> Registered
                                            {webhookInfo.registeredAt ? ` Â· ${new Date(webhookInfo.registeredAt * 1000).toLocaleString()}` : ""}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            {webhookInfo?.error ??
                                                "Register your bot webhook so Telegram starts delivering messages to your inbox."}
                                        </p>
                                    )}
                                    <Button variant="outline" size="sm" className="gap-1.5" onClick={registerWebhook} disabled={registering}>
                                        {registering ? <Spinner size="sm" /> : <RefreshCw className="h-3.5 w-3.5" />}
                                        {webhookInfo?.ok ? "Re-register webhook" : "Register webhook"}
                                    </Button>
                                </div>
                            )}

                            {publishable && (
                                <div className="space-y-2 rounded-xl border border-border p-3">
                                    <div className="flex items-center gap-2">
                                        <Megaphone className="h-4 w-4 text-muted-foreground" />
                                        <Label className="text-sm font-semibold">Product publishing</Label>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {channel === "telegram"
                                            ? "When you add a product, we prepare a preview you can approve before it is posted to your Telegram channel. The bot must be an admin of the channel."
                                            : channel === "whatsapp"
                                                ? "Optional. When you add a product, we prepare a preview you approve before it is posted to your WhatsApp Channel. Add your Channel ID (120363...@newsletter) and a publishing token (from Whapi.Cloud) above. Toggle \"Also post to my WhatsApp Status\" to mirror each post as a 24-hour story. Posting to Status or a Channel is advanced and needs the Whapi.Cloud token."
                                                : channel === "instagram"
                                                    ? "When you add a product, we prepare a preview you can approve before it is posted to your Instagram feed. Instagram requires an image and an account with content publishing access."
                                                    : "When you add a product, we prepare a preview you can approve before it is posted to your Facebook page. Use a long-lived Page token with pages_manage_posts."}
                                    </p>
                                </div>
                            )}

                            {isTelegram && (
                                <div className="space-y-2 rounded-xl border border-border p-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="space-y-0.5">
                                            <Label className="text-sm font-semibold">Channel check</Label>
                                            <p className="text-[11px] text-muted-foreground">
                                                Verify the saved bot can post to the saved channel.
                                            </p>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="shrink-0 gap-1.5"
                                            onClick={testTelegramConnection}
                                            disabled={testingTelegram}
                                        >
                                            {testingTelegram ? <Spinner size="sm" /> : <RefreshCw className="h-3.5 w-3.5" />}
                                            Test connection
                                        </Button>
                                    </div>
                                    {shownTelegramCheck && (
                                        <div
                                            className={cn(
                                                "flex items-start gap-1.5 rounded-lg border px-3 py-2 text-xs",
                                                shownTelegramCheck.ok
                                                    ? "border-success/30 bg-success/10 text-success"
                                                    : "border-destructive/30 bg-destructive/10 text-destructive",
                                            )}
                                        >
                                            {shownTelegramCheck.ok ? (
                                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                            ) : (
                                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                            )}
                                            <span>
                                                {shownTelegramCheck.ok
                                                    ? `@${shownTelegramCheck.botUsername} can post to ${shownTelegramCheck.channelTitle || shownTelegramCheck.channel}.`
                                                    : shownTelegramCheck.error || "Telegram check failed."}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {inboundUrl && (
                                <div className="space-y-3">
                                    <div>
                                        <Label className="text-sm font-semibold">Inbound webhook</Label>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {isWhatsApp
                                                ? "Point Meta (WhatsApp Business Platform) at this URL to receive messages."
                                                : "Point your provider at this URL to receive messages."}
                                        </p>
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label>Webhook URL</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                readOnly
                                                value={inboundUrl}
                                                className="flex-1 font-mono text-xs"
                                                aria-label="Webhook URL"
                                                onFocus={(e) => e.target.select()}
                                            />
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="shrink-0 gap-1.5"
                                                onClick={() => copy("url", inboundUrl)}
                                                aria-label="Copy webhook URL"
                                            >
                                                {copied === "url" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                                {copied === "url" ? "Copied" : "Copy"}
                                            </Button>
                                        </div>
                                    </div>
                                    {isWhatsApp && connected && (
                                        <div className="space-y-1.5">
                                            <Label>Webhook verify token</Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    readOnly
                                                    value={whatsappWebhook?.verify_token || ""}
                                                    placeholder={whatsappWebhook ? "" : "Loading..."}
                                                    className="flex-1 font-mono text-xs"
                                                    aria-label="Webhook verify token"
                                                    onFocus={(e) => e.target.select()}
                                                />
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="shrink-0 gap-1.5"
                                                    disabled={!whatsappWebhook?.verify_token}
                                                    onClick={() => copy("verify-token", whatsappWebhook.verify_token)}
                                                    aria-label="Copy webhook verify token"
                                                >
                                                    {copied === "verify-token" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                                    {copied === "verify-token" ? "Copied" : "Copy"}
                                                </Button>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">
                                                Paste this exact value into Meta &rarr; WhatsApp &rarr; Configuration &rarr; Verify token.
                                                If Meta cannot verify the callback, inbound messages never reach the AI agent.
                                            </p>
                                        </div>
                                    )}
                                    {hasWebhookSecret && (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <Label>Webhook secret</Label>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 gap-1 text-xs text-muted-foreground"
                                                    onClick={rotateSecret}
                                                    disabled={rotatingSecret}
                                                    aria-label="Rotate webhook secret"
                                                >
                                                    <RefreshCw className={rotatingSecret ? "h-3 w-3 animate-spin" : "h-3 w-3"} /> Rotate
                                                </Button>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                Stored securely on the server. Rotate it to issue a new secret and re-register the webhook.
                                            </p>
                                        </div>
                                    )}
                                    {isWhatsApp && (
                                        <p className="text-[11px] text-muted-foreground">
                                            Paste the callback URL above and your verify token into the Meta app. The{" "}
                                            <code className="font-mono">?secret=</code> in the URL identifies your workspace (Meta signs the
                                            body instead of echoing a secret), and each message is then verified with the Meta app secret
                                            you saved.
                                        </p>
                                    )}
                                    {channel === "telegram" && (
                                        <p className="text-[11px] text-muted-foreground">
                                            Register this URL as your bot&apos;s webhook: replace TOKEN and SECRET in{" "}
                                            <code className="font-mono">setWebhook?url={inboundUrl}&amp;secret_token=SECRET</code>. Your bot
                                            token (credentials) identifies the tenant.
                                        </p>
                                    )}
                                </div>
                            )}

                            {isEmail && (
                                <div className="space-y-2 rounded-xl border border-border p-3">
                                    <div className="flex items-center gap-2">
                                        <Send className="h-4 w-4 text-muted-foreground" />
                                        <Label className="text-sm font-semibold">Test the mailbox</Label>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Checks the SMTP host, port, security and login without sending any email. Unsaved fields above are tested too.
                                    </p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="gap-1.5"
                                        onClick={testEmailConnection}
                                        disabled={testingEmail || saving}
                                    >
                                        {testingEmail ? <Spinner size="sm" /> : <Send className="h-3.5 w-3.5" />}
                                        {testingEmail ? "Testing..." : "Test SMTP connection"}
                                    </Button>
                                </div>
                            )}

                            {isSms && (
                                <div className="space-y-2 rounded-xl border border-border p-3">
                                    <div className="flex items-center gap-2">
                                        <Smartphone className="h-4 w-4 text-muted-foreground" />
                                        <Label className="text-sm font-semibold">Send a test SMS</Label>
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Sends one message through your provider so you can confirm the API key and sender ID. Standard rates apply.
                                    </p>
                                    <div className="flex gap-2">
                                        <Input
                                            value={testPhone}
                                            onChange={(e) => setTestPhone(e.target.value)}
                                            placeholder="e.g. 0241234567"
                                            aria-label="Test SMS phone number"
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="shrink-0 gap-1.5 whitespace-nowrap"
                                            onClick={testSmsConnection}
                                            disabled={testingSms || saving}
                                        >
                                            {testingSms ? <Spinner size="sm" /> : <Send className="h-3.5 w-3.5" />}
                                            {testingSms ? "Sending..." : "Send test"}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {!isTikTok
                                && (!isFacebook || connected || advancedOpen || displayNameDirty)
                                && (!isWhatsApp || !whatsappOneClick || manualWhatsAppOpen || displayNameDirty) && (
                                <Button className="w-full" disabled={saving} onClick={submit}>
                                    {saving ? <Spinner size="sm" /> : null}
                                    {connected ? "Save changes" : isFacebook ? "Connect with Page token" : "Connect channel"}
                                </Button>
                            )}
                        </>
                    )}
                </div>
            )}
        </Dialog>
    );
}

/* =========================================================
 AI TAB
======================================================== */

const KNOWLEDGE_SOURCES = [
    { key: "productInformation", label: "Product information", hint: "Descriptions, materials, sizes and stock for every product." },
    { key: "faq", contentKey: "faqContent", label: "FAQ", hint: "Answers to the questions customers ask most." },
    { key: "deliveryPolicy", contentKey: "deliveryPolicyContent", label: "Delivery policy", hint: "How long delivery takes and what it costs." },
    { key: "returnPolicy", contentKey: "returnPolicyContent", label: "Return policy", hint: "When and how customers can return an item." },
    { key: "paymentPolicy", contentKey: "paymentPolicyContent", label: "Payment policy", hint: "How customers can pay." },
    { key: "businessInformation", contentKey: "businessInformationContent", label: "Business information", hint: "Opening hours, location and contact details." },
    { key: "orderInformation", contentKey: "orderInformationContent", label: "Order information", hint: "How to track an order and what each status means." },
];

function AiTab({ aiSettings, updateAI, aiSaving, aiError, knowledge, updateKnowledge, onSave }) {
    return (
        <div className="max-w-2xl space-y-6">
            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Assistant behaviour</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label>Response style</Label>
                        <Select
                            value={aiSettings.responseStyle ?? "Professional"}
                            onChange={(e) => updateAI("responseStyle", e.target.value)}
                            options={["Professional", "Friendly", "Casual", "Concise"].map((s) => ({ value: s, label: s }))}
                            aria-label="Response style"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Confidence threshold</Label>
                        <Select
                            value={aiSettings.confidenceThreshold ?? "Medium"}
                            onChange={(e) => updateAI("confidenceThreshold", e.target.value)}
                            options={["Low", "Medium", "High"].map((s) => ({ value: s, label: s }))}
                            aria-label="Confidence threshold"
                        />
                    </div>
                </div>
                {[
                    ["enabled", "Enable assistant", "Turn the AI assistant on or off entirely."],
                    ["autoReply", "Auto-reply", "Let the assistant answer customers automatically."],
                    ["customerMemory", "Customer memory", "Remember past conversations to personalise replies."],
                    ["humanHandoff", "Human handoff", "Hand a chat to a person when the assistant is unsure."],
                    ["orderAssistance", "Order assistance", "Help customers place and track orders."],
                ].map(([key, title, desc]) => (
                    <div key={key} className="flex items-center justify-between rounded-lg border border-border p-4">
                        <div>
                            <p className="text-sm font-medium">{title}</p>
                            <p className="text-xs text-muted-foreground">{desc}</p>
                        </div>
                        <Switch checked={!!aiSettings[key]} onCheckedChange={(v) => updateAI(key, v)} aria-label={title} />
                    </div>
                ))}
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Knowledge base</h2>
                </div>
                <p className="text-xs text-muted-foreground">
                    Choose what your assistant is allowed to answer from. Turn a source off and it will hand those questions to a human instead of guessing.
                </p>
                <div className="space-y-3">
                    {KNOWLEDGE_SOURCES.map((source) => (
                        <div key={source.key} className="space-y-2 rounded-lg border border-border p-3">
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-0.5">
                                    <p className="text-sm font-medium">{source.label}</p>
                                    <p className="text-[11px] text-muted-foreground">{source.hint}</p>
                                </div>
                                <Switch
                                    checked={!!knowledge[source.key]}
                                    onCheckedChange={(v) => updateKnowledge(source.key, v)}
                                    aria-label={source.label}
                                />
                            </div>
                            {source.contentKey && knowledge[source.key] && (
                                <Textarea
                                    value={knowledge[source.contentKey] ?? ""}
                                    onChange={(e) => updateKnowledge(source.contentKey, e.target.value)}
                                    rows={2}
                                    placeholder={`Add your ${source.label.toLowerCase()} (optional)`}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </Card>

            {aiError && <p className="text-xs font-medium text-destructive">{aiError}</p>}
            <Button className="gap-1.5" onClick={onSave} disabled={aiSaving}>
                {aiSaving ? <Spinner size="sm" /> : <Save className="h-4 w-4" />} Save AI settings
            </Button>
        </div>
    );
}

/* =========================================================
 WEBHOOKS TAB
======================================================== */

function WebhooksTab({
    webhooks,
    webhookUrl,
    setWebhookUrl,
    webhookSecret,
    setWebhookSecret,
    webhookEvents,
    toggleWebhookEvent,
    addWebhook,
    removeWebhook,
    createdSecret,
    setCreatedSecret,
    confirm,
}) {
    const canSubmit = webhookUrl.trim().length > 0 && webhookEvents.length > 0;

    const copySecret = async () => {
        if (!createdSecret) return;
        try {
            await navigator.clipboard.writeText(createdSecret);
        } catch {
            /* clipboard unavailable in this browser */
        }
    };

    return (
        <div className="space-y-6">
            <Card className="p-5">
                <div className="mb-4 flex items-center gap-2">
                    <Link2 className="h-5 w-5 text-primary" />
                    <h3 className="text-base font-semibold">Webhook endpoints</h3>
                </div>

                <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="wh-url">Endpoint URL</Label>
                            <Input
                                id="wh-url"
                                value={webhookUrl}
                                onChange={(e) => setWebhookUrl(e.target.value)}
                                placeholder="https://your-server.example.com/hooks/AILegal"
                            />
                        </div>
                        <div>
                            <Label htmlFor="wh-secret">Signing secret (optional)</Label>
                            <Input
                                id="wh-secret"
                                value={webhookSecret}
                                onChange={(e) => setWebhookSecret(e.target.value)}
                                placeholder="Leave blank to auto-generate"
                            />
                        </div>
                    </div>

                    <div>
                        <Label>Events</Label>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {ORDER_EVENTS.map((ev) => {
                                const active = webhookEvents.includes(ev.value);
                                return (
                                    <button
                                        key={ev.value}
                                        type="button"
                                        onClick={() => toggleWebhookEvent(ev.value)}
                                        className={cn(
                                            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                                            active
                                                ? "border-primary bg-primary/10 text-primary"
                                                : "border-border text-muted-foreground hover:bg-muted"
                                        )}
                                    >
                                        {ev.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <Button className="gap-1.5" onClick={addWebhook} disabled={!canSubmit}>
                        <Plus className="h-4 w-4" /> Add endpoint
                    </Button>
                </div>

                {createdSecret && (
                    <div className="mt-4 rounded-lg border border-primary/30 bg-primary/[0.04] p-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-primary">Signing secret â€” copy it now, it won&apos;t be shown again</span>
                            <Button size="sm" variant="outline" className="gap-1" onClick={copySecret}>
                                <Copy className="h-3.5 w-3.5" /> Copy
                            </Button>
                        </div>
                        <code className="mt-1 block break-all rounded bg-muted px-2 py-1 text-xs">{createdSecret}</code>
                    </div>
                )}

                {webhooks.length === 0 ? (
                    <div className="mt-4">
                        <EmptyState title="No webhook endpoints" description="Add an endpoint to save it for when outbound delivery is enabled." />
                    </div>
                ) : (
                    <ul className="mt-4 space-y-2">
                        {webhooks.map((ep) => (
                            <li key={ep.id} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">{ep.url}</p>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                        {ep.events.map((v) => (
                                            <Badge key={v} variant="muted">
                                                {ORDER_EVENTS.find((e) => e.value === v)?.label ?? v}
                                            </Badge>
                                        ))}
                                        {ep.isActive && <Badge variant="success">Active</Badge>}
                                    </div>
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="gap-1.5 text-destructive"
                                    onClick={() =>
                                        confirm.ask({
                                            variant: "danger",
                                            title: "Delete this endpoint?",
                                            description: "This saved endpoint will be removed. This cannot be undone.",
                                            confirmLabel: "Delete endpoint",
                                            onConfirm: () => {
                                                removeWebhook(ep);
                                                setCreatedSecret(null);
                                            },
                                        })
                                    }
                                >
                                    <Trash2 className="h-4 w-4" /> Delete
                                </Button>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            <Card className="p-5">
                    <div className="mb-4 flex items-center gap-2">
                        <Activity className="h-5 w-5 text-primary" />
                        <h3 className="text-base font-semibold">Recent deliveries</h3>
                    </div>
                    <EmptyState title="Delivery not connected yet" description="Endpoints are saved, but outbound event delivery is not enabled yet." />
            </Card>
        </div>
    );
}

/* =========================================================
 SECURITY TAB
======================================================== */

function SecurityTab({
    security,
    updateSecurity,
    twoFAStatus,
    on2FA,
    passwordData,
    setPasswordData,
    passwordError,
    passwordSuccess,
    passwordLoading,
    onSubmitPassword,
    sessions,
    sessionsLoading,
    sessionsError,
    revokeSession,
    onRevokeAll,
    loginHistory,
    loginHistoryLoading,
    onLoadHistory,
    teamMembers,
    teamLoading,
    teamError,
    onInvite,
    removeTeamMember,
}) {
    const mfaEnabled = !!twoFAStatus?.enabled;

    return (
        <div className="max-w-3xl space-y-6">
            <Card className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Shield className="h-5 w-5 text-primary" />
                        <div>
                            <h2 className="font-semibold">Two-factor authentication</h2>
                            <p className="text-xs text-muted-foreground">Add an extra layer of security with an authenticator app.</p>
                        </div>
                    </div>
                    {mfaEnabled ? <Badge variant="success">Enabled</Badge> : <Badge variant="muted">Off</Badge>}
                </div>
                {!mfaEnabled && (
                    <Button variant="outline" className="gap-1.5" onClick={on2FA}>
                        <KeyRound className="h-4 w-4" /> Set up 2FA
                    </Button>
                )}
            </Card>

            <Card className="space-y-4 p-6">
                <h2 className="font-semibold">Change password</h2>
                {passwordError && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/[0.04] px-3 py-2 text-xs text-destructive">{passwordError}</div>
                )}
                {passwordSuccess && (
                    <div className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">{passwordSuccess}</div>
                )}
                <form className="space-y-4" onSubmit={onSubmitPassword}>
                    <div className="space-y-1.5">
                        <Label>Current password</Label>
                        <Input
                            type="password"
                            value={passwordData.current}
                            onChange={(e) => setPasswordData((f) => ({ ...f, current: e.target.value }))}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>New password</Label>
                        <Input
                            type="password"
                            value={passwordData.newPass}
                            onChange={(e) => setPasswordData((f) => ({ ...f, newPass: e.target.value }))}
                        />
                    </div>
                    <Button
                        type="submit"
                        variant="outline"
                        className="gap-1.5"
                        disabled={!passwordData.current || !passwordData.newPass || passwordLoading}
                    >
                        {passwordLoading ? <Spinner size="sm" /> : <KeyRound className="h-4 w-4" />} Update password
                    </Button>
                </form>
            </Card>

            <Card className="space-y-3 p-6">
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold">Active sessions</h2>
                    <Button size="sm" variant="ghost" className="gap-1.5" onClick={onRevokeAll} disabled={sessionsLoading}>
                        {sessionsLoading ? <Spinner size="sm" /> : <RefreshCw className="h-3.5 w-3.5" />} Refresh
                    </Button>
                </div>
                {sessionsError && <p className="text-xs text-destructive">{sessionsError}</p>}
                {sessionsLoading && sessions.length === 0 ? (
                    <div className="flex justify-center py-6">
                        <Spinner />
                    </div>
                ) : sessions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No active sessions.</p>
                ) : (
                    sessions.map((s) => {
                        const ua = String(s.userAgent ?? "");
                        const isMobile = /Android|iPhone|Mobile|iPad/i.test(ua);
                        const label = ua ? ua.split(")")[0].replace("Mozilla/5.0 (", "") : s.device || "Unknown device";
                        const lastSeen = s.lastSeenAt || s.lastSeen;
                        return (
                            <div key={s.id} className="flex items-center gap-4 rounded-lg border border-border p-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                                    {isMobile ? (
                                        <Smartphone className="h-5 w-5 text-muted-foreground" />
                                    ) : (
                                        <Laptop className="h-5 w-5 text-muted-foreground" />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="truncate text-sm font-medium">
                                        {label || "Unknown device"}
                                        {s.isCurrent && <Badge className="ml-2">This device</Badge>}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        {s.location || "Unknown location"} Â· {s.ip || "â€”"}
                                        {lastSeen ? ` Â· Last seen ${formatDateTime(lastSeen)}` : ""}
                                    </p>
                                </div>
                                {!s.isCurrent && (
                                    <Button variant="ghost" size="sm" className="gap-1.5 text-destructive" onClick={() => revokeSession(s)}>
                                        <LogOut className="h-4 w-4" /> Revoke
                                    </Button>
                                )}
                            </div>
                        );
                    })
                )}
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <History className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Login activity</h2>
                </div>
                {loginHistory.length === 0 ? (
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={onLoadHistory} disabled={loginHistoryLoading}>
                        {loginHistoryLoading ? <Spinner size="sm" /> : <History className="h-3.5 w-3.5" />} Load recent logins
                    </Button>
                ) : (
                    <ul className="divide-y divide-border">
                        {loginHistory.slice(0, 10).map((entry, i) => {
                            const when = entry.createdAt || entry.timestamp;
                            return (
                                <li key={entry.id ?? i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                                    <span className="truncate">{entry.device || entry.userAgent || "Unknown device"}</span>
                                    <span className="shrink-0 text-xs text-muted-foreground">
                                        {entry.ip || ""}
                                        {when ? ` Â· ${formatDateTime(when)}` : ""}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-primary" />
                        <h2 className="font-semibold">Team members</h2>
                    </div>
                    <Button size="sm" className="gap-1.5" onClick={onInvite}>
                        <Plus className="h-3.5 w-3.5" /> Invite
                    </Button>
                </div>
                {teamError && <p className="text-xs text-destructive">{teamError}</p>}
                {teamLoading && teamMembers.length === 0 ? (
                    <div className="flex justify-center py-6">
                        <Spinner />
                    </div>
                ) : teamMembers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No team members yet.</p>
                ) : (
                    teamMembers.map((m) => (
                        <div key={m.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                                {(m.name || m.email || "?").slice(0, 1).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{m.name || m.email}</p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {m.email}
                                    {m.role ? ` Â· ${m.role}` : ""}
                                </p>
                            </div>
                            <Button variant="ghost" size="sm" className="gap-1.5 text-destructive" onClick={() => removeTeamMember(m)}>
                                <Trash2 className="h-4 w-4" /> Remove
                            </Button>
                        </div>
                    ))
                )}
            </Card>

            <Card className="space-y-4 p-6">
                <div className="flex items-center gap-2">
                    <Lock className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">Session security</h2>
                </div>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium">Email me about new logins</p>
                        <p className="text-xs text-muted-foreground">Get an alert when your account is used from a new device.</p>
                    </div>
                    <Switch
                        checked={!!security.loginNotifications}
                        onCheckedChange={(v) => updateSecurity("loginNotifications", v)}
                        aria-label="Email me about new logins"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>Automatically sign out after</Label>
                    <Select
                        value={security.sessionTimeout ?? "30 minutes"}
                        onChange={(e) => updateSecurity("sessionTimeout", e.target.value)}
                        options={[
                            { value: "15 minutes", label: "15 minutes" },
                            { value: "30 minutes", label: "30 minutes" },
                            { value: "1 hour", label: "1 hour" },
                            { value: "4 hours", label: "4 hours" },
                            { value: "8 hours", label: "8 hours" },
                        ]}
                    />
                </div>
            </Card>
        </div>
    );
}

export default Settings;

