import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Send,
  CalendarClock,
  Ban,
  Trash2,
  Eye,
  Users,
  Megaphone,
  Pencil,
  Video,
  ImagePlus,
  Lock,
} from "lucide-react";
import { PageHeader } from "../Components/ui/PageHeader";
import { Badge } from "../Components/ui/Badge";
import { Button } from "../Components/ui/Button";
import { Input } from "../Components/ui/Input";
import { Label } from "../Components/ui/Label";
import { Textarea } from "../Components/ui/Textarea";
import { Card } from "../Components/ui/Card";
import { Select } from "../Components/ui/Select";
import { Dialog } from "../Components/ui/Dialog";
import { StatCard } from "../Components/ui/StatCard";
import { AnimatedNumber } from "../Components/ui/AnimatedNumber";
import { SocialIcon } from "../Components/ui/SocialIcon";
import { EmptyState } from "../Components/ui/EmptyState";
import { ConfirmDialog } from "../Components/ui/ConfirmDialog";
import { useConfirm } from "../Components/ui/useConfirm";
import { toast } from "../Components/ui/toastStore";
import { useLocalCollection } from "../hooks/useLocalCollection";
import { api } from "../service/api";
import { formatDateTime, formatNumber } from "../utils/format";
import { isShowcaseAccount } from "../utils/workspace";

const nowMs = () => Date.now();

const CHANNEL_LABELS = {
 whatsapp: "WhatsApp Business",
 instagram: "Instagram",
 facebook: "Facebook Page",
 telegram: "Telegram",
 website: "Website chat",
 email: "Email",
 sms: "SMS",
};
const BULK_CHANNELS = new Set(["email", "sms"]);

const SEGMENT_LABELS = {
 all: "All customers",
 new: "New (no orders yet)",
 returning: "Returning (1+ orders)",
 loyal: "Loyal (3+ orders)",
 vip: "VIP customers",
 high_value: "High value (spent ≥ GHS 1,000)",
};

const SEGMENT_OPTIONS = Object.keys(SEGMENT_LABELS).map((s) => ({ value: s, label: SEGMENT_LABELS[s] }));
const CHANNEL_OPTIONS = Object.keys(CHANNEL_LABELS).map((c) => ({ value: c, label: CHANNEL_LABELS[c] }));

const PROMO_TYPES = [
 { value: "black_friday", label: "Black Friday", code: "BLACKFRIDAY", blurb: "Black Friday is here! 🎉 Grab your favourites before the deals disappear." },
 { value: "bogo", label: "Buy one, get one free", code: "BOGO", blurb: "Buy one, get one FREE! Order two of your favourites and pay for one." },
 { value: "ramadan", label: "Ramadan", code: "RAMADAN", blurb: "Ramadan Mubarak! 🌙 Treat yourself this Ramadan with something special from our store." },
 { value: "christmas", label: "Christmas", code: "XMAS", blurb: "Christmas is here! 🎄 Give something special, or spoil yourself." },
 { value: "flash_sale", label: "Flash sale", code: "FLASH", blurb: "Flash sale! ⚡ Grab it before it goes." },
 { value: "clearance", label: "Clearance", code: "CLEARANCE", blurb: "Clearance sale! Final reductions on selected items." },
 { value: "other", label: "Other promotion", code: "", blurb: "" },
];

const STATUS_BADGE = {
 DRAFT: { label: "Draft", variant: "muted" },
 SCHEDULED: { label: "Scheduled", variant: "warning" },
 SENDING: { label: "Sending…", variant: "default" },
 SENT: { label: "Sent", variant: "success" },
 PARTIAL: { label: "Partial", variant: "warning" },
 CANCELLED: { label: "Cancelled", variant: "muted" },
 FAILED: { label: "Failed", variant: "error" },
};

const EDITABLE = new Set(["DRAFT", "SCHEDULED", "FAILED", "PARTIAL"]);
const CANCELABLE = new Set(["DRAFT", "SCHEDULED", "SENDING"]);
const DELETABLE = new Set(["DRAFT", "SCHEDULED", "CANCELLED", "FAILED"]);

const DAY = 24 * 60 * 60 * 1000;

function campaignCreativeLabel(creative) {
 if (creative.mediaType === "video/mp4") return "15s video";
 if (creative.kind === "carousel") return `Carousel ${Number(creative.index ?? 0) + 1}`;
 return "Image";
}

