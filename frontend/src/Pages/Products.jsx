import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	Search,
	Package,
	Plus,
	Pencil,
	Trash2,
	RotateCcw,
	BadgeCheck,
	AlertTriangle,
	Layers,
	Upload,
	Handshake,
	Save,
	Send,
	Megaphone,
	CheckCircle2,
	AlertCircle,
	Sparkles,
	ImagePlus,
	Video,
	Check,
	Globe,
} from "lucide-react";
import {
	Badge,
	Button,
	Card,
	Dialog,
	EmptyState,
	ErrorState,
	Input,
	Label,
	Select,
	Skeleton,
	Spinner,
	StatCard,
	AnimatedNumber,
	Textarea,
} from "../Components/ui";
import { useProducts } from "../hooks/useProducts";
import { useSettings } from "../hooks/useSettings";
import { ImportProductsDialog } from "../Components/ImportProductsDialog";
import { uploadProductImage } from "../service/ImageUpload";
import { api, resolveMediaUrl } from "../service/api";
import { cn } from "../utils/cn";

const PRODUCT_ATTRIBUTE_FIELDS = {
	Fashion: [
		{ key: "sizes", label: "Available sizes", type: "multi", options: ["XS", "S", "M", "L", "XL", "XXL"].map((label) => ({ label })) },
		{ key: "colours", label: "Available colours", type: "multi", options: ["Black", "White", "Red", "Blue", "Green", "Yellow", "Gold", "Navy", "Ash", "Multicolour"].map((label) => ({ label })) },
		{ key: "material", label: "Material", type: "text", placeholder: "e.g. cotton, ankara, silk" },
		{ key: "fit", label: "Fit", type: "select", options: ["Slim", "Regular", "Relaxed", "Oversized"].map((label) => ({ label })) },
		{ key: "fabricCare", label: "Washing / care", type: "text", placeholder: "e.g. hand wash cold, hang dry" },
	],
	Beauty: [
		{ key: "shade", label: "Shades available", type: "multi", options: ["Fair", "Light", "Medium", "Deep", "Rich"].map((label) => ({ label })) },
		{ key: "volume", label: "Volume / size", type: "text", placeholder: "e.g. 100ml, 200ml" },
		{ key: "skinType", label: "Skin / hair type", type: "multi", options: ["Normal", "Dry", "Oily", "Combination", "Sensitive", "All types"].map((label) => ({ label })) },
		{ key: "ingredients", label: "Key ingredients", type: "text", placeholder: "e.g. shea butter, aloe vera" },
		{ key: "usage", label: "How to use", type: "text", placeholder: "Brief usage instructions" },
	],
	Electronics: [
		{ key: "brand", label: "Brand", type: "text", placeholder: "e.g. Samsung, iPhone, Tecno" },
		{ key: "model", label: "Model", type: "text", placeholder: "e.g. Galaxy A15" },
		{ key: "colour", label: "Colour", type: "multi", options: ["Black", "White", "Silver", "Gold", "Blue", "Red"].map((label) => ({ label })) },
		{ key: "storage", label: "Storage / capacity", type: "text", placeholder: "e.g. 128GB, 1TB" },
		{ key: "warranty", label: "Warranty", type: "text", placeholder: "e.g. 12 months" },
	],
	"Home & Living": [
		{ key: "size", label: "Size", type: "text", placeholder: "e.g. King, Queen, 90cm x 200cm" },
		{ key: "colour", label: "Colour", type: "multi", options: ["Black", "White", "Grey", "Beige", "Brown", "Green", "Blue", "Red"].map((label) => ({ label })) },
		{ key: "material", label: "Material", type: "text", placeholder: "e.g. polyester, wood, ceramic" },
		{ key: "care", label: "Care instructions", type: "text", placeholder: "e.g. machine wash, wipe clean" },
	],
	Accessories: [
		{ key: "size", label: "Size", type: "select", options: ["One size", "S", "M", "L", "XL", "Free"].map((label) => ({ label })) },
		{ key: "colour", label: "Colour", type: "multi", options: ["Black", "White", "Gold", "Silver", "Brown", "Red", "Blue"].map((label) => ({ label })) },
		{ key: "material", label: "Material", type: "text", placeholder: "e.g. leather, gold-plated, stainless steel" },
	],
	Shoes: [
		{ key: "sizes", label: "Available sizes", type: "multi", options: Array.from({ length: 10 }, (_, i) => String(i + 35)).map((label) => ({ label })) },
		{ key: "colour", label: "Colour", type: "multi", options: ["Black", "White", "Brown", "Navy", "Red", "Gold"].map((label) => ({ label })) },
		{ key: "shoeType", label: "Type", type: "select", options: ["Sneaker", "Heel", "Boot", "Sandal", "Slipper", "Oxford", "Running"].map((label) => ({ label })) },
		{ key: "material", label: "Material", type: "text", placeholder: "e.g. leather, canvas, suede" },
		{ key: "fit", label: "Fit note", type: "text", placeholder: "e.g. true to size, size up" },
	],
	Groceries: [
		{ key: "weight", label: "Weight / volume", type: "text", placeholder: "e.g. 500g, 1kg, 2L" },
		{ key: "expiry", label: "Expiry", type: "text", placeholder: "e.g. best before 2026-12-31" },
		{ key: "storage", label: "Storage", type: "select", options: ["Room temp", "Refrigerate", "Freeze", "Dry place"].map((label) => ({ label })) },
		{ key: "origin", label: "Origin", type: "text", placeholder: "e.g. Ghana" },
	],
};

const PRODUCT_CATEGORIES = [...Object.keys(PRODUCT_ATTRIBUTE_FIELDS), "Other"];

const PAGE_SIZE = 12;

function formatMoney(value, currency = "GHS") {
	const n = Number(value ?? 0);
	return `${currency} ${n.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})}`;
}

function mapProduct(raw) {
	return {
		id: raw.id,
		name: raw.name,
		description: raw.description ?? "",
		price: raw.price ?? 0,
		compareAtPrice:
			raw.compareAtPrice ?? raw.compare_at_price ?? null,
		cost: raw.cost ?? null,
		isNegotiable: !!raw.isNegotiable,
		minPrice: raw.minPrice ?? null,
		maxPrice: raw.maxPrice ?? null,
		currency: raw.currency ?? "GHS",
		sku: raw.sku ?? null,
		category: raw.category ?? null,
		imageUrl: raw.imageUrl ?? raw.image_url ?? raw.image ?? null,
		stock: raw.stock ?? raw.quantity ?? 0,
		isActive: raw.isActive ?? raw.status !== "Inactive",
		isArchived: !!raw.archivedAt || String(raw.status || "").toLowerCase() === "archived",
		archivedAt: raw.archivedAt ?? null,
		tags: Array.isArray(raw.tags) ? raw.tags : [],
		attributes: raw.attributes ?? null,
		sizes: Array.isArray(raw.sizes) ? raw.sizes : [],
		colors: Array.isArray(raw.colors) ? raw.colors : [],
	};
}

function ProductImage({ src, alt, className }) {
	const [failed, setFailed] = useState(false);
	if (!src || failed) {
		return (
			<div className={cn("flex h-full w-full items-center justify-center bg-muted", className)}>
				<Package className="h-6 w-6 text-muted-foreground" />
			</div>
		);
	}
	return (
		<img
			src={resolveMediaUrl(src)}
			alt={alt || "Product"}
			onError={() => setFailed(true)}
			className={cn("h-full w-full object-cover", className)}
			loading="lazy"
		/>
	);
}

function CreativePreview({ creative, alt, className, controls = false }) {
	const isVideo = creative?.mediaType === "video/mp4";
	if (!isVideo) {
		return <ProductImage src={creative?.thumbnailUrl || creative?.imageUrl} alt={alt} className={className} />;
	}
	const poster = creative?.thumbnailUrl ? resolveMediaUrl(creative.thumbnailUrl) : undefined;
	return (
		<video
			src={resolveMediaUrl(creative?.imageUrl || creative?.mediaUrl)}
			poster={poster}
			className={cn("h-full w-full object-cover", className)}
			controls={controls}
			muted
			loop
			playsInline
			preload="metadata"
		/>
	);
}

function Pagination({ page, totalPages, total, onPageChange }) {
	if (totalPages <= 1) {
		return (
			<p className="pt-2 text-sm text-muted-foreground">{total} items</p>
		);
	}
	return (
		<div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
			<p className="text-sm text-muted-foreground">
				{total} items
			</p>
			<div className="flex items-center gap-2">
				<Button
					variant="outline"
					size="sm"
					disabled={page <= 1}
					onClick={() => onPageChange(page - 1)}
				>
					Previous
				</Button>
				<span className="px-2 text-sm text-muted-foreground">
					Page {page} of {totalPages}
				</span>
				<Button
					variant="outline"
					size="sm"
					disabled={page >= totalPages}
					onClick={() => onPageChange(page + 1)}
				>
					Next
				</Button>
			</div>
		</div>
	);
}

function ConfirmDialog({ title, description, confirmLabel, pending, onConfirm, onClose }) {
	return (
		<div
			className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
			role="dialog"
			aria-modal="true"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
		>
			<div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
				<h2 className="text-base font-semibold text-foreground">{title}</h2>
				<p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
				<div className="mt-5 flex justify-end gap-2">
					<Button variant="outline" size="sm" onClick={onClose}>
						Cancel
					</Button>
					<Button
						variant="destructive"
						size="sm"
						loading={pending}
						onClick={onConfirm}
					>
						{confirmLabel}
					</Button>
				</div>
			</div>
		</div>
	);
}

const CHANNEL_LABELS = {
	telegram: "Telegram",
	facebook: "Facebook",
	whatsapp: "WhatsApp",
	instagram: "Instagram",
	tiktok: "TikTok",
	email: "Email",
};

