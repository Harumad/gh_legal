import {
  Inbox,
  ShoppingBag,
  Package,
  Users,
  BarChart3,
  UserCog,
  Megaphone,
  Settings,
  Bot,
  LayoutDashboard,
  ShoppingCart,
  Share2,
  Building2,
  Flag,
  ScrollText,
  CreditCard,
  Ticket,
  Bike,
  HeartPulse,
  Wallet,
  Scale
} from 'lucide-react'

// `feature` marks the plan-gated entries. The sidebar renders these on every plan
// with a lock badge rather than hiding them, because a plan boundary the seller
// cannot see is indistinguishable from a broken app - and a hidden nav item is
// also the one form of gating a seller cannot discover on their own. The lock is
// navigation, not security: every one of these is enforced again by the API.
export const SELLER_NAV = [
  { href: '/app/inbox', label: 'Inbox', icon: Inbox, perm: 'inbox:read' },
  { href: '/app/orders', label: 'Orders', icon: ShoppingBag, perm: 'orders:read' },
  { href: '/app/products', label: 'Products', icon: Package, perm: 'products:read' },
  { href: '/app/customers', label: 'Customers', icon: Users, perm: 'customers:read' },
  { href: '/app/ai-assistant', label: 'AI Agent', icon: Bot, perm: 'automation:read' },
  { href: '/app/analytics', label: 'Analytics', icon: BarChart3, perm: 'analytics:view', feature: 'analytics' },
  { href: '/app/campaigns', label: 'Campaigns', icon: Megaphone, perm: 'campaigns:read', feature: 'campaigns' },
  // Integrations is gated by the channel CAP, not by the `webhooks` feature. Those
  // are different things and reading it as `feature: 'webhooks'` made the sidebar
  // promise a lock the product does not enforce: Free includes one channel, and an
  // exempt workspace (the demo) includes every channel, so a padlock here was simply
  // untrue. The cap is surfaced as usage in the sidebar instead, and the webhooks
  // capability is explained inside the page where it is actually used.
  { href: '/app/integrations', label: 'Integrations', icon: Share2, perm: 'integrations:read', cap: 'channels' },
  { href: '/app/tickets', label: 'Tickets', icon: Ticket, perm: 'tickets:read' },
  { href: '/app/riders', label: 'Riders', icon: Bike, perm: 'orders:read' },
  { href: '/app/team', label: 'Team', icon: UserCog, perm: 'team:read' },
  { href: '/app/billing', label: 'Billing', icon: CreditCard, perm: 'billing:read' },
  { href: '/app/settings', label: 'Settings', icon: Settings, perm: 'settings:read' }
]

export const ADMIN_NAV = [
  { tab: 'overview', label: 'Overview', icon: LayoutDashboard },
  { tab: 'analytics', label: 'Analytics', icon: BarChart3 },
  { tab: 'orders', label: 'Orders', icon: ShoppingCart },
  { tab: 'ai', label: 'AI agent', icon: Bot },
  { tab: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { tab: 'channels', label: 'Channels', icon: Share2 },
  { tab: 'companies', label: 'Companies', icon: Building2 },
  { tab: 'legal-sources', label: 'Legal sources', icon: Scale },
  { tab: 'flags', label: 'Feature flags', icon: Flag },
  { tab: 'announcements', label: 'Announcements', icon: Megaphone },
  { tab: 'team', label: 'Team', icon: Users },
  { tab: 'audit', label: 'Audit log', icon: ScrollText },
  { tab: 'pricing', label: 'Pricing', icon: Wallet },
  { tab: 'payments', label: 'Payments', icon: CreditCard },
  { tab: 'health', label: 'Health', icon: HeartPulse }
]

export const CHANNELS = [
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook Page & Messenger' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'telegram', label: 'Telegram' },
  { key: 'website', label: 'Storefront Live Chat' },
  { key: 'email', label: 'Email' },
  { key: 'sms', label: 'SMS' },
  { key: 'snapchat', label: 'Snapchat' }
]

export const PRODUCT_CATEGORIES = [
  'Fashion', 'Accessories', 'Footwear', 'Bags', 'Jewelry',
  'Home & Living', 'Beauty', 'Electronics', 'Other'
]

export const PRODUCT_ATTRIBUTE_FIELDS = [
  { key: 'color', label: 'Color', type: 'select', options: ['Black', 'White', 'Red', 'Blue', 'Green', 'Yellow', 'Gold', 'Silver', 'Pink', 'Purple', 'Orange', 'Brown', 'Grey', 'Beige', 'Navy', 'Maroon', 'Teal'] },
  { key: 'size', label: 'Size', type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46'] },
  { key: 'material', label: 'Material', type: 'text' },
  { key: 'brand', label: 'Brand', type: 'text' },
  { key: 'pattern', label: 'Pattern', type: 'text' },
  { key: 'occasion', label: 'Occasion', type: 'text' },
  { key: 'style', label: 'Style', type: 'text' },
  { key: 'gender', label: 'Gender', type: 'select', options: ['Men', 'Women', 'Unisex', 'Kids'] }
]