function seedCampaigns() {
 const now = Date.now();
 return [
  {
   id: "cmp-black-friday",
   name: "Black Friday Blowout",
   channel: "whatsapp",
   segment: "all",
   status: "SENT",
   content: "Black Friday is here! 🎉 Grab your favourites before the deals disappear.",
   offer: "30% off everything",
   code: "BLACKFRIDAY",
   recipientCount: 1240,
   sentCount: 1204,
   failedCount: 36,
   createdAt: now - 9 * DAY,
   sentAt: now - 8 * DAY,
  },
  {
   id: "cmp-restock",
   name: "New arrivals restock",
   channel: "instagram",
   segment: "returning",
   status: "SCHEDULED",
   content: "Fresh drop just landed 👗 Be the first to shop the new arrivals this weekend.",
   offer: "Free delivery over GHS 200",
   code: "",
   recipientCount: 430,
   sentCount: 0,
   failedCount: 0,
   createdAt: now - 2 * DAY,
   scheduledAt: now + 3 * DAY,
  },
  {
   id: "cmp-vip",
   name: "VIP early access",
   channel: "whatsapp",
   segment: "vip",
   status: "PARTIAL",
   content: "Because you shop with us, here is early access before it goes public. Use code VIP20.",
   offer: "20% off, early access",
   code: "VIP20",
   recipientCount: 86,
   sentCount: 74,
   failedCount: 12,
   createdAt: now - 5 * DAY,
   sentAt: now - 4 * DAY,
  },
  {
   id: "cmp-draft",
   name: "Valentine's preview",
   channel: "telegram",
   segment: "loyal",
   status: "DRAFT",
   content: "",
   offer: "",
   code: "",
   recipientCount: 0,
   sentCount: 0,
   failedCount: 0,
   createdAt: now - 1 * DAY,
  },
 ];
}