const PUBLICATION_BADGES = {
	DRAFT: { label: "Draft", variant: "muted" },
	PUBLISHING: { label: "Posting…", variant: "warning" },
	PUBLISHED: { label: "Published", variant: "success" },
	FAILED: { label: "Failed", variant: "error" },
	CANCELLED: { label: "Cancelled", variant: "muted" },
};

const MARKETING_COMMANDS = [
	{ command: "/poster", label: "Poster", hint: "Make a local poster with your real price.", kind: "poster" },
	{ command: "/carousel", label: "Carousel", hint: "Make three local carousel slides.", kind: "carousel" },
	{ command: "/video", label: "Video", hint: "Assemble a 15s vertical video from your photo.", kind: "video" },
	{ command: "/caption", label: "Caption", hint: "Write a caption from saved product details." },
	{ command: "/help", label: "Help", hint: "Show all available commands." },
];

const MARKETING_HELP = "Commands: /poster [notes], /carousel [notes], /video [notes], /caption, /help. I only use your saved product photo and catalogue details. Prices, discounts and specs come from your product record - I never invent them.";

function MarketingStudio({ product, notify, onClose, onUseInPost }) {
	const notifyRef = useRef(notify);
	useEffect(() => {
		notifyRef.current = notify;
	}, [notify]);
	const [options, setOptions] = useState(null);
	const [kind, setKind] = useState("poster");
	const [creatives, setCreatives] = useState([]);
	const [captions, setCaptions] = useState({});
	const [busy, setBusy] = useState(null);
	const [loading, setLoading] = useState(true);
	const [messages, setMessages] = useState([
		{
			id: 0,
			role: "assistant",
			text: "Hi! Type /poster, /carousel, /video or /caption. I use only your saved product photo and catalogue details.",
		},
	]);
	const [prompt, setPrompt] = useState("");
	const [slashIndex, setSlashIndex] = useState(0);
	const messageId = useRef(1);
	const promptRef = useRef(null);
	const transcriptRef = useRef(null);

	useEffect(() => {
		let active = true;
		Promise.all([api.marketing.options(), api.marketing.list(product.id)])
			.then(([opts, listed]) => {
				if (!active) return;
				setOptions(opts ?? null);
				const list = Array.isArray(listed?.creatives) ? listed.creatives : [];
				setCreatives(list);
				const map = {};
				list.forEach((c) => {
					map[c.id] = c.caption ?? "";
				});
				setCaptions(map);
			})
			.catch((e) => {
				if (!active) return;
				notifyRef.current("error", e instanceof Error ? e.message : "Could not load the marketing studio");
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [product.id]);

	const cleanPrompt = prompt.trimStart();
	const slashWord = cleanPrompt.startsWith("/") ? cleanPrompt.slice(1).split(/\s+/, 1)[0].toLowerCase() : "";
	const slashOpen = cleanPrompt.startsWith("/") && !/\s/.test(cleanPrompt.slice(1));
	const slashMatches = cleanPrompt.startsWith("/")
		? MARKETING_COMMANDS.filter(
				(command) =>
					command.command.slice(1).startsWith(slashWord) || command.label.toLowerCase().startsWith(slashWord),
			)
		: [];
	const safeSlashIndex = slashMatches.length ? Math.min(slashIndex, slashMatches.length - 1) : 0;

	useEffect(() => {
		const node = transcriptRef.current;
		if (node) node.scrollTop = node.scrollHeight;
	}, [messages]);

	const styles = Array.isArray(options?.styles) ? options.styles : [];
	const provider = options?.provider;
	const usage = options?.usage;
	const plan = options?.plan;
	const capabilities = options?.capabilities;
	const selectedStyle = styles.find((style) => style.key === kind);
	const selectedUnavailable = Boolean(selectedStyle && !selectedStyle.available);

	const addMessage = useCallback((role, text) => {
		const id = messageId.current;
		messageId.current += 1;
		setMessages((prev) => [...prev, { id, role, text }]);
	}, []);

	const chooseCommand = useCallback((command) => {
		setPrompt(`${command.command} `);
		setSlashIndex(0);
		promptRef.current?.focus();
	}, []);

	const generateCreative = async (nextKind, notes = "") => {
		const style = styles.find((item) => item.key === nextKind);
		if (!product.imageUrl) {
			addMessage("assistant", "Add a product photo first. The studio only builds from your saved photo.");
			return;
		}
		if (!style) {
			addMessage("assistant", "That format is not available in this studio. Try /poster, /carousel or /video.");
			return;
		}
		if (!style.available) {
			addMessage("assistant", `${style.label} is unavailable: ${style.reason || "not enabled for this plan."}`);
			return;
		}
		setKind(nextKind);
		setBusy("generate");
		try {
			const result = await api.marketing.create({
				productId: product.id,
				kind: nextKind,
				instruction: String(notes).slice(0, 500),
			});
			const made = Array.isArray(result?.creatives) ? result.creatives : [];
			setCreatives((prev) => {
				const seen = new Set(prev.map((c) => c.id));
				return [...made.filter((c) => !seen.has(c.id)), ...prev];
			});
			setCaptions((prev) => {
				const next = { ...prev };
				made.forEach((c) => {
					next[c.id] = c.caption ?? "";
				});
				return next;
			});
			addMessage(
				"assistant",
				result?.reused
					? "That creative already exists - I showed it again below."
					: `${style.label} ready. You can save its caption, approve it, or use it in a post below.`,
			);
			notifyRef.current(
				"success",
				result?.reused ? "You already made this one - showing it again" : "Marketing content ready",
			);
			const fresh = await api.marketing.options();
			setOptions(fresh ?? null);
		} catch (e) {
			const message = e instanceof Error ? e.message : "Could not generate marketing content";
			addMessage("assistant", message);
			notifyRef.current("error", message);
		} finally {
			setBusy(null);
		}
	};

	const generateCaption = async () => {
		setBusy("caption");
		try {
			const result = await api.marketing.caption({ productId: product.id, kind });
			const caption = String(result?.caption ?? "");
			addMessage("assistant", caption ? `Suggested caption:\n${caption}` : "No caption was returned.");
		} catch (e) {
			const message = e instanceof Error ? e.message : "Could not write a caption";
			addMessage("assistant", message);
			notifyRef.current("error", message);
		} finally {
			setBusy(null);
		}
	};

	const runCommand = async () => {
		const raw = prompt.trim();
		if (!raw || busy) return;
		setPrompt("");
		addMessage("user", raw);
		if (!raw.startsWith("/")) {
			await generateCreative(kind, raw);
			return;
		}
		const [name, ...rest] = raw.split(/\s+/);
		const command = MARKETING_COMMANDS.find((item) => item.command === name.toLowerCase());
		if (!command) {
			addMessage("assistant", `Unknown command ${name}. Type /help to see what I can do.`);
			return;
		}
		if (command.command === "/help") {
			addMessage("assistant", MARKETING_HELP);
			return;
		}
		if (command.command === "/caption") {
			await generateCaption();
			return;
		}
		if (command.kind) {
			await generateCreative(command.kind, rest.join(" "));
		}
	};

	const handlePromptKeyDown = (event) => {
		if (slashOpen && slashMatches.length > 0) {
			if (event.key === "ArrowDown") {
				event.preventDefault();
				setSlashIndex((safeSlashIndex + 1) % slashMatches.length);
				return;
			}
			if (event.key === "ArrowUp") {
				event.preventDefault();
				setSlashIndex((safeSlashIndex - 1 + slashMatches.length) % slashMatches.length);
				return;
			}
			if (event.key === "Enter" && !event.shiftKey) {
				event.preventDefault();
				chooseCommand(slashMatches[safeSlashIndex]);
				return;
			}
		}
		if (event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			runCommand();
		}
	};

	const generate = () => generateCreative(kind, "");

	const replaceCreative = (updated) =>
		setCreatives((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));

	const approve = async (creative) => {
		setBusy(creative.id);
		try {
			const next = creative.status === "APPROVED" ? "READY" : "APPROVED";
			const updated = await api.marketing.update(creative.id, { status: next });
			replaceCreative(updated);
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not update the creative");
		} finally {
			setBusy(null);
		}
	};

	const saveCaption = async (creative) => {
		setBusy(creative.id);
		try {
			const updated = await api.marketing.update(creative.id, {
				caption: captions[creative.id] ?? creative.caption ?? "",
			});
			replaceCreative(updated);
			notifyRef.current("success", "Caption saved");
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not save the caption");
		} finally {
			setBusy(null);
		}
	};

	const discard = async (creative) => {
		setBusy(creative.id);
		try {
			await api.marketing.remove(creative.id);
			setCreatives((prev) => prev.filter((c) => c.id !== creative.id));
			notifyRef.current("success", "Creative discarded");
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not discard the creative");
		} finally {
			setBusy(null);
		}
	};

	const sendToPost = async (creative) => {
		setBusy(creative.id);
		try {
			if (creative.status !== "APPROVED") {
				const updated = await api.marketing.update(creative.id, { status: "APPROVED" });
				replaceCreative(updated);
			}
			if (creative.mediaType === "video/mp4") {
				await api.publishing.create({ productId: product.id, creativeId: creative.id });
			}
			onUseInPost?.(creative);
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not approve the creative");
		} finally {
			setBusy(null);
		}
	};

	return (
		<Dialog
			open
			className="max-w-2xl"
			title={`Marketing studio - ${product.name}`}
			description="Create content from your saved product photo and details, then approve the one you want to publish."
			onClose={onClose}
		>
			<div className="space-y-4">
				<div className="flex items-start gap-3 rounded-xl border border-border p-3">
					<div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
						<ProductImage src={product.imageUrl} alt={product.name} />
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-semibold">{product.name}</p>
						<p className="text-xs text-muted-foreground">
							{formatMoney(product.price, product.currency)}
							{product.compareAtPrice != null && product.compareAtPrice > product.price && (
								<span className="ml-1 line-through opacity-70">
									{formatMoney(product.compareAtPrice, product.currency)}
								</span>
							)}
						</p>
						{!product.imageUrl && (
							<p className="mt-1 text-xs text-destructive">
								Add a product photo first - the studio builds every image from your own photo.
							</p>
						)}
					</div>
				</div>

				{loading ? (
					<div className="flex items-center justify-center py-8">
						<Spinner className="h-5 w-5" />
					</div>
				) : (
					<>
						{plan && (
							<div className="rounded-xl border border-border bg-muted/30 p-3">
								<div className="flex items-center justify-between gap-2">
									<p className="text-xs font-semibold">{plan.displayName} plan</p>
									<Badge variant={capabilities?.video ? "success" : "muted"}>
										{capabilities?.video ? "Image + video" : "Image only"}
									</Badge>
								</div>
								<p className="mt-1 text-[11px] leading-snug text-muted-foreground">
									{capabilities?.video
										? "Image posts and 15-second vertical Facebook videos are included."
										: "Image marketing is included. Video ads are available on Growth and above."}
								</p>
							</div>
						)}
						<div className="overflow-hidden rounded-xl border border-border bg-muted/20">
							<div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
								<p className="flex items-center gap-1.5 text-xs font-semibold">
									<Sparkles className="h-3.5 w-3.5" />
									Creative assistant
								</p>
								<Badge variant="muted">Free/local commands</Badge>
							</div>
							<div ref={transcriptRef} className="max-h-44 space-y-2 overflow-y-auto p-3">
								{messages.map((message) => (
									<div
										key={message.id}
										className={cn(
											"max-w-[88%] rounded-xl px-3 py-2 text-xs leading-snug",
											message.role === "user"
												? "ml-auto bg-primary text-primary-foreground"
												: "bg-muted text-foreground",
										)}
									>
										<p className="mb-0.5 text-[10px] font-semibold opacity-70">
											{message.role === "user" ? "You" : "Assistant"}
										</p>
										<p className="whitespace-pre-wrap">{message.text}</p>
									</div>
								))}
							</div>
							{slashOpen && slashMatches.length > 0 && (
								<div className="border-t border-border px-2 py-2">
									<p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
										Commands
									</p>
									<div className="space-y-1">
										{slashMatches.map((command, index) => (
											<button
												key={command.command}
												type="button"
												onMouseDown={(event) => event.preventDefault()}
												onClick={() => chooseCommand(command)}
												className={cn(
													"flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors",
													index === safeSlashIndex ? "bg-primary/10" : "hover:bg-muted",
												)}
											>
												<span className="shrink-0 font-mono text-[11px] font-semibold text-primary">
													{command.command}
												</span>
												<span className="text-[11px] text-muted-foreground">{command.hint}</span>
											</button>
										))}
									</div>
								</div>
							)}
							<div className="border-t border-border p-2">
								<div className="flex items-end gap-2">
									<Textarea
										ref={promptRef}
										rows={2}
										value={prompt}
										onChange={(event) => setPrompt(event.target.value)}
										onKeyDown={handlePromptKeyDown}
										className="min-h-[64px] text-xs"
										placeholder="Ask for a creative, or type / for commands"
										disabled={!!busy}
									/>
									<Button
										size="sm"
										className="h-10 w-10 shrink-0 p-0"
										onClick={runCommand}
										loading={busy === "generate" || busy === "caption"}
										disabled={!prompt.trim() || !!busy}
										aria-label="Send prompt"
									>
										<Send className="h-4 w-4" />
									</Button>
								</div>
								<div className="mt-2 flex flex-wrap gap-1">
									{MARKETING_COMMANDS.map((command) => (
										<button
											key={command.command}
											type="button"
											onClick={() => chooseCommand(command)}
											className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:bg-muted"
										>
											{command.command}
										</button>
									))}
								</div>
							</div>
						</div>

						<div className="space-y-2">
							<Label>Quick styles (optional)</Label>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
								{styles.map((style) => (
									<button
										key={style.key}
										type="button"
										onClick={() => setKind(style.key)}
										disabled={!style.available || !!busy}
										title={style.reason || undefined}
										aria-pressed={kind === style.key}
										className={cn(
											"rounded-xl border p-2.5 text-left text-xs transition-colors",
											kind === style.key
												? "border-primary bg-primary/5 ring-1 ring-primary"
												: "border-border hover:bg-muted",
											(!style.available || busy) && "cursor-not-allowed opacity-50",
										)}
									>
										<span className="flex items-center gap-1.5 text-sm font-semibold">
											{style.key === "video" ? (
												<Video className="h-3.5 w-3.5" />
											) : style.key === "poster" || style.key === "carousel" ? (
												<ImagePlus className="h-3.5 w-3.5" />
											) : (
												<Sparkles className="h-3.5 w-3.5" />
											)}
											{style.label}
										</span>
										<span className="mt-1 block text-[11px] leading-snug text-muted-foreground">
											{style.description}
										</span>
										{!style.available && (
											<span className="mt-1 block text-[10px] font-medium text-muted-foreground">
												{style.reason ||
													(style.key === "video" ? "Video rendering is unavailable" : "Needs an AI provider")}
											</span>
										)}
									</button>
								))}
							</div>
							{!provider?.configured && (
								<p className="text-[11px] text-muted-foreground">
									Posters and carousels work without an AI provider and print your real price.{" "}
									{provider?.reason}
								</p>
							)}
						</div>

						<div className="flex flex-wrap items-center gap-2">
							<Button
								className="gap-1.5"
								loading={busy === "generate"}
								disabled={!!busy || !product.imageUrl || selectedUnavailable}
								onClick={generate}
							>
								<Sparkles className="h-4 w-4" />
								Generate selected style
							</Button>
							{usage && usage.limit > 0 && (
								<p className="text-xs text-muted-foreground">
									{usage.used} of {usage.limit} creatives used this month
								</p>
							)}
						</div>

						{creatives.length > 0 && (
							<div className="space-y-3">
								<Label>Your creatives</Label>
								<div className="grid gap-3 sm:grid-cols-2">
									{creatives.map((creative) => (
										<div key={creative.id} className="overflow-hidden rounded-xl border border-border">
											<div
												className={cn(
													"w-full bg-muted",
													creative.mediaType === "video/mp4" ? "aspect-[9/16]" : "aspect-[4/5]",
												)}
											>
												<CreativePreview
													creative={creative}
													alt={creative.caption || "Marketing creative"}
													controls={creative.mediaType === "video/mp4"}
												/>
											</div>
											<div className="space-y-2 p-2.5">
												<div className="flex items-center justify-between gap-2">
													<Badge variant={creative.status === "APPROVED" ? "success" : "muted"}>
														{creative.status === "APPROVED" ? "Approved" : "Ready"}
													</Badge>
													<span className="text-[10px] text-muted-foreground">
														{creative.kind === "carousel"
															? `Carousel ${Number(creative.index ?? 0) + 1}`
															: creative.kind.replace(/_/g, " ")}
													</span>
												</div>
												<Textarea
													rows={4}
													className="text-xs"
													value={captions[creative.id] ?? creative.caption ?? ""}
													onChange={(e) =>
														setCaptions((prev) => ({ ...prev, [creative.id]: e.target.value }))
													}
												/>
												<div className="flex flex-wrap gap-1.5">
													<Button
														variant={creative.status === "APPROVED" ? "outline" : "primary"}
														size="sm"
														className="gap-1"
														loading={busy === creative.id}
														disabled={!!busy && busy !== creative.id}
														onClick={() => approve(creative)}
													>
														<Check className="h-3.5 w-3.5" />
														{creative.status === "APPROVED" ? "Unapprove" : "Approve"}
													</Button>
													<Button
														variant="outline"
														size="sm"
														disabled={!!busy}
														onClick={() => saveCaption(creative)}
													>
														Save caption
													</Button>
													<Button
														variant="ghost"
														size="sm"
														className="text-destructive"
														disabled={!!busy}
														onClick={() => discard(creative)}
													>
														Discard
													</Button>
												</div>
												<Button
													size="sm"
													variant="outline"
													className="w-full gap-1.5"
													disabled={!!busy}
													onClick={() => sendToPost(creative)}
												>
													<Send className="h-3.5 w-3.5" />
													{creative.mediaType === "video/mp4" ? "Publish 15s video to Facebook" : "Use in a post"}
												</Button>
											</div>
										</div>
									))}
								</div>
							</div>
						)}

						{creatives.length === 0 && (
							<p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
								No marketing content for this product yet. Type /poster above or pick a style below.
							</p>
						)}
					</>
				)}
			</div>
		</Dialog>
	);
}

function PublishDialog({ product, notify, onClose, initialCreativeId }) {
	const notifyRef = useRef(notify);
	useEffect(() => {
		notifyRef.current = notify;
	}, [notify]);
	const [publications, setPublications] = useState(null);
	const [targets, setTargets] = useState([]);
	const [creatives, setCreatives] = useState([]);
	const [funnel, setFunnel] = useState(null);
	const [loading, setLoading] = useState(true);
	const [creating, setCreating] = useState(false);
	const [selectedChannels, setSelectedChannels] = useState(null);
	const [adBudget, setAdBudget] = useState("");

	const load = useCallback(async () => {
		try {
			const [data, stats] = await Promise.all([
				api.publishing.list(product.id),
				api.products.journey(product.id).catch(() => null),
			]);
			setPublications(Array.isArray(data) ? data : []);
			setFunnel(stats ?? null);
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not load publications");
			setPublications([]);
		}
	}, [product.id]);

	useEffect(() => {
		let active = true;
		const start = async () => {
			try {
				const [pubs, avail, listed, stats] = await Promise.all([
					api.publishing.list(product.id),
					api.publishing.available(),
					api.marketing.list(product.id),
					api.products.journey(product.id).catch(() => null),
				]);
				if (!active) return;
				let rows = Array.isArray(pubs) ? pubs : [];
				setFunnel(stats ?? null);
				const approved = (Array.isArray(listed?.creatives) ? listed.creatives : []).filter(
					(c) => c.status === "APPROVED",
				);
				setCreatives(approved);
				setTargets(Array.isArray(avail) ? avail : []);
				setPublications(rows);

				// Coming from "Use in a post": attach the approved creative to
				// every draft that does not have one yet.
				if (initialCreativeId) {
					const initialCreative = approved.find((c) => c.id === initialCreativeId);
					const pending = rows.filter(
						(p) =>
							p.status === "DRAFT" &&
							p.creativeId !== initialCreativeId &&
							(initialCreative?.mediaType !== "video/mp4" || p.channel === "facebook"),
					);
					if (pending.length && initialCreative) {
						await Promise.all(
							pending.map((p) =>
								api.publishing
									.update(p.id, { creativeId: initialCreativeId })
									.catch(() => null),
							),
						);
						const refreshed = await api.publishing.list(product.id);
						if (active) setPublications(Array.isArray(refreshed) ? refreshed : rows);
					}
				}
			} catch (e) {
				if (!active) return;
				notifyRef.current("error", e instanceof Error ? e.message : "Could not load publications");
				setPublications([]);
			} finally {
				if (active) setLoading(false);
			}
		};
		start();
		return () => {
			active = false;
		};
	}, [product.id, initialCreativeId]);

	const createDraft = async () => {
		if (!chosenChannels.length) {
			notifyRef.current("error", "Choose at least one channel first");
			return;
		}
		setCreating(true);
		try {
			await api.publishing.create({ productId: product.id, channels: chosenChannels });
			notifyRef.current("success", "Draft prepared — review it below");
			setSelectedChannels([]);
			await load();
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not prepare a draft");
		} finally {
			setCreating(false);
		}
	};

	const createAdDraft = async () => {
		setCreating(true);
		try {
			const facebookTarget = targets.find((target) => target.channel === "facebook");
			await api.publishing.create({
				productId: product.id,
				channels: ["facebook"],
				facebookFormat: "whatsapp_ad",
				adDailyBudget: adBudget.trim() ? Number(adBudget) : undefined,
				adCountry: facebookTarget?.adCountry || undefined,
			});
			notifyRef.current("success", "Paused WhatsApp ad draft prepared — review it below");
			await load();
		} catch (e) {
			notifyRef.current("error", e instanceof Error ? e.message : "Could not prepare the ad draft");
		} finally {
			setCreating(false);
		}
	};

	const pubs = useMemo(() => publications ?? [], [publications]);
	const readyTargets = useMemo(
		() => targets.filter((target) => target.ready),
		[targets],
	);
	const existingChannels = useMemo(
		() =>
			new Set(
				pubs
					.filter((publication) => publication.facebookFormat !== "whatsapp_ad")
					.map((publication) => publication.channel),
			),
		[pubs],
	);
	const selectableTargets = useMemo(
		() => readyTargets.filter((target) => !existingChannels.has(target.channel)),
		[readyTargets, existingChannels],
	);
	const defaultSelectedChannels = useMemo(
		() => selectableTargets.map((target) => target.channel),
		[selectableTargets],
	);
	const chosenChannels = selectedChannels ?? defaultSelectedChannels;
	const toggleChannel = (channel) => {
		setSelectedChannels((current) => {
			const list = current ?? defaultSelectedChannels;
			return list.includes(channel)
				? list.filter((item) => item !== channel)
				: [...list, channel];
		});
	};
	// Ordered by how close each channel is to working, and TikTok/Email left out
	// of the main list entirely, so a half-finished channel leads the list.
	const blockers = targets
		.filter((t) => !t.ready && t.channel !== "tiktok" && t.channel !== "email")
		.sort((a, b) => Number(Boolean(b.partial)) - Number(Boolean(a.partial)));
	const nearlyThere = blockers.filter((t) => t.partial);
	const facebookTarget = readyTargets.find((target) => target.channel === "facebook");
	const adPublications = pubs.filter(
		(publication) =>
			publication.channel === "facebook" && publication.facebookFormat === "whatsapp_ad",
	);
	const hasAdDraft = adPublications.some((publication) => publication.status !== "PUBLISHED");
	const hasPublishedAd = adPublications.some((publication) => publication.status === "PUBLISHED");

	return (
		<Dialog
			open
			title={`Publish ${product.name}`}
			description="Choose the channels, prepare drafts, then publish each one."
			onClose={onClose}
		>
			<div className="space-y-4">
				{funnel && (
					<div className="grid grid-cols-4 gap-2 rounded-xl border border-border bg-muted/40 p-3">
						{[
							{ label: "Posted", value: funnel.published ?? 0 },
							{ label: "Enquiries", value: funnel.enquiries ?? 0 },
							{ label: "Orders", value: funnel.orders ?? 0 },
							{ label: "Revenue", value: formatMoney(funnel.revenue ?? 0, product.currency) },
						].map((item) => (
							<div key={item.label}>
								<p className="truncate text-[10px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
								<p className="truncate text-sm font-semibold text-foreground">{item.value}</p>
							</div>
						))}
					</div>
				)}
				{!loading && readyTargets.length > 0 && (
					<div className="space-y-3 rounded-xl border border-border p-4">
						<div className="flex flex-wrap items-start justify-between gap-2">
							<div>
								<p className="text-sm font-semibold">Publish to</p>
								<p className="text-xs text-muted-foreground">
									Choose the channels for this product. You approve each post before it goes out.
								</p>
							</div>
							{selectableTargets.length > 0 && (
								<div className="flex gap-3 text-xs">
									<button
										type="button"
										className="font-semibold text-primary hover:underline"
										onClick={() => setSelectedChannels(selectableTargets.map((target) => target.channel))}
									>
										Select all
									</button>
									<button
										type="button"
										className="font-medium text-muted-foreground hover:underline"
										onClick={() => setSelectedChannels([])}
									>
										Clear
									</button>
								</div>
							)}
						</div>
						<div className="flex flex-wrap gap-2">
							{readyTargets.map((target) => {
								const existing = existingChannels.has(target.channel);
								const selected = existing || chosenChannels.includes(target.channel);
								return (
									<button
										key={target.channel}
										type="button"
										disabled={existing}
										aria-pressed={selected}
										onClick={() => toggleChannel(target.channel)}
										className={cn(
											"inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
											selected
												? "border-primary bg-primary/10 text-primary"
												: "border-border bg-background text-muted-foreground hover:bg-muted",
											existing && "cursor-default opacity-70",
										)}
									>
										{selected && <Check className="h-3 w-3" />}
										{target.label || CHANNEL_LABELS[target.channel] || target.channel}
										{existing && <span className="font-normal">· draft ready</span>}
									</button>
								);
							})}
						</div>
						{selectableTargets.length > 0 ? (
							<Button
								className="gap-1.5"
								size="sm"
								loading={creating}
								disabled={creating || !chosenChannels.length}
								onClick={createDraft}
							>
								<Send className="h-4 w-4" /> Prepare selected
							</Button>
						) : (
							<p className="text-xs text-muted-foreground">
								Every connected channel already has a draft. Publish each one below.
							</p>
						)}
					</div>
				)}
				{facebookTarget?.whatsappAdsEnabled && !facebookTarget.whatsappAdReady && (
					<div className="rounded-xl border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
						<span className="font-medium text-foreground">WhatsApp ads are not ready yet.</span>{" "}
						{facebookTarget.whatsappAdReason}
					</div>
				)}
				{facebookTarget?.whatsappAdReady && (
					<div className="space-y-3 rounded-xl border border-border p-4">
						<div>
							<p className="text-sm font-semibold">Facebook WhatsApp ad</p>
							<p className="text-xs text-muted-foreground">
								Creates a Click-to-WhatsApp ad in Meta Ads Manager with the WhatsApp button. It stays
								PAUSED — nothing is charged until you activate it there.
							</p>
						</div>
						<div className="flex flex-wrap items-end gap-2">
							<div className="w-40 space-y-1.5">
								<Label>Daily budget</Label>
								<Input
									type="number"
									min={1}
									value={adBudget}
									onChange={(e) => setAdBudget(e.target.value)}
									placeholder={String(facebookTarget.adDailyBudget ?? 50)}
								/>
							</div>
							<Button
								variant="outline"
								size="sm"
								className="gap-1.5"
								loading={creating}
								disabled={creating}
								onClick={createAdDraft}
							>
								<Megaphone className="h-4 w-4" />
								{hasAdDraft
									? "Refresh paused ad draft"
									: hasPublishedAd
										? "Prepare another paused ad"
										: "Prepare paused ad"}
							</Button>
						</div>
						{hasAdDraft && (
							<p className="text-[11px] text-muted-foreground">
								A paused ad draft is ready below. Review the text and image, then press Publish now to
								create it in Meta Ads Manager.
							</p>
						)}
					</div>
				)}
				{loading && !publications ? (
					<div className="flex items-center justify-center py-10">
						<Spinner className="h-5 w-5" />
					</div>
				) : pubs.length === 0 ? (
					<div className="space-y-3 rounded-xl border border-border p-4">
						<div className="flex items-center gap-2">
							<Megaphone className="h-4 w-4 text-muted-foreground" />
							<p className="text-sm text-muted-foreground">
								{nearlyThere.length
									? "One field is missing before this can be posted."
									: "No publication has been prepared for this product yet. Connect a channel in Settings → Channels, then choose who should receive it."}
							</p>
						</div>
						{(nearlyThere.length ? nearlyThere : blockers).map((t) => (
							<p key={t.channel} className="text-xs text-muted-foreground">
								{CHANNEL_LABELS[t.channel] ?? t.channel}: {t.reason}
							</p>
						))}
					</div>
				) : (
					pubs.map((pub) => (
						<PublicationRow
							key={`${pub.id}:${pub.status}:${pub.updatedAt ?? ""}:${pub.creativeId ?? ""}`}
							publication={pub}
							notify={notify}
							creatives={creatives}
							productImage={product.imageUrl}
							onChanged={load}
						/>
					))
				)}
			</div>
		</Dialog>
	);
}

function PublicationRow({ publication, notify, onChanged, creatives = [], productImage }) {
	const content = publication.content ?? {};
	const media = {
		mediaType: content.mediaType,
		imageUrl: content.mediaUrl || content.imageUrl,
		thumbnailUrl: content.thumbnailUrl || content.imageUrl,
	};
	const isAd = publication.facebookFormat === "whatsapp_ad";
	const [message, setMessage] = useState(typeof content.message === "string" ? content.message : "");
	const [price, setPrice] = useState(content.price != null ? String(content.price) : "");
	const [link, setLink] = useState(typeof content.link === "string" ? content.link : "");
	const [adBudget, setAdBudget] = useState(
		publication.adDailyBudget != null ? String(publication.adDailyBudget) : "",
	);
	const [busy, setBusy] = useState(null);
	const [now, setNow] = useState(0);

	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 15000);
		return () => clearInterval(id);
	}, []);

	const updatedAtMs = publication.updatedAt
		? publication.updatedAt * 1000
		: publication.createdAt
			? publication.createdAt * 1000
			: 0;
	// A genuinely in-flight post stays read-only, but one stranded by a crash must
	// never lock the seller out of their own product.
	const isStuck = now > 0 && publication.status === "PUBLISHING" && now - updatedAtMs > 2 * 60_000;
	const editable = publication.status !== "PUBLISHING" || isStuck;
	const isLive = publication.status === "PUBLISHED";
	const inFlight = publication.status === "PUBLISHING" && !isStuck;
	const badge = PUBLICATION_BADGES[publication.status] ?? { label: publication.status, variant: "muted" };

	const publish = async () => {
		setBusy("publish");
		try {
			await api.publishing.publish(publication.id);
			notify(
				"success",
				isAd
					? "Paused WhatsApp ad created in Meta Ads Manager"
					: `Posted to ${CHANNEL_LABELS[publication.channel] ?? publication.channel}`,
			);
			onChanged?.();
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Publishing failed");
		} finally {
			setBusy(null);
		}
	};

	const update = async () => {
		setBusy("update");
		try {
			await api.publishing.update(publication.id, {
				message,
				price: price.trim() ? Number(price) : undefined,
				link: isAd ? null : link.trim() ? link.trim() : null,
				adDailyBudget: isAd && adBudget.trim() ? Number(adBudget) : undefined,
			});
			notify("success", "Preview updated");
			onChanged?.();
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Update failed");
		} finally {
			setBusy(null);
		}
	};

	const cancel = async () => {
		setBusy("cancel");
		try {
			// The backend reports whether the post was actually removed. Channels
			// with no delete API leave the post live, so saying "unpublished" would
			// be a lie the seller acts on.
			const result = await api.publishing.cancel(publication.id);
			const remote = result?.remoteDelete;
			if (remote?.status === "deleted") {
				if (!isLive) notify("success", "Draft discarded");
				else notify("success", isAd ? "Paused ad deleted from Meta" : "Post removed from the channel");
			}
			else if (remote?.status === "unsupported")
				notify("error", remote.reason || "This channel cannot remove a published post, so it is still live.");
			else notify("error", remote?.reason || "The post could not be removed and is still live.");
			onChanged?.();
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Cancel failed");
		} finally {
			setBusy(null);
		}
	};

	const availableCreatives = creatives.filter((c) =>
		isAd ? c.mediaType !== "video/mp4" : c.mediaType !== "video/mp4" || publication.channel === "facebook",
	);
	const selectedCreative = creatives.find((c) => c.id === publication.creativeId) ?? null;
	const creativeLabel = (creative) =>
		creative.mediaType === "video/mp4"
			? "Video promo"
			: creative.kind === "carousel"
				? `Carousel ${Number(creative.index ?? 0) + 1}`
				: { studio: "Studio", african_luxury: "African luxury", lifestyle: "Lifestyle", poster: "Poster" }[
						creative.kind
					] ?? creative.kind;

	const chooseImage = async (creativeId) => {
		setBusy("image");
		try {
			await api.publishing.update(publication.id, { creativeId: creativeId || null });
			notify("success", creativeId ? "Marketing creative selected" : "Original product image selected");
			onChanged?.();
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Could not change the media");
		} finally {
			setBusy(null);
		}
	};

	const useCreativeCaption = async () => {
		if (!selectedCreative?.caption) return;
		setBusy("caption");
		try {
			await api.publishing.update(publication.id, { message: selectedCreative.caption });
			setMessage(selectedCreative.caption);
			notify("success", "Caption copied from the creative");
			onChanged?.();
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Could not copy the caption");
		} finally {
			setBusy(null);
		}
	};

	return (
		<div className="space-y-3 rounded-xl border border-border p-4">
			<div className="flex items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<Megaphone className="h-4 w-4 text-muted-foreground" />
					<p className="text-sm font-semibold">
						{isAd
							? "Facebook WhatsApp ad"
							: CHANNEL_LABELS[publication.channel] ?? publication.channel}
					</p>
					{publication.channelHandle && <span className="font-mono text-xs text-muted-foreground">{publication.channelHandle}</span>}
				</div>
				<Badge variant={isAd && isLive ? "warning" : badge.variant}>
					{isAd && isLive ? "Paused ad" : badge.label}
				</Badge>
			</div>

			{isLive && (
				<p className="text-xs text-muted-foreground">
					{publication.publishedAt
						? `${isAd ? "Ad created" : "Posted"} ${new Date(publication.publishedAt * 1000).toLocaleString()}`
						: isAd
							? "Ad created"
							: "Posted"}{" "}
					{isAd
						? "— the ad is PAUSED in Meta Ads Manager. Activate it there when you are ready; no spend happens until then."
						: "— this post is live. You can publish it again or unpublish it below at any time."}
				</p>
			)}

			{publication.status === "CANCELLED" && (
				<p className="text-xs text-muted-foreground">
					Unpublished. Edit the message below and publish again whenever you like.
				</p>
			)}

			{inFlight && (
				<p className="flex items-center gap-1.5 text-xs text-muted-foreground">
					<Spinner className="h-3 w-3" />
					{isAd
						? "Creating the paused ad in Meta Ads Manager…"
						: `Sending to ${CHANNEL_LABELS[publication.channel] ?? publication.channel}…`}
				</p>
			)}

			{isStuck && (
				<p className="text-xs text-destructive">
					This post was interrupted before it finished sending. Press “Publish now” to try again, or unpublish it below.
				</p>
			)}

			{publication.status === "FAILED" && publication.error && (
				<p className="text-xs text-destructive">Publishing failed: {publication.error}. Fix the problem, then try again.</p>
			)}

			{editable && (
				<div className="space-y-2.5">
					<div className="flex items-start gap-3">
						<div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
							<CreativePreview creative={media} alt="Preview" />
						</div>
						<div className="min-w-0 flex-1">
							<p className="truncate text-sm font-semibold">{content.title ?? "Untitled"}</p>
							<p className="text-xs text-muted-foreground">
								{content.currency ? `${content.currency} ${Number(content.price ?? 0)}` : Number(content.price ?? 0)}
							</p>
						</div>
					</div>
					<div className="space-y-1.5">
						<Label>Media</Label>
						<div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
							<button
								type="button"
								onClick={() => chooseImage(null)}
								disabled={!!busy}
								aria-pressed={!publication.creativeId}
								className={cn(
									"w-[76px] shrink-0 rounded-lg border p-1 text-center",
									!publication.creativeId
										? "border-primary ring-1 ring-primary"
										: "border-border hover:bg-muted",
								)}
							>
								<span className="block h-14 w-full overflow-hidden rounded bg-muted">
									<ProductImage src={productImage} alt="Original product" />
								</span>
								<span className="mt-1 block truncate text-[10px]">Original</span>
							</button>
							{availableCreatives.map((creative) => {
								const active = publication.creativeId === creative.id;
								return (
									<button
										key={creative.id}
										type="button"
										onClick={() => chooseImage(creative.id)}
										disabled={!!busy}
										aria-pressed={active}
										className={cn(
											"w-[76px] shrink-0 rounded-lg border p-1 text-center",
											active ? "border-primary ring-1 ring-primary" : "border-border hover:bg-muted",
										)}
									>
										<span className="block h-14 w-full overflow-hidden rounded bg-muted">
											<CreativePreview creative={creative} alt={creativeLabel(creative)} />
										</span>
										<span className="mt-1 block truncate text-[10px]">
											{creativeLabel(creative)}
										</span>
									</button>
								);
							})}
						</div>
						{selectedCreative?.caption && (
							<button
								type="button"
								onClick={useCreativeCaption}
								disabled={!!busy}
								className="text-xs font-medium text-primary underline-offset-2 hover:underline"
							>
								Use this creative&apos;s caption
							</button>
						)}
						{availableCreatives.length === 0 && (
							<p className="text-[11px] text-muted-foreground">
								No approved marketing creatives for this channel yet. Use the Marketing studio on the product card to make one.
							</p>
						)}
					</div>
					<div className="space-y-1.5">
						<Label>Message</Label>
						<Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} placeholder="What customers will read" />
					</div>
					<div className="grid gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label>Price</Label>
							<Input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0" />
						</div>
						<div className="space-y-1.5">
							{isAd ? (
								<>
									<Label>Daily budget</Label>
									<Input
										type="number"
										min={1}
										value={adBudget}
										onChange={(e) => setAdBudget(e.target.value)}
										placeholder="50"
									/>
								</>
							) : (
								<>
									<Label>Link (optional)</Label>
									<Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" />
								</>
							)}
						</div>
					</div>
					{isAd && (
						<p className="text-[11px] text-muted-foreground">
							The WhatsApp button uses the order number from Settings → Channels. The ad is created
							PAUSED and only spends after you activate it in Meta Ads Manager.
						</p>
					)}
					<div className="flex gap-2">
						<Button
							variant="primary"
							size="sm"
							className="flex-1 gap-1.5"
							loading={busy === "publish"}
							disabled={!!busy}
							onClick={publish}
							title={isAd ? "Create the paused ad in Meta Ads Manager" : "Publish this product to the channel"}
						>
							<Send className="h-3.5 w-3.5" />
							{isAd ? "Create paused ad" : "Publish now"}
						</Button>
						<Button variant="outline" size="sm" className="gap-1.5" loading={busy === "update"} disabled={!!busy} onClick={update}>
							Save preview
						</Button>
						<Button
							variant="ghost"
							size="sm"
							className="gap-1.5 text-destructive"
							loading={busy === "cancel"}
							disabled={!!busy}
							onClick={cancel}
							title={
								isLive
									? isAd
										? "Delete the paused ad and its campaign from Meta"
										: "Remove this post from the channel where that is supported"
									: "Discard this post"
							}
						>
							{isLive ? (isAd ? "Delete ad" : "Unpublish") : "Cancel"}
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}

function AttributeField({ field, value, onChange }) {
	const options = (field.options ?? []).map((o) => ({
		value: o.value ?? o.label,
		label: o.label,
	}));

	if (field.type === "select") {
		return (
			<div className="space-y-1.5">
				<Label>{field.label}</Label>
				<Select
					value={typeof value === "string" ? value : ""}
					onChange={(e) => onChange(e.target.value)}
					options={options}
					placeholder={field.placeholder ?? `Select ${field.label.toLowerCase()}`}
					aria-label={field.label}
				/>
			</div>
		);
	}

	if (field.type === "multi") {
		const selected = Array.isArray(value) ? value : [];
		const toggle = (option) => {
			const next = selected.includes(option)
				? selected.filter((s) => s !== option)
				: [...selected, option];
			onChange(next);
		};
		return (
			<div className="space-y-1.5">
				<Label>{field.label}</Label>
				<div className="flex flex-wrap gap-1.5">
					{options.map((opt) => {
						const active = selected.includes(opt.value);
						return (
							<button
								key={opt.value}
								type="button"
								onClick={() => toggle(opt.value)}
								className={cn(
									"rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
									active
										? "border-primary bg-primary text-primary-foreground"
										: "border-border bg-background text-muted-foreground hover:bg-muted"
								)}
							>
								{opt.label}
							</button>
						);
					})}
				</div>
			</div>
		);
	}

	if (field.type === "bool") {
		return (
			<label className="flex items-center gap-2 text-sm">
				<input
					type="checkbox"
					checked={value === true}
					onChange={(e) => onChange(e.target.checked)}
					className="h-4 w-4 accent-primary"
				/>
				{field.label}
			</label>
		);
	}

	if (field.type === "number") {
		return (
			<div className="space-y-1.5">
				<Label>{field.label}</Label>
				<Input
					type="number"
					value={typeof value === "number" ? value : ""}
					onChange={(e) => onChange(Number(e.target.value))}
					placeholder={field.placeholder}
				/>
			</div>
		);
	}

	return (
		<div className="space-y-1.5">
			<Label>{field.label}</Label>
			<Input
				value={typeof value === "string" ? value : ""}
				onChange={(e) => onChange(e.target.value)}
				placeholder={field.placeholder}
			/>
		</div>
	);
}

function isEmptyEnrichment(draft) {
	return (
		!draft?.description &&
		!draft?.category &&
		!draft?.brand &&
		!draft?.material &&
		!draft?.shape &&
		(draft?.tags ?? []).length === 0 &&
		(draft?.aliases ?? []).length === 0 &&
		!draft?.attributes
	);
}

function fillEmptyAttributes(current, draft) {
	const out = {};
	for (const [key, value] of Object.entries(draft)) {
		if (value === null || value === undefined || value === "") continue;
		const existing = current[key];
		const isEmpty =
			existing === undefined ||
			existing === null ||
			existing === "" ||
			(Array.isArray(existing) && existing.length === 0);
		if (isEmpty) out[key] = value;
	}
	return out;
}

function structuredAttributes(attrs) {
	const out = {};
	for (const [key, value] of Object.entries(attrs ?? {})) {
		if (value === undefined || value === null) continue;
		if (typeof value === "string") {
			if (value.trim()) out[key] = value.trim();
			continue;
		}
		if (Array.isArray(value)) {
			if (value.length > 0) out[key] = value;
			continue;
		}
		if (typeof value === "number") {
			if (value !== 0) out[key] = value;
			continue;
		}
		if (typeof value === "boolean") {
			out[key] = value;
			continue;
		}
	}
	return Object.keys(out).length > 0 ? out : null;
}

function ProductDialog({ product, currency, onClose, onSaved, notify, createProduct, updateProduct }) {
	const imageInputRef = useRef(null);
	const [saving, setSaving] = useState(false);
	const [uploadingImage, setUploadingImage] = useState(false);
	const [generating, setGenerating] = useState(false);
	const [form, setForm] = useState({
		name: product?.name ?? "",
		description: product?.description ?? "",
		price: product?.price ?? 0,
		compareAtPrice: product?.compareAtPrice ?? 0,
		cost: product?.cost ?? 0,
		isNegotiable: product?.isNegotiable ?? false,
		minPrice: product?.minPrice ?? 0,
		maxPrice: product?.maxPrice ?? 0,
		currency: product?.currency ?? currency ?? "GHS",
		sku: product?.sku ?? "",
		category: product?.category ?? "Fashion",
		imageUrl: product?.imageUrl ?? "",
		tags: (product?.tags ?? []).join(", "),
		stock: product?.stock ?? 0,
		isActive: product?.isActive ?? true,
		attributes: product?.attributes ?? {},
	});

	const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

	const uploadImage = async (file) => {
		const MAX = 10 * 1024 * 1024;
		if (!file.type.startsWith("image/")) {
			notify("error", "Please choose an image file (JPEG, PNG, WebP or GIF)");
			return;
		}
		if (file.size > MAX) {
			notify("error", "File is too large (max 10 MB)");
			return;
		}
		setUploadingImage(true);
		try {
			const url = await uploadProductImage(file);
			if (!url) throw new Error("Upload failed");
			set("imageUrl", url);
			notify("success", "Image uploaded");
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Upload failed");
		} finally {
			setUploadingImage(false);
		}
	};

	const applyDraft = (draft) => {
		setForm((f) => ({
			...f,
			description: f.description.trim() ? f.description : draft.description ?? "",
			category:
				draft.category && PRODUCT_CATEGORIES.includes(draft.category)
					? draft.category
					: f.category,
			tags: f.tags.trim() ? f.tags : (draft.tags ?? []).join(", "),
			attributes: {
				...(f.attributes ?? {}),
				...fillEmptyAttributes(f.attributes ?? {}, draft.attributes ?? {}),
			},
		}));
	};

	const autoFill = async () => {
		if (!form.name.trim()) return;
		setGenerating(true);
		try {
			const draft = await api.ai.enrichProduct({
				name: form.name.trim(),
				description: form.description.trim() ? form.description.trim() : null,
				category: form.category || null,
			});
			if (isEmptyEnrichment(draft)) {
				notify(
					"warning",
					"The AI couldn't generate details right now — this is usually a provider credits/availability issue. Try again later or fill the fields manually."
				);
				return;
			}
			applyDraft(draft);
			notify("success", "AI draft applied — review and edit anything, then save");
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Couldn't auto-fill details");
		} finally {
			setGenerating(false);
		}
	};

	const handleSave = async () => {
		if (!form.name.trim()) {
			notify("error", "A product name is required");
			return;
		}
		const price = Number(form.price) || 0;
		const minPrice = form.isNegotiable && Number(form.minPrice) > 0 ? Number(form.minPrice) : null;
		const maxPrice = form.isNegotiable && Number(form.maxPrice) > 0 ? Number(form.maxPrice) : null;
		if (form.isNegotiable) {
			if (minPrice == null || minPrice > price) {
				notify("error", "A negotiable product needs a minimum price between 0 and the list price");
				return;
			}
			if (maxPrice != null && (maxPrice < minPrice || maxPrice > price)) {
				notify("error", "Maximum must be between the minimum and the list price");
				return;
			}
		}

		const imageUrl = form.imageUrl.trim() ? form.imageUrl.trim() : null;
		const payload = {
			name: form.name.trim(),
			description: form.description,
			price,
			compareAtPrice: Number(form.compareAtPrice) > 0 ? Number(form.compareAtPrice) : null,
			cost: Number(form.cost) > 0 ? Number(form.cost) : null,
			isNegotiable: form.isNegotiable,
			minPrice,
			maxPrice,
			currency: form.currency || currency || "GHS",
			sku: form.sku.trim() || null,
			category: form.category,
			image: imageUrl,
			imageUrl,
			stock: Number(form.stock) || 0,
			isActive: form.isActive,
			status: form.isActive ? "In stock" : "Inactive",
			tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
			sizes: Array.isArray(form.attributes?.sizes)
				? form.attributes.sizes
				: product?.sizes ?? [],
			colors: Array.isArray(form.attributes?.colours)
				? form.attributes.colours
				: Array.isArray(form.attributes?.colour)
					? form.attributes.colour
					: product?.colors ?? [],
			attributes: structuredAttributes(form.attributes),
		};

		setSaving(true);
		try {
			if (product) {
				await updateProduct(product.id, payload);
				notify("success", "Product updated");
			} else {
				await createProduct(payload);
				notify("success", "Product created");
			}
			onSaved?.();
			onClose();
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Save failed");
		} finally {
			setSaving(false);
		}
	};

	const attributeFields = PRODUCT_ATTRIBUTE_FIELDS[form.category] ?? [];

	return (
		<Dialog
			open
			title={product ? "Edit product" : "Add product"}
			description="This product will be available for AI answers and orders."
			onClose={onClose}
		>
			<div className="space-y-3">
				<div className="space-y-1.5">
					<Label>Name</Label>
					<Input
						value={form.name}
						onChange={(e) => set("name", e.target.value)}
						placeholder="e.g. Black maxi dress"
					/>
				</div>

				<div className="flex items-start gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="gap-1.5 whitespace-nowrap"
						disabled={!form.name.trim() || generating || saving}
						onClick={autoFill}
						title="Auto-fill the description, category, sizes, colours and tags from the product name"
						aria-label="Auto-fill product details"
					>
						{generating ? (
							<Spinner className="h-4 w-4" />
						) : (
							<Sparkles className="h-4 w-4" />
						)}
						{generating ? "Generating…" : "Auto-fill details"}
					</Button>
					<p className="pt-1.5 text-xs text-muted-foreground">
						Generates description, category, attributes and tags from the name.
						Edit anything before saving.
					</p>
				</div>

				<div className="space-y-1.5">
					<Label>Description</Label>
					<Textarea
						value={form.description}
						onChange={(e) => set("description", e.target.value)}
						rows={2}
						placeholder="What the AI tells customers about this product"
					/>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<div className="space-y-1.5">
						<Label>Price</Label>
						<Input
							type="number"
							min={0}
							value={form.price}
							onChange={(e) => set("price", Number(e.target.value))}
						/>
					</div>
					<div className="space-y-1.5">
						<Label>Compare at</Label>
						<Input
							type="number"
							min={0}
							value={form.compareAtPrice}
							onChange={(e) => set("compareAtPrice", Number(e.target.value))}
						/>
					</div>
					<div className="space-y-1.5">
						<Label>Stock</Label>
						<Input
							type="number"
							min={0}
							value={form.stock}
							onChange={(e) => set("stock", Number(e.target.value))}
						/>
					</div>
				</div>

				<div className="space-y-2 rounded-xl border border-border p-3">
					<label className="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={form.isNegotiable}
							onChange={(e) => set("isNegotiable", e.target.checked)}
							className="h-4 w-4 accent-primary"
						/>
						Negotiable price
						<span className="text-xs text-muted-foreground">
							— let the AI haggle within a range you set below
						</span>
					</label>
					{form.isNegotiable && (
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="space-y-1.5">
								<Label>Minimum ({form.currency})</Label>
								<Input
									type="number"
									min={0.01}
									max={form.price}
									value={form.minPrice}
									onChange={(e) => set("minPrice", Number(e.target.value))}
									placeholder="e.g. 55"
								/>
							</div>
							<div className="space-y-1.5">
								<Label>Maximum ({form.currency})</Label>
								<Input
									type="number"
									min={form.minPrice || 0.01}
									max={form.price}
									value={form.maxPrice}
									onChange={(e) => set("maxPrice", Number(e.target.value))}
									placeholder="e.g. 75"
								/>
							</div>
							<p className="text-xs text-muted-foreground sm:col-span-2">
								The AI will accept offers at or above the minimum and counter
								below it. Leave maximum empty to cap at the list price.
							</p>
						</div>
					)}
				</div>

				<div className="grid grid-cols-2 gap-3">
					<div className="space-y-1.5">
						<Label>Category</Label>
						<Select
							value={form.category}
							onChange={(e) => set("category", e.target.value)}
							options={PRODUCT_CATEGORIES.map((c) => ({ value: c, label: c }))}
							aria-label="Category"
						/>
					</div>
					<div className="space-y-1.5">
						<Label>SKU</Label>
						<Input
							value={form.sku}
							onChange={(e) => set("sku", e.target.value)}
							placeholder="SKU-001"
						/>
					</div>
				</div>

				{attributeFields.length > 0 && (
					<div className="space-y-3 rounded-xl border border-border p-3">
						<div>
							<p className="text-sm font-medium">Category details</p>
							<p className="text-xs text-muted-foreground">
								Structured fields that help the AI answer size, colour and
								material questions accurately.
							</p>
						</div>
						{attributeFields.map((field) => (
							<AttributeField
								key={field.key}
								field={field}
								value={form.attributes?.[field.key]}
								onChange={(value) =>
									set("attributes", { ...(form.attributes ?? {}), [field.key]: value })
								}
							/>
						))}
						<p className="text-xs text-muted-foreground">
							Fill what you know — the AI will use these facts to describe
							the product to customers.
						</p>
					</div>
				)}

				<div className="space-y-1.5">
					<Label>Image</Label>
					<div className="flex items-center gap-3">
						<div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
							<ProductImage src={form.imageUrl} alt="Product preview" />
						</div>
						<div className="flex-1 space-y-1.5">
							<Button
								type="button"
								variant="outline"
								size="sm"
								className="gap-1.5"
								disabled={uploadingImage}
								onClick={() => imageInputRef.current?.click()}
							>
								{uploadingImage ? (
									<Spinner className="h-4 w-4" />
								) : (
									<Upload className="h-4 w-4" />
								)}
								{uploadingImage ? "Uploading…" : "Upload from device"}
							</Button>
							<input
								ref={imageInputRef}
								type="file"
								accept="image/*"
								className="hidden"
								onChange={(e) => {
									const file = e.target.files?.[0];
									if (file) void uploadImage(file);
									e.target.value = "";
								}}
							/>
							<p className="text-xs text-muted-foreground">
								Or paste an image URL below (JPEG, PNG, WebP, GIF · max 10 MB)
							</p>
						</div>
					</div>
				</div>

				<div className="space-y-1.5">
					<Label>Image URL</Label>
					<Input
						value={form.imageUrl}
						onChange={(e) => set("imageUrl", e.target.value)}
						placeholder="https://…/product.jpg"
					/>
				</div>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="space-y-1.5">
						<Label>Tags (comma separated)</Label>
						<Input
							value={form.tags}
							onChange={(e) => set("tags", e.target.value)}
							placeholder="bestseller, new, sale"
						/>
					</div>
					<div className="space-y-1.5">
						<Label>Cost ({form.currency})</Label>
						<Input
							type="number"
							min={0}
							value={form.cost}
							onChange={(e) => set("cost", Number(e.target.value))}
							placeholder="0"
						/>
					</div>
				</div>

				<label className="flex items-center gap-2 text-sm">
					<input
						type="checkbox"
						checked={form.isActive}
						onChange={(e) => set("isActive", e.target.checked)}
						className="h-4 w-4 accent-primary"
					/>
					Active (visible to customers)
				</label>

				<Button
					className="w-full gap-1.5"
					disabled={!form.name.trim() || saving}
					onClick={handleSave}
				>
					{saving ? (
						<Spinner className="h-4 w-4" />
					) : (
						<Save className="h-4 w-4" />
					)}{" "}
					Save product
				</Button>
			</div>
		</Dialog>
	);
}

export default function Products() {
	const {
		products,
		loading,
		error,
		refetch,
		createProduct,
		updateProduct,
		deleteProduct,
		restoreProduct,
	} = useProducts();
	const { settings } = useSettings();
	const currency = settings?.general?.currency || "GHS";

	const [search, setSearch] = useState("");
	const [category, setCategory] = useState("");
	const [archiveView, setArchiveView] = useState("active");
	const [page, setPage] = useState(1);
	const [editing, setEditing] = useState(null);
	const [importing, setImporting] = useState(false);
	const [deleting, setDeleting] = useState(null);
	const [publishing, setPublishing] = useState(null);
	const [marketing, setMarketing] = useState(null);
	const [pendingCreativeId, setPendingCreativeId] = useState(null);
	const [deletePending, setDeletePending] = useState(false);
	const [restorePending, setRestorePending] = useState(null);
	const [toasts, setToasts] = useState([]);
	const toastSeq = useRef(0);

	const notify = (type, message) => {
		const id = ++toastSeq.current;
		setToasts((t) => [...t, { id, type, message }]);
		setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
	};

	const mapped = useMemo(() => products.map(mapProduct), [products]);

	const totalCount = mapped.length;
	const activeCount = mapped.filter((p) => p.isActive).length;
	const lowStock = mapped.filter(
		(p) => p.isActive && p.stock > 0 && p.stock < 10
	).length;
	const outOfStock = mapped.filter(
		(p) => p.isActive && p.stock <= 0
	).length;
	const inventoryValue = mapped.reduce(
		(s, p) => s + Number(p.price || 0) * Number(p.stock || 0),
		0
	);

	const filtered = useMemo(() => {
		const query = search.toLowerCase().trim();
		return mapped.filter((p) => {
			const matchesSearch =
				!query ||
				String(p.name || "").toLowerCase().includes(query) ||
				String(p.category || "").toLowerCase().includes(query) ||
				String(p.sku || "").toLowerCase().includes(query);
			const matchesCategory = !category || p.category === category;
			const matchesArchive =
				archiveView === "all" ||
				(archiveView === "archived" ? p.isArchived : !p.isArchived);
			return matchesSearch && matchesCategory && matchesArchive;
		});
	}, [mapped, search, category, archiveView]);

	const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const safePage = Math.min(page, totalPages);
	const paged = filtered.slice(
		(safePage - 1) * PAGE_SIZE,
		safePage * PAGE_SIZE
	);

	const handleDelete = async () => {
		if (!deleting) return;
		setDeletePending(true);
		try {
			await deleteProduct(deleting.id);
			notify("success", "Product archived");
			setDeleting(null);
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Archive failed");
		} finally {
			setDeletePending(false);
		}
	};

	const handleRestore = async (product) => {
		setRestorePending(product.id);
		try {
			await restoreProduct(product.id);
			notify("success", "Product restored");
		} catch (e) {
			notify("error", e instanceof Error ? e.message : "Restore failed");
		} finally {
			setRestorePending(null);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-bold tracking-tight">Products</h1>
					<p className="text-sm text-muted-foreground">
						Your catalog — used by the AI to answer customers and build orders.
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<Button
						variant="outline"
						className="gap-1.5"
						onClick={() => setImporting(true)}
					>
						<Globe className="h-4 w-4" /> Import from website
					</Button>
					<Button className="gap-1.5" onClick={() => setEditing("new")}>
						<Plus className="h-4 w-4" /> Add product
					</Button>
				</div>
			</div>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<StatCard
					label="Products"
					value={<AnimatedNumber value={totalCount} />}
					icon={Package}
					sub="In catalog"
					delay={0}
				/>
				<StatCard
					label="Active"
					value={<AnimatedNumber value={activeCount} />}
					icon={BadgeCheck}
					sub="Live to customers"
					delay={1}
				/>
				<StatCard
					label="Low stock"
					value={<AnimatedNumber value={lowStock} />}
					icon={AlertTriangle}
					sub={outOfStock > 0 ? `${outOfStock} out of stock` : "Healthy"}
					delay={2}
				/>
				<StatCard
					label="Inventory value"
					value={
						<AnimatedNumber
							value={inventoryValue}
							format={(n) => formatMoney(n, currency)}
						/>
					}
					icon={Layers}
					sub="At retail price"
					delay={3}
				/>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<div className="relative w-56">
					<Search className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
					<Input
						value={search}
						onChange={(e) => {
							setSearch(e.target.value);
							setPage(1);
						}}
						placeholder="Search products..."
						aria-label="Search products"
						className="pl-9"
					/>
				</div>
				<div className="w-44">
					<Select
						value={category}
						onChange={(e) => {
							setCategory(e.target.value);
							setPage(1);
						}}
						options={[
							{ value: "", label: "All categories" },
							...PRODUCT_CATEGORIES.map((c) => ({ value: c, label: c })),
						]}
						aria-label="Filter products by category"
					/>
				</div>
				<div className="w-40">
					<Select
						value={archiveView}
						onChange={(e) => {
							setArchiveView(e.target.value);
							setPage(1);
						}}
						options={[
							{ value: "active", label: "Active catalog" },
							{ value: "archived", label: "Archived" },
							{ value: "all", label: "All products" },
						]}
						aria-label="Filter products by status"
					/>
				</div>
			</div>

			{error && mapped.length === 0 ? (
				<ErrorState
					description="We couldn't load your products. Please try again."
					onRetry={() => refetch?.()}
				/>
			) : loading && mapped.length === 0 ? (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{Array.from({ length: 8 }).map((_, i) => (
						<Card key={i} className="p-4">
							<div className="flex items-start gap-3">
								<Skeleton width={56} height={56} className="rounded-xl" />
								<div className="flex-1 space-y-2">
									<Skeleton variant="text" width="70%" />
									<Skeleton variant="text" width="40%" />
								</div>
							</div>
							<Skeleton variant="text" className="mt-3" />
						</Card>
					))}
				</div>
			) : mapped.length === 0 ? (
				<EmptyState
					icon={Package}
					title="No products yet"
					description="Add your catalog so the AI assistant can answer price and stock questions."
					action={
						<Button className="gap-1.5" onClick={() => setEditing("new")}>
							<Plus className="h-4 w-4" /> Add product
						</Button>
					}
				/>
			) : filtered.length === 0 ? (
				<EmptyState
					icon={Search}
					title="No matching products"
							description="Try a different search term or clear the filters."
							action={
								<Button
									variant="outline"
									onClick={() => {
										setSearch("");
										setCategory("");
										setArchiveView("active");
									}}
								>
									Clear filters
								</Button>
							}
				/>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{paged.map((p) => (
						<Card key={p.id} className="p-4">
							<div className="flex items-start gap-3">
								<div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
									<ProductImage src={p.imageUrl} alt={p.name} />
								</div>
								<div className="min-w-0 flex-1">
									<div className="flex items-start justify-between gap-1">
										<p className="truncate text-sm font-semibold">{p.name}</p>
										<Badge
											variant={
												p.isArchived ? "muted" : p.isActive ? "success" : "muted"
											}
										>
											{p.isArchived ? "Archived" : p.isActive ? "Active" : "Draft"}
										</Badge>
									</div>
									<p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
										{formatMoney(p.price, p.currency)}
										{p.compareAtPrice != null &&
											p.compareAtPrice > p.price && (
												<span className="rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-bold text-success">
													-
													{Math.round(
														(1 - p.price / p.compareAtPrice) * 100
													)}
													%
												</span>
											)}
									</p>
									{p.compareAtPrice != null && p.compareAtPrice > p.price && (
										<p className="text-xs text-muted-foreground line-through">
											{formatMoney(p.compareAtPrice, p.currency)}
										</p>
									)}
									{p.isNegotiable &&
										(p.minPrice != null || p.maxPrice != null) && (
											<span
												className="mt-1 inline-flex items-center gap-1 self-start rounded-full bg-warning/15 px-1.5 py-px text-[10px] font-medium leading-4 text-warning"
												title="Negotiable"
											>
												<Handshake className="h-3 w-3" />
												{p.minPrice != null && p.maxPrice != null
													? formatMoney(p.maxPrice)
													: p.minPrice != null
														? `from ${formatMoney(p.minPrice)}`
														: `up to ${formatMoney(p.maxPrice)}`}
											</span>
										)}
								</div>
							</div>
							<div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
								<span>{p.category ?? "Uncategorized"}</span>
								<span
									className={cn(
										"font-medium",
										p.stock <= 0
											? "text-destructive"
											: p.stock < 10
												? "text-warning"
												: "text-success"
									)}
								>
									{p.stock} in stock
								</span>
							</div>
							<div className="mt-3 flex gap-2 border-t border-border pt-3">
								{p.isArchived ? (
									<Button
										variant="outline"
										size="sm"
										className="flex-1 gap-1.5"
										disabled={restorePending === p.id}
										onClick={() => handleRestore(p)}
									>
										{restorePending === p.id ? (
											<Spinner className="h-3.5 w-3.5" />
										) : (
											<RotateCcw className="h-3.5 w-3.5" />
										)}
										Restore
									</Button>
								) : (
									<>
										<Button
											variant="outline"
											size="sm"
											className="flex-1 gap-1.5"
											onClick={() => setEditing(p)}
										>
											<Pencil className="h-3.5 w-3.5" /> Edit
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="gap-1.5"
											title="Create marketing content"
											aria-label={`Create marketing content for ${p.name}`}
											onClick={() => setMarketing(p)}
										>
											<Sparkles className="h-3.5 w-3.5" />
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="gap-1.5"
											title="Publish to your social channels"
											aria-label={`Publish ${p.name} to social channels`}
											onClick={() => {
												setPendingCreativeId(null);
												setPublishing(p);
											}}
										>
											<Send className="h-3.5 w-3.5" />
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="gap-1.5 text-destructive"
											title="Archive"
											aria-label={`Archive ${p.name}`}
											onClick={() => setDeleting(p)}
										>
											<Trash2 className="h-3.5 w-3.5" />
										</Button>
									</>
								)}
							</div>
						</Card>
					))}
				</div>
			)}

			{mapped.length > 0 && (
				<Pagination
					page={safePage}
					totalPages={totalPages}
					total={filtered.length}
					onPageChange={setPage}
				/>
			)}

			{importing && (
				<ImportProductsDialog
					notify={notify}
					onClose={() => setImporting(false)}
					onImported={() => refetch?.()}
				/>
			)}

			{editing && (
				<ProductDialog
					product={editing === "new" ? null : editing}
					currency={currency}
					onClose={() => setEditing(null)}
					onSaved={() => refetch?.()}
					notify={notify}
					createProduct={createProduct}
					updateProduct={updateProduct}
				/>
			)}

			{publishing && (
				<PublishDialog
					product={publishing}
					notify={notify}
					initialCreativeId={pendingCreativeId}
					onClose={() => {
						setPublishing(null);
						setPendingCreativeId(null);
					}}
				/>
			)}

			{marketing && (
				<MarketingStudio
					product={marketing}
					notify={notify}
					onClose={() => setMarketing(null)}
					onUseInPost={(creative) => {
						const chosen = marketing;
						setPendingCreativeId(creative.id);
						setMarketing(null);
						setPublishing(chosen);
					}}
				/>
			)}

			{deleting && (
				<ConfirmDialog
					title={`Archive ${deleting.name}?`}
					description="The product is hidden from your storefront and AI answers. Existing orders keep their history, and you can restore it later from Archived."
					confirmLabel="Archive product"
					pending={deletePending}
					onConfirm={handleDelete}
					onClose={() => setDeleting(null)}
				/>
			)}

			<div className="pointer-events-none fixed right-4 top-4 z-[120] flex w-full max-w-xs flex-col gap-2">
				{toasts.map((t) => (
					<div
						key={t.id}
						className={cn(
							"pointer-events-auto flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg",
							t.type === "error"
								? "border-destructive/30 bg-card text-destructive"
								: t.type === "warning"
									? "border-warning/30 bg-card text-warning"
									: "border-success/30 bg-card text-success"
						)}
					>
						{t.type === "error" ? (
							<AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
						) : t.type === "warning" ? (
							<AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
						) : (
							<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
						)}
						<span className="text-foreground">{t.message}</span>
					</div>
				))}
			</div>
		</div>
	);
}