export default function Campaigns() {
 const showcase = isShowcaseAccount();
 const local = useLocalCollection("campaigns", seedCampaigns);
 const [remoteCampaigns, setRemoteCampaigns] = useState([]);
 const campaigns = showcase ? local.items : remoteCampaigns;
 const [createOpen, setCreateOpen] = useState(false);
 const [editing, setEditing] = useState(null);
 const [viewing, setViewing] = useState(null);
 const [publishingId, setPublishingId] = useState(null);
 const [campaignsEnabled, setCampaignsEnabled] = useState(null);
 const [loading, setLoading] = useState(!showcase);
 const [loadError, setLoadError] = useState(null);
 const [reloadKey, setReloadKey] = useState(0);
 const confirm = useConfirm();
 const navigate = useNavigate();

 useEffect(() => {
  let active = true;
  api.marketing
   .options()
   .then((options) => {
    if (active) setCampaignsEnabled(options?.capabilities?.campaigns !== false);
   })
   .catch((error) => {
    if (!active) return;
    setCampaignsEnabled(false);
    toast.error(error.message || "Could not check your campaign plan.");
   });
  return () => {
   active = false;
  };
 }, []);

 useEffect(() => {
  if (showcase) return undefined;
  let active = true;
  api.campaigns
   .list()
   .then((rows) => {
    if (active) setRemoteCampaigns(Array.isArray(rows) ? rows : []);
   })
   .catch((error) => {
    if (active) setLoadError(error);
   })
   .finally(() => {
    if (active) setLoading(false);
   });
  return () => {
   active = false;
  };
 }, [showcase, reloadKey]);

 const totals = campaigns.reduce(
  (acc, c) => ({
   recipients: acc.recipients + (c.recipientCount || 0),
   sent: acc.sent + (c.sentCount || 0),
   scheduled: acc.scheduled + (c.status === "SCHEDULED" ? 1 : 0),
   active: acc.active + (c.status === "SENDING" ? 1 : 0),
  }),
  { recipients: 0, sent: 0, scheduled: 0, active: 0 }
 );

 const createCampaign = async (payload) => {
  if (showcase) {
   local.add({ sentCount: 0, failedCount: 0, createdAt: nowMs(), ...payload });
   toast.success("Campaign created");
   return;
  }
  const row = await api.campaigns.create(payload);
  setRemoteCampaigns((rows) => [row, ...rows]);
  toast.success("Campaign created");
 };

 const saveCampaign = async (campaign, payload) => {
  if (showcase) {
   local.update(campaign.id, payload);
   toast.success("Campaign updated");
   return;
  }
  const row = await api.campaigns.update(campaign.id, payload);
  setRemoteCampaigns((rows) => rows.map((item) => (item.id === row.id ? row : item)));
  toast.success("Campaign updated");
 };

 const publishCampaign = async (campaign) => {
  if (showcase) {
   local.update(campaign.id, {
    status: "SENT",
    sentCount: 1,
    failedCount: 0,
    sentAt: nowMs(),
    error: null,
   });
   toast.success("Demo campaign marked as sent");
   return;
  }
  setPublishingId(campaign.id);
  try {
   const row = await api.campaigns.publish(campaign.id);
   setRemoteCampaigns((rows) => rows.map((item) => (item.id === row.id ? row : item)));
   if (BULK_CHANNELS.has(campaign.channel)) {
    const sent = Number(row?.sentCount) || 0;
    const failed = Number(row?.failedCount) || 0;
    toast.success(
      failed
        ? `Campaign sent to ${formatNumber(sent)} customers; ${formatNumber(failed)} failed.`
        : `Campaign sent to ${formatNumber(sent)} customers.`,
    );
   } else {
    toast.success(`Campaign published to ${CHANNEL_LABELS[campaign.channel] ?? campaign.channel}`);
   }
  } catch (error) {
   toast.error(error.message || "Campaign publishing failed");
   try {
    setRemoteCampaigns(await api.campaigns.list());
   } catch {
    // The error toast already explains the failure; keep the last list.
   }
  } finally {
   setPublishingId(null);
  }
 };

 const cancel = async (campaign) => {
  if (showcase) {
   local.update(campaign.id, { status: "CANCELLED" });
   toast.success("Campaign cancelled");
   return;
  }
  try {
   const row = await api.campaigns.cancel(campaign.id);
   setRemoteCampaigns((rows) => rows.map((item) => (item.id === row.id ? row : item)));
   toast.success("Campaign cancelled");
  } catch (error) {
   toast.error(error.message || "Could not cancel this campaign.");
  }
 };

  const deleteCampaign = (campaign) => {
   confirm.ask({
    title: `Delete "${campaign.name}"?`,
    description: "This removes the campaign from your list. It cannot be undone.",
    confirmLabel: "Delete campaign",
    onConfirm: async () => {
     try {
      if (showcase) {
       local.remove(campaign.id);
      } else {
       await api.campaigns.remove(campaign.id);
       setRemoteCampaigns((rows) => rows.filter((item) => item.id !== campaign.id));
      }
      toast.success("Campaign deleted");
     } catch (error) {
      toast.error(error.message || "Could not delete this campaign.");
     }
    },
   });
  };

  if (campaignsEnabled === null) {
   return (
    <div className="space-y-6">
     <PageHeader title="Campaigns" description="Broadcast promotions to customer segments across every channel." />
     <Card className="p-8 text-center text-sm text-muted-foreground" role="status">
      Checking your campaign plan...
     </Card>
    </div>
   );
  }

  if (campaignsEnabled === false) {
   return (
    <div className="space-y-6">
     <PageHeader title="Campaigns" description="Broadcast promotions to customer segments across every channel." />
     <Card className="p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
       <Lock className="h-5 w-5" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-foreground">Campaigns start on Starter</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
       Free includes product images for Facebook and your other channels. Upgrade to Starter for image-only
       campaigns, or Growth for campaigns with 15s video ads.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
       <Button onClick={() => navigate("/billing")}>See plans</Button>
       <Button variant="outline" onClick={() => navigate("/products")}>
        Post an image
       </Button>
      </div>
     </Card>
    </div>
   );
  }

  return (
  <div className="space-y-6">
   <PageHeader title="Campaigns" description="Broadcast promotions to customer segments across every channel.">
    <Button className="gap-1.5" onClick={() => setCreateOpen(true)} disabled={loading || Boolean(loadError)}>
     <Plus className="h-4 w-4" /> New campaign
    </Button>
   </PageHeader>

   {loading ? (
    <Card className="p-4 text-sm text-muted-foreground" role="status">
     Loading campaigns...
    </Card>
   ) : null}
   {loadError ? (
    <Card className="space-y-3 border-destructive/30 p-4" role="alert">
     <p className="text-sm text-destructive">
      Could not load campaigns: {loadError.message || "Unknown error"}
     </p>
     <Button
      variant="outline"
      size="sm"
      onClick={() => {
       setLoadError(null);
       setLoading(true);
       setReloadKey((key) => key + 1);
      }}
     >
      Try again
     </Button>
    </Card>
   ) : null}

   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard label="Recipients targeted" value={<AnimatedNumber value={totals.recipients} format={(n) => formatNumber(n)} />} icon={Users} sub="Across all campaigns" delay={0} />
    <StatCard label="Messages sent" value={<AnimatedNumber value={totals.sent} format={(n) => formatNumber(n)} />} icon={Send} sub="Delivered so far" delay={1} />
    <StatCard label="Scheduled" value={<AnimatedNumber value={totals.scheduled} />} icon={CalendarClock} sub="Queued up" delay={2} />
    <StatCard label="Campaigns" value={<AnimatedNumber value={campaigns.length} />} icon={Megaphone} sub={`${totals.active} sending now`} delay={3} />
   </div>

   {campaigns.length === 0 ? (
    <EmptyState
     icon={Megaphone}
     title="No campaigns yet"
     description="Create your first broadcast to send promotions to a customer segment."
     action={
      <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
       <Plus className="h-4 w-4" /> New campaign
      </Button>
     }
    />
   ) : (
    <Card>
     <div className="border-b border-border px-5 py-4">
      <h2 className="font-semibold">All campaigns</h2>
     </div>
     <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
       <thead>
        <tr className="border-b border-border/60 text-[11px] uppercase tracking-wide text-muted-foreground">
         <th className="px-5 py-3 font-semibold">Campaign</th>
         <th className="px-5 py-3 font-semibold">Status</th>
         <th className="px-5 py-3 font-semibold">Recipients</th>
         <th className="px-5 py-3 font-semibold">Sent</th>
         <th className="px-5 py-3 font-semibold">Failed</th>
         <th className="px-5 py-3 font-semibold">When</th>
         <th className="px-5 py-3 text-right font-semibold">Actions</th>
        </tr>
       </thead>
       <tbody>
        {campaigns.map((c) => {
         const meta = STATUS_BADGE[c.status] ?? STATUS_BADGE.DRAFT;
         return (
          <tr key={c.id} className="border-b border-border/40 transition-colors hover:bg-muted/40">
           <td className="px-5 py-3.5">
            <div className="flex items-center gap-2">
             <SocialIcon name={c.channel} size={16} />
             <div className="min-w-0">
              <p className="font-semibold text-foreground">{c.name}</p>
               <p className="mt-0.5 text-xs text-muted-foreground">
                {CHANNEL_LABELS[c.channel] ?? c.channel} · {SEGMENT_LABELS[c.segment] ?? "All customers"}
                {c.mediaType ? ` · ${c.mediaType === "video/mp4" ? "Video" : c.mediaType === "text" ? "Text" : "Image"}` : ""}
               </p>
             </div>
            </div>
           </td>
           <td className="px-5 py-3.5">
            <Badge variant={meta.variant}>{meta.label}</Badge>
           </td>
           <td className="px-5 py-3.5 text-muted-foreground">{formatNumber(c.recipientCount)}</td>
           <td className="px-5 py-3.5 text-muted-foreground">{formatNumber(c.sentCount)}</td>
           <td className="px-5 py-3.5">
            {c.failedCount > 0 ? (
             <span className="text-destructive">{formatNumber(c.failedCount)}</span>
            ) : (
             <span className="text-muted-foreground">—</span>
            )}
           </td>
           <td className="px-5 py-3.5 text-xs text-muted-foreground">
            {c.status === "SCHEDULED" && c.scheduledAt
             ? `Scheduled ${formatDateTime(c.scheduledAt)}`
             : c.sentAt
               ? `Sent ${formatDateTime(c.sentAt)}`
               : `Created ${formatDateTime(c.createdAt)}`}
           </td>
           <td className="px-5 py-3.5">
            <div className="flex items-center justify-end gap-1.5">
             <Button variant="ghost" size="sm" title="View details" aria-label={`View details for ${c.name}`} onClick={() => setViewing(c)}>
              <Eye className="h-4 w-4" />
             </Button>
             {EDITABLE.has(c.status) && (
              <Button variant="ghost" size="sm" title="Edit" aria-label={`Edit campaign ${c.name}`} onClick={() => setEditing(c)}>
               <Pencil className="h-4 w-4" />
              </Button>
             )}
             {EDITABLE.has(c.status) && (
              <Button
               variant="outline"
               size="sm"
               className="gap-1"
               loading={publishingId === c.id}
               disabled={!!publishingId || !c.productId}
               title={
                !c.productId
                 ? "Edit this campaign and choose a product first"
                 : `Publish to ${CHANNEL_LABELS[c.channel] ?? c.channel}`
               }
               onClick={() => publishCampaign(c)}
              >
               <Send className="h-3.5 w-3.5" /> Publish
              </Button>
             )}
             {CANCELABLE.has(c.status) && (
              <Button variant="ghost" size="sm" title="Cancel" aria-label={`Cancel campaign ${c.name}`} onClick={() => cancel(c)}>
               <Ban className="h-4 w-4" />
              </Button>
             )}
             {DELETABLE.has(c.status) && (
              <Button
               variant="ghost"
               size="sm"
               className="text-destructive"
               title="Delete"
               aria-label={`Delete ${c.name}`}
               onClick={() => deleteCampaign(c)}
              >
               <Trash2 className="h-4 w-4" />
              </Button>
             )}
            </div>
           </td>
          </tr>
         );
        })}
       </tbody>
      </table>
     </div>
    </Card>
   )}

   <CampaignFormDialog
    key={editing?.id ?? "new"}
    open={createOpen || Boolean(editing)}
    initial={editing}
    showcase={showcase}
    onClose={() => {
     setCreateOpen(false);
     setEditing(null);
    }}
    onSave={(payload) =>
     editing ? saveCampaign(editing, payload) : createCampaign(payload)
    }
   />
   <CampaignDetailDialog campaign={viewing} onClose={() => setViewing(null)} />
   <ConfirmDialog {...confirm.props} />
  </div>
 );
}

function CampaignFormDialog({ open, initial, showcase, onClose, onSave }) {
 const [name, setName] = useState(initial?.name ?? "");
 const [channel, setChannel] = useState(initial?.channel ?? "facebook");
 const [segment, setSegment] = useState(initial?.segment ?? "all");
 const [content, setContent] = useState(initial?.content ?? "");
 const [offer, setOffer] = useState(initial?.offer ?? "");
 const [code, setCode] = useState(initial?.code ?? "");
 const [promoKind, setPromoKind] = useState("other");
 const [windowOn, setWindowOn] = useState(initial?.status === "SCHEDULED");
 const [startsAt, setStartsAt] = useState("");
 const [recipientCount, setRecipientCount] = useState(initial?.recipientCount ?? 0);
 const [recipientLimit, setRecipientLimit] = useState(500);
 const [touchedMessage, setTouchedMessage] = useState(Boolean(initial));
 const [products, setProducts] = useState([]);
 const [productId, setProductId] = useState(initial?.productId ?? "");
 const [creativeId, setCreativeId] = useState(initial?.creativeId ?? "");
 const [creatives, setCreatives] = useState([]);
 const [capabilities, setCapabilities] = useState({ images: true, video: false });
 const [pending, setPending] = useState(false);
 const isFacebook = channel === "facebook";
 const isBulk = BULK_CHANNELS.has(channel);
 const isSms = channel === "sms";
 const messageLimit = isSms ? 1000 : 10000;

 useEffect(() => {
  if (!open) return undefined;
  let active = true;
  Promise.all([api.products.list(), api.marketing.options()])
   .then(([productList, options]) => {
    if (!active) return;
    setProducts(Array.isArray(productList) ? productList : []);
    setCapabilities({ images: true, video: false, ...(options?.capabilities || {}) });
   })
   .catch(() => {
    if (active) toast.error("Could not load products for Facebook publishing");
   });
  return () => {
   active = false;
  };
 }, [open]);

 useEffect(() => {
  if (!open || !isBulk || showcase) return undefined;
  let active = true;
  api.campaigns
   .recipients(channel, segment)
   .then((result) => {
    if (!active) return;
    setRecipientCount(Number(result?.recipientCount) || 0);
    if (Number(result?.limit) > 0) setRecipientLimit(Number(result.limit));
   })
   .catch(() => {
    if (active) setRecipientCount(0);
   });
  return () => {
   active = false;
  };
 }, [open, isBulk, channel, segment, showcase]);

 useEffect(() => {
  if (!open || !productId || isBulk) return undefined;
  let active = true;
  api.marketing
   .list(productId)
   .then((result) => {
    if (!active) return;
    const approved = (result?.creatives || []).filter((creative) => creative.status === "APPROVED");
    setCreatives(approved);
    setCreativeId((current) => (approved.some((creative) => creative.id === current) ? current : ""));
   })
   .catch(() => {
    if (active) toast.error("Could not load approved marketing creatives");
   });
  return () => {
   active = false;
  };
 }, [open, productId, isBulk]);

 const windowError =
  windowOn && startsAt && new Date(startsAt).getTime() < nowMs() - 60_000 ? "Pick a time in the future." : null;

 const pickPromo = (kind) => {
  setPromoKind(kind);
  const t = PROMO_TYPES.find((p) => p.value === kind);
  if (touchedMessage) return;
  if (!t?.blurb) return;
  setContent(t.blurb);
  if (!code && t.code) setCode(t.code);
  if (!name) setName(t.label);
 };

 const selectedProduct = products.find((product) => product.id === productId) || null;
 const productHasImage = Boolean(
  selectedProduct?.imageUrl || selectedProduct?.image || selectedProduct?.image_url,
 );
 const selectedCreative = creatives.find((creative) => creative.id === creativeId) || null;
 const selectedVideo = !isBulk && selectedCreative?.mediaType === "video/mp4";
 const videoBlocked = selectedVideo && !capabilities.video;
 const videoChannelBlocked = selectedVideo && !isFacebook;
 const bulkAudienceError =
  isBulk && windowOn && Number(recipientCount) <= 0
   ? "No customers in this audience have a usable email address or phone number yet."
   : isBulk && windowOn && Number(recipientCount) > recipientLimit
    ? `This audience has ${formatNumber(recipientCount)} recipients; the limit is ${formatNumber(recipientLimit)}.`
    : null;
 const canCreate =
  name.trim() &&
  content.trim() &&
  (!windowOn || startsAt) &&
  !windowError &&
  !bulkAudienceError &&
  Boolean(productId) &&
  !videoBlocked &&
  !videoChannelBlocked;
 const creativeOptions = [
  { value: "", label: productHasImage ? "Original product image" : "Text only (no product image)" },
  ...creatives
   .filter(
    (creative) =>
     creative.id === creativeId ||
     (creative.mediaType !== "video/mp4" ? true : capabilities.video && isFacebook),
   )
   .map((creative) => ({
    value: creative.id,
    label: `${campaignCreativeLabel(creative)}${creative.mediaType === "video/mp4" ? " (Growth+)" : ""}`,
   })),
 ];

 const submit = async () => {
  const status = windowOn && startsAt ? "SCHEDULED" : "DRAFT";
  setPending(true);
  try {
   await onSave({
    name: name.trim(),
    channel,
    segment,
    content,
    offer,
    code: code.trim().toUpperCase(),
    status,
    recipientCount: Number(recipientCount) || 0,
    scheduledAt: status === "SCHEDULED" ? new Date(startsAt).getTime() : undefined,
    productId,
    creativeId: isBulk ? undefined : creativeId || undefined,
    mediaType: isBulk ? "text" : selectedCreative?.mediaType || "image",
   });
   onClose();
  } catch (error) {
   toast.error(error.message || "Could not save this campaign.");
  } finally {
   setPending(false);
  }
 };

 return (
  <Dialog
   open={open}
   onClose={onClose}
   title={initial ? "Edit campaign" : "New campaign"}
   description={initial ? "Update the broadcast for this customer segment." : "Compose a broadcast for a customer segment."}
  >
   <div className="space-y-4">
    <div className="space-y-1.5">
     <Label>Promotion</Label>
     <Select value={promoKind} onChange={(e) => pickPromo(e.target.value)} options={PROMO_TYPES.map((p) => ({ value: p.value, label: p.label }))} />
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
     <div className="space-y-1.5">
      <Label htmlFor="campaign-offer">Offer</Label>
      <Input id="campaign-offer" value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="e.g. 20% off everything" maxLength={160} />
     </div>
     <div className="space-y-1.5">
      <Label htmlFor="campaign-code">Discount code</Label>
      <Input id="campaign-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. RAMADAN20" maxLength={40} />
     </div>
    </div>

    <div className="space-y-1.5">
     <Label htmlFor="campaign-name">Campaign name</Label>
     <Input id="campaign-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mid-Year Sale" maxLength={200} />
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
     <div className="space-y-1.5">
      <Label>Channel</Label>
      <Select
       value={channel}
       onChange={(e) => {
        const next = e.target.value;
        setChannel(next);
        if (BULK_CHANNELS.has(next)) setCreativeId("");
       }}
       options={CHANNEL_OPTIONS}
      />
      <p className="text-xs text-muted-foreground">
       {isBulk
        ? "Sends from the email or SMS provider you connected in Settings -> Channels."
        : "Publishes through the channel you connected in Settings -> Channels."}
      </p>
     </div>
     <div className="space-y-1.5">
      <Label>Audience</Label>
      <Select value={segment} onChange={(e) => setSegment(e.target.value)} options={SEGMENT_OPTIONS} />
     </div>
    </div>

    {!isBulk && (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <div className="flex items-start gap-2">
       <ImagePlus className="mt-0.5 h-4 w-4 text-primary" />
       <div>
        <p className="text-sm font-semibold">{CHANNEL_LABELS[channel] ?? channel} campaign post</p>
        <p className="text-xs text-muted-foreground">
         Choose the product and media that will be posted to your connected channel.
        </p>
       </div>
      </div>

      <div className="space-y-1.5">
       <Label>Product</Label>
       <Select
        value={productId}
        onChange={(e) => {
         setProductId(e.target.value);
         setCreativeId("");
         setCreatives([]);
        }}
        options={products.map((product) => ({ value: product.id, label: product.name }))}
        placeholder="Choose a product"
       />
       {products.length === 0 && (
        <p className="text-xs text-muted-foreground">
         Add a product first. Campaign posts link back to the product in your store.
        </p>
       )}
      </div>

      {productId && (
       <div className="space-y-1.5">
        <Label>Media</Label>
        <Select value={creativeId} onChange={(e) => setCreativeId(e.target.value)} options={creativeOptions} />
        <p className="text-xs text-muted-foreground">
         {selectedVideo ? (
          <span className="inline-flex items-center gap-1">
           <Video className="h-3 w-3" /> 15s vertical video
          </span>
         ) : (
          <span className="inline-flex items-center gap-1">
           <ImagePlus className="h-3 w-3" /> Image post
          </span>
         )}
        </p>
        {creatives.length === 0 && (
         <p className="text-xs text-muted-foreground">
          No approved marketing creative yet. The original product image will be used. Create and approve one in Products → Marketing studio for a designed post.
         </p>
        )}
        {!capabilities.video && (
         <p className="text-xs text-muted-foreground">
          Image posts are included. Video ads require Growth and above.
         </p>
        )}
        {videoBlocked && (
         <p className="text-xs text-destructive">
          This video creative needs Growth or above. Choose an image or upgrade your plan.
         </p>
        )}
        {videoChannelBlocked && (
         <p className="text-xs text-destructive">
          Video promos can only be published to Facebook Page. Choose an image for this channel.
         </p>
        )}
       </div>
      )}
     </div>
    )}

    <div className="space-y-1.5">
     <Label htmlFor="campaign-size">Estimated recipients</Label>
     <Input
      id="campaign-size"
      type="number"
      min="0"
      value={recipientCount}
      onChange={(e) => setRecipientCount(e.target.value)}
      placeholder="0"
      readOnly={isBulk && !showcase}
     />
     <p className="text-xs text-muted-foreground">
      {isBulk
       ? "Calculated from customers in this audience who have an email address or phone number and have not opted out."
       : "How many customers this campaign targets."}
     </p>
     {isBulk && (
      <p className={bulkAudienceError ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
       {bulkAudienceError
        ? bulkAudienceError
        : `Up to ${formatNumber(recipientLimit)} recipients per send. Use a narrower segment if you have more.`}
      </p>
     )}
    </div>

    <div className="space-y-1.5">
     <Label htmlFor="campaign-content">Message</Label>
     <Textarea
      id="campaign-content"
      value={content}
      onChange={(e) => {
       setContent(e.target.value);
       setTouchedMessage(true);
      }}
      placeholder={isBulk ? "Write the message your customers will receive." : "Type the broadcast message..."}
      rows={4}
      maxLength={messageLimit}
     />
     <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>
       {isBulk
        ? `${CHANNEL_LABELS[channel]} messages are text-only.${channel === "email" ? " The campaign name becomes the subject." : ""} An unsubscribe link is added automatically.`
        : "The product image or approved creative is attached to the post."}
      </span>
      <span className="shrink-0">{content.length}/{messageLimit}</span>
     </div>
    </div>

    <label className="flex items-center gap-2 text-sm text-foreground">
     <input
      type="checkbox"
      checked={windowOn}
      onChange={(e) => setWindowOn(e.target.checked)}
      className="h-4 w-4 rounded border-input"
     />
     Schedule for later
    </label>
    {windowOn && (
     <div className="space-y-1.5">
      <Label htmlFor="campaign-start">Starts</Label>
      <Input id="campaign-start" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
      {windowError && <p className="text-xs text-destructive">{windowError}</p>}
     </div>
    )}

    <div className="flex justify-end gap-2 pt-1">
     <Button variant="ghost" onClick={onClose}>
      Cancel
     </Button>
     <Button disabled={!canCreate || pending} onClick={submit}>
      {pending ? "Saving..." : initial ? "Save changes" : windowOn && startsAt ? "Schedule campaign" : "Create campaign"}
     </Button>
    </div>
   </div>
  </Dialog>
 );
}

function CampaignDetailDialog({ campaign, onClose }) {
  if (!campaign) return null;
  const meta = STATUS_BADGE[campaign.status] ?? STATUS_BADGE.DRAFT;
  const isFacebook = campaign.channel === "facebook";
  const isBulk = BULK_CHANNELS.has(campaign.channel);

 return (
  <Dialog
   open={Boolean(campaign)}
   onClose={onClose}
   title={campaign.name}
   description={`${CHANNEL_LABELS[campaign.channel] ?? campaign.channel} · ${SEGMENT_LABELS[campaign.segment] ?? "All customers"}`}
  >
   <div className="space-y-4">
    <div className="flex items-center gap-2">
     <Badge variant={meta.variant}>{meta.label}</Badge>
     {(campaign.offer || campaign.code) && (
      <span className="text-xs text-muted-foreground">
       {campaign.offer}
       {campaign.code ? ` · ${campaign.code}` : ""}
      </span>
     )}
    </div>

    <div>
     <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Message</p>
     <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm text-foreground">
      {campaign.content || "No message yet."}
     </p>
    </div>

    <div className="grid grid-cols-3 gap-3 text-center">
     <div className="rounded-lg border border-border p-3">
      <p className="text-lg font-bold text-foreground">{formatNumber(campaign.recipientCount)}</p>
      <p className="text-xs text-muted-foreground">{isFacebook ? "Audience" : "Recipients"}</p>
     </div>
     <div className="rounded-lg border border-border p-3">
      <p className="text-lg font-bold text-success">{formatNumber(campaign.sentCount)}</p>
      <p className="text-xs text-muted-foreground">{isFacebook ? "Page posts" : isBulk ? "Messages sent" : "Sent"}</p>
     </div>
     <div className="rounded-lg border border-border p-3">
      <p className="text-lg font-bold text-destructive">{formatNumber(campaign.failedCount)}</p>
      <p className="text-xs text-muted-foreground">Failed</p>
     </div>
    </div>

    <div className="rounded-lg border border-border p-3">
     <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {CHANNEL_LABELS[campaign.channel] ?? campaign.channel} delivery
     </p>
     {campaign.status === "SENT" ? (
      <p className="text-sm text-foreground">
       {isBulk
        ? `Sent to ${formatNumber(campaign.sentCount)} of ${formatNumber(campaign.recipientCount)} recipients.`
        : `Published as one ${isFacebook ? "Page" : "channel"} post for this campaign.`}
      </p>
     ) : campaign.status === "PARTIAL" && isBulk ? (
      <div className="space-y-1 text-sm">
       <p className="text-foreground">
        Sent to {formatNumber(campaign.sentCount)} of {formatNumber(campaign.recipientCount)} recipients.
       </p>
       <p className="text-destructive">{formatNumber(campaign.failedCount)} failed. {campaign.error}</p>
      </div>
     ) : campaign.status === "FAILED" ? (
      <p className="text-sm text-destructive">
       {campaign.error || "The channel did not confirm the post."}
      </p>
     ) : (
      <p className="text-sm text-muted-foreground">Not published yet. Use Publish when the campaign is ready.</p>
     )}
     {campaign.externalPostId && (
      <p className="mt-1 break-all text-xs text-muted-foreground">Post ID: {campaign.externalPostId}</p>
     )}
    </div>
   </div>
  </Dialog>
 );
}
