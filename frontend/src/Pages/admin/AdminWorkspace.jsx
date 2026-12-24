import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  BarChart3,
  Bot,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Database,
  Download,
  HardDrive,
  Flag,
  Hourglass,
  Info,
  KeyRound,
  Layers,
  Lock,
  Megaphone,
  MessageSquare,
  Package,
  Plug,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Search,
  Send,
  Server,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Trash2,
  Trophy,
  Truck,
  UserCheck,
  Users,
  UserX,
  Unlock,
  Wallet,
  XCircle,
  Zap
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { api, resolveMediaUrl } from '../../service/api.js'
import useAuthStore from '../../Store/AuthStore.js'
import { ADMIN_TABS, useAdminNav } from '../../Components/layout/AdminNavContext.jsx'
import { CHANNELS } from '../../utils/navigation.js'
import { formatDate, formatDateTime, formatMoney, formatNumber, formatPercent } from '../../utils/format.js'
import { Card } from '../../Components/ui/Card.jsx'
import { StatCard } from '../../Components/ui/StatCard.jsx'
import { Badge } from '../../Components/ui/Badge.jsx'
import { Button } from '../../Components/ui/Button.jsx'
import { Input } from '../../Components/ui/Input.jsx'
import { Label } from '../../Components/ui/Label.jsx'
import { Textarea } from '../../Components/ui/Textarea.jsx'
import { Select } from '../../Components/ui/Select.jsx'
import { Switch } from '../../Components/ui/Switch.jsx'
import { Tabs } from '../../Components/ui/Tabs.jsx'
import { Dialog } from '../../Components/ui/Dialog.jsx'
import { PageLoader, Spinner } from '../../Components/ui/Spinner.jsx'
import { ErrorState } from '../../Components/ui/ErrorState.jsx'
import { EmptyState } from '../../Components/ui/EmptyState.jsx'
import { Pagination } from '../../Components/ui/Pagination.jsx'
import { Avatar } from '../../Components/ui/Avatar.jsx'
import { AnimatedNumber } from '../../Components/ui/AnimatedNumber.jsx'
import { TableSkeleton } from '../../Components/ui/Skeleton.jsx'
import { ChannelIcon } from '../../Components/channels/ChannelIndicators.jsx'
import { toast } from '../../Components/ui/toastStore'
import LegalSourcesAdmin from './LegalSourcesAdmin.jsx'

const CHANNEL_LABELS = Object.fromEntries(CHANNELS.map((c) => [c.key, c.label]))

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED', 'REFUNDED']
const PAYMENT_STATUSES = ['UNPAID', 'PARTIALLY_PAID', 'PAID', 'FAILED']

const ORDER_STATUS_VARIANT = {
  PENDING: 'warning',
  CONFIRMED: 'default',
  PACKED: 'default',
  SHIPPED: 'default',
  DELIVERED: 'success',
  CANCELLED: 'destructive',
  RETURNED: 'destructive',
  REFUNDED: 'destructive'
}

const ORDER_PAYMENT_VARIANT = {
  PAID: 'success',
  UNPAID: 'warning',
  PARTIALLY_PAID: 'secondary',
  FAILED: 'destructive'
}

const CAMPAIGN_STATUS_VARIANT = {
  DRAFT: 'secondary',
  SCHEDULED: 'warning',
  SENDING: 'default',
  SENT: 'success',
  PARTIAL: 'warning',
  CANCELLED: 'muted',
  FAILED: 'destructive'
}

const PROVIDER_LABELS = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini',
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  grok: 'xAI Grok',
  groq: 'Groq'
}

const PIE_COLORS = ['var(--primary)', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#06b6d4']

const PLAN_LABELS = { free: 'Free', starter: 'Starter', growth: 'Growth', scale: 'Business', enterprise: 'Enterprise' }
const PLAN_OPTIONS = Object.entries(PLAN_LABELS).map(([value, label]) => ({ value, label }))

function planChangeReason() {
  const reason = window.prompt('Why is this complimentary plan change being made?')
  if (!reason?.trim()) throw new Error('Plan change canceled. An audit reason is required.')
  return reason.trim()
}

export default function AdminWorkspacePage() {
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const loading = useAuthStore((s) => s.loading)
  const refresh = useAuthStore((s) => s.refresh)
  const navigate = useNavigate()
  const { tab, setTab } = useAdminNav()

  // Profiles stored before the MFA flag existed do not know whether the gate
  // is on; re-read the account so the console reflects the server's answer.
  useEffect(() => {
    if (user && profile && profile.adminMfaRequired === undefined) refresh()
  }, [user, profile, refresh])

  if (loading) return <PageLoader label="Loading" />
  // The API refuses every admin route for a non-administrator, so the console
  // sends anyone else back to their own workspace before it paints.
  if (!user || profile?.accountRole !== 'admin') {
    navigate('/', { replace: true })
    return <PageLoader label="Redirecting" />
  }

  // The require_admin gate on the API refuses every admin route for a platform
  // admin without two-factor enabled, so the console must offer enrolment before
  // it tries to paint anything else. /auth/mfa/* are auth-only, so a blocked
  // admin can still reach them from here.
  if (profile?.adminMfaRequired === true && profile?.mfaEnabled !== true) {
    return <AdminMfaGate onDone={() => refresh()} />
  }

  const activeTab = ADMIN_TABS.includes(tab) ? tab : 'overview'

  return (
    <div className="space-y-6">
      {activeTab === 'overview' && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
          <p className="text-sm text-muted-foreground">Platform-wide oversight: tenants, billing, flags, and compliance.</p>
        </div>
      )}

      <Tabs
        value={activeTab}
        onChange={(v) => setTab(v)}
        tabs={[
          { value: 'overview', label: 'Overview' },
          { value: 'analytics', label: 'Analytics' },
          { value: 'orders', label: 'Orders' },
          { value: 'ai', label: 'AI agent' },
          { value: 'campaigns', label: 'Campaigns' },
          { value: 'channels', label: 'Channels' },
          { value: 'companies', label: 'Companies' },
          { value: 'legal-sources', label: 'Legal sources' },
          { value: 'flags', label: 'Feature flags' },
          { value: 'announcements', label: 'Announcements' },
          { value: 'team', label: 'Team' },
          { value: 'audit', label: 'Audit log' },
          { value: 'pricing', label: 'Pricing' },
          { value: 'payments', label: 'Payments' },
          { value: 'health', label: 'Health' }
        ]}
        className="lg:hidden"
      />

      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'analytics' && <AnalyticsTab />}
      {activeTab === 'orders' && <OrdersTab />}
      {activeTab === 'ai' && <AITab />}
      {activeTab === 'campaigns' && <CampaignsTab />}
      {activeTab === 'channels' && <ChannelsTab />}
      {activeTab === 'companies' && <CompaniesTab />}
      {activeTab === 'legal-sources' && <LegalSourcesAdmin />}
      {activeTab === 'flags' && <FlagsTab />}
      {activeTab === 'announcements' && <AnnouncementsTab />}
      {activeTab === 'team' && <TeamTab />}
      {activeTab === 'audit' && <AuditTab />}
      {activeTab === 'pricing' && <PricingTab />}
      {activeTab === 'payments' && <PaymentsTab />}
      {activeTab === 'health' && <HealthTab />}
    </div>
  )
}

function SectionRow({ title, view, onView, hideHeader, children }) {
  return (
    <div className="space-y-3">
      {!hideHeader && (
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
          <button onClick={onView} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            {view} <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
    </div>
  )
}

function OverviewTab() {
  const { setTab } = useAdminNav()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => {
      const [analytics, flags, announcements] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/feature-flags'),
        api.get('/admin/announcements')
      ])
      return { analytics, flags, announcements }
    }
  })

  if (isError)
    return (
      <ErrorState description="We couldn't load the platform overview. Please try again." onRetry={() => refetch()} />
    )
  if (isLoading || !data) return <PageLoader label="Loading platform overview" />

  const { analytics, flags, announcements } = data
  const pending = analytics.orders.byStatus.find((s) => s.status === 'PENDING')?.count ?? 0
  const collected = analytics.orders.byPayment.find((p) => p.status === 'PAID')?.count ?? 0
  const disputedOrders = analytics.orders.byStatus
    .filter((s) => s.status === 'CANCELLED' || s.status === 'REFUNDED')
    .reduce((s, r) => s + r.count, 0)
  const connected = analytics.channels.reduce((s, c) => s + c.connected, 0)
  const configured = analytics.channels.reduce((s, c) => s + c.configured, 0)
  const flagsEnabled = flags.filter((f) => f.enabled).length
  const liveAnnouncements = announcements.filter((a) => a.isActive).length

  return (
    <div className="space-y-6">
      <SectionRow title="" view="View companies" onView={() => setTab('companies')} hideHeader>
        <StatCard label="Tenants" value={formatNumber(analytics.kpis.tenants)} icon={Building2} sub={`${formatNumber(analytics.kpis.activeTenants)} active`} delay={0} />
        <StatCard label="Users" value={formatNumber(analytics.kpis.users)} icon={UserCheck} delay={1} />
        <StatCard label="Customers" value={formatNumber(analytics.kpis.customers)} icon={Users} delay={2} />
        <StatCard label="GMV" value={formatMoney(analytics.kpis.gmv)} icon={ShoppingCart} sub={`${formatNumber(analytics.kpis.orders)} orders`} delay={3} />
      </SectionRow>

      <SectionRow title="Sales & orders" view="View orders" onView={() => setTab('orders')}>
        <StatCard label="Order value" value={formatMoney(analytics.orders.valueExcludingCancellations)} icon={Banknote} sub="Excluding cancellations" delay={0} />
        <StatCard label="Revenue (30d)" value={formatMoney(analytics.orders.revenue30d)} icon={TrendingUp} delay={1} />
        <StatCard label="Orders" value={formatNumber(analytics.kpis.orders)} icon={ShoppingCart} sub={`${formatNumber(pending)} pending`} delay={2} />
        <StatCard label="Paid orders" value={formatNumber(collected)} icon={Wallet} sub="Payment status PAID" delay={3} />
      </SectionRow>

      <SectionRow title="Inventory across all sellers" view="View companies" onView={() => setTab('companies')}>
        <StatCard label="Products" value={formatNumber(analytics.inventory.products)} icon={Package} sub={`${formatNumber(analytics.inventory.activeProducts)} active`} delay={0} />
        <StatCard label="Total quantity" value={formatNumber(analytics.inventory.quantity)} icon={Layers} sub="Units in stock" delay={1} />
        <StatCard label="Inventory value" value={formatMoney(analytics.inventory.value)} icon={Banknote} sub="At retail price" delay={2} />
        <StatCard label="Low stock" value={formatNumber(analytics.inventory.lowStock)} icon={AlertTriangle} sub="5 or fewer units" delay={3} />
      </SectionRow>

      <SectionRow title="Channels & conversations" view="View channels" onView={() => setTab('channels')}>
        <StatCard label="Channels connected" value={formatNumber(connected)} icon={Share2} sub={`${formatNumber(configured)} configured`} delay={0} />
        <StatCard label="Conversations (30d)" value={formatNumber(analytics.conversations.conversations30d)} icon={MessageSquare} sub="Excludes simulations" delay={1} />
        <StatCard label="Messages (30d)" value={formatNumber(analytics.conversations.messages30d)} icon={Send} sub="Customer and agent" delay={2} />
        <StatCard label="Cancelled & refunded" value={formatNumber(disputedOrders)} icon={XCircle} sub="Orders, all time" delay={3} />
      </SectionRow>

      <SectionRow title="AI agent" view="View AI usage" onView={() => setTab('ai')}>
        <StatCard label="AI calls" value={formatNumber(analytics.kpis.aiCalls)} icon={Zap} delay={0} />
        <StatCard label="AI tokens" value={formatNumber(analytics.kpis.aiTokens)} icon={Sparkles} delay={1} />
        <StatCard label="AI cost" value={formatMoney(analytics.kpis.aiCost)} icon={CreditCard} delay={2} />
        <StatCard label="AI providers" value={formatNumber(analytics.ai.byProvider.length)} icon={Bot} delay={3} />
      </SectionRow>

      <SectionRow title="Platform operations" view="View feature flags" onView={() => setTab('flags')}>
        <StatCard label="Feature flags" value={formatNumber(flags.length)} icon={Flag} sub={`${formatNumber(flagsEnabled)} enabled`} delay={0} />
        <StatCard label="Announcements" value={formatNumber(announcements.length)} icon={Info} sub={`${formatNumber(liveAnnouncements)} live`} delay={1} />
        <StatCard label="MRR (paid)" value={formatMoney(analytics.kpis.mrr)} icon={TrendingUp} delay={2} />
        <StatCard label="Active subscriptions" value={formatNumber(analytics.kpis.activeSubscriptions)} icon={Building2} sub={`${formatNumber(analytics.kpis.activeTenants)} active tenants`} delay={3} />
      </SectionRow>
    </div>
  )
}

function CompaniesTab() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [reportId, setReportId] = useState(null)
  const [showTrash, setShowTrash] = useState(false)
  const [includeDemo, setIncludeDemo] = useState(false)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'companies', { search, page, showTrash, includeDemo }],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '20', page: String(page) })
      if (search) params.set('search', search)
      if (showTrash) params.set('trashed', '1')
      if (includeDemo) params.set('includeDemo', '1')
      return api.get(`/admin/companies?${params.toString()}`)
    },
    enabled: !reportId,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true
  })

  const setPlan = useMutation({
    mutationFn: ({ id, plan }) => api.post(`/admin/companies/${id}/plan`, { plan, reason: planChangeReason() }),
    onSuccess: () => {
      toast.success('Plan updated')
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed')
  })

  const toggle = useMutation({
    mutationFn: ({ id, active }) => api.post(`/admin/companies/${id}/toggle`, { active }),
    onSuccess: (_res, { active }) => {
      toast.success(active ? 'Account unlocked' : 'Account locked')
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed')
  })

  const restore = useMutation({
    mutationFn: (id) => api.post(`/admin/companies/${id}/restore`, {}),
    onSuccess: () => {
      toast.success('Company restored')
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Restore failed')
  })

  const resetOwnerPassword = useMutation({
    mutationFn: (company) => api.post(
      `/admin/companies/${company.id}/users/${company.id}/reset-password`
    ),
    onSuccess: (r) => {
      navigator.clipboard?.writeText(r.temporaryPassword ?? '').catch(() => {})
      toast.success(`Temporary password for ${r.email}: ${r.temporaryPassword}. The seller must change it on first sign-in.`)
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Reset failed')
  })

  if (reportId) return <CompanyReport companyId={reportId} onBack={() => setReportId(null)} />

  if (isError) return <ErrorState description="We couldn't load companies. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Loading companies" />

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search companies..."
            aria-label="Search companies"
            className="w-64 pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Switch
              checked={includeDemo}
              onCheckedChange={(checked) => {
                setIncludeDemo(checked)
                setPage(1)
              }}
              aria-label="Include demo workspace"
            />
            Include demo
          </label>
          <Button
            variant={showTrash ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => {
              setShowTrash((v) => !v)
              setPage(1)
            }}
          >
            <Trash2 className="h-4 w-4" />
            {showTrash ? 'Back to live companies' : `Recycle bin${data?.summary?.trashed ? ` (${data.summary.trashed})` : ''}`}
          </Button>
        </div>
      </div>
      {(data?.data ?? []).length === 0 ? (
        <Card className="p-5">
          <EmptyState
            title={
              showTrash
                ? 'The recycle bin is empty'
                : search
                  ? 'No companies match your search'
                  : 'No companies yet'
            }
            description={
              showTrash
                ? 'Deleted companies stay here until their restore window closes.'
                : search
                  ? 'Try a different company name.'
                  : 'Companies appear here as soon as a seller completes registration.'
            }
          />
        </Card>
      ) : (
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Company</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Plan</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Products</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Stock qty</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Inventory value</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Orders</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Sales</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Riders</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Customers</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Conversations</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Created</th>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3">
                    <p className="font-semibold">
                      {c.name}
                      {c.isDemo && <Badge variant="secondary" className="ml-2">Demo</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">@{c.slug}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Select
                      value={c.subscriptionTier ?? 'free'}
                      onChange={(plan) => setPlan.mutate({ id: c.id, plan })}
                      options={PLAN_OPTIONS}
                      className="w-32"
                      aria-label={`Plan for ${c.name}`}
                    />
                  </td>
                  <td className="px-5 py-3 font-semibold">{formatNumber(c._count.products ?? 0)}</td>
                  <td className="whitespace-nowrap px-5 py-3">{formatNumber(c.inventory?.quantity ?? 0)}</td>
                  <td className="whitespace-nowrap px-5 py-3 font-semibold">{formatMoney(c.inventory?.value ?? 0)} {c.inventory?.lowStock ? <Badge variant="warning" className="ml-1">{c.inventory.lowStock} low</Badge> : null}</td>
                  <td className="px-5 py-3">{c._count.orders}</td>
                  <td className="px-5 py-3 font-semibold">{formatMoney(c.sales ?? 0)}</td>
                  <td className="px-5 py-3">
                    {formatNumber(c.riders?.total ?? 0)}
                    {c.riders?.total ? <span className="text-xs text-muted-foreground"> ({formatNumber(c.riders.active)} active)</span> : null}
                  </td>
                  <td className="px-5 py-3">{c._count.customers}</td>
                  <td className="px-5 py-3">{c._count.conversations}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {formatDateTime(c.createdAt)}
                    {c.deletedAt && <div className="text-xs text-destructive">Trashed {formatDateTime(c.deletedAt)}</div>}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <div className="flex flex-nowrap items-center gap-2">
                      {c.deletedAt ? (
                        <Badge variant="warning">Trashed</Badge>
                      ) : (
                        <Badge variant={c.isActive ? 'success' : 'destructive'}>
                          {c.isActive ? 'Active' : 'Locked'}
                        </Badge>
                      )}
                      <Button variant="outline" size="sm" onClick={() => setReportId(c.id)}>
                        Report
                      </Button>
                      {!c.deletedAt && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5"
                          onClick={() => resetOwnerPassword.mutate(c)}
                          disabled={resetOwnerPassword.isPending}
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Reset
                        </Button>
                      )}
                      {c.deletedAt ? (
                        <Button variant="outline" size="sm" onClick={() => restore.mutate(c.id)} disabled={restore.isPending}>
                          Restore
                        </Button>
                      ) : c.isActive ? (
                        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toggle.mutate({ id: c.id, active: false })} disabled={toggle.isPending}>
                          <Lock className="h-4 w-4" /> Lock account
                        </Button>
                      ) : (
                        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toggle.mutate({ id: c.id, active: true })} disabled={toggle.isPending}>
                          <Unlock className="h-4 w-4" /> Unlock
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      )}
      {data?.meta && (data?.data ?? []).length > 0 && (
        <Pagination
          page={page}
          totalPages={data.meta.totalPages}
          total={data.meta.total}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}

function FlagsTab() {
  const qc = useQueryClient()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'flags'],
    queryFn: () => api.get('/admin/feature-flags')
  })

  const toggle = useMutation({
    mutationFn: ({ id, enabled }) => api.patch(`/admin/feature-flags/${id}`, { enabled }),
    onSuccess: () => {
      toast.success('Flag updated')
      void qc.invalidateQueries({ queryKey: ['admin', 'flags'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed')
  })

  if (isError) return <ErrorState description="We couldn't load feature flags. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Loading flags" />

  return (
    <Card className="max-w-2xl divide-y divide-border p-0">
      {(data ?? []).map((f) => (
        <div key={f.id} className="flex items-center gap-4 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Flag className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="font-semibold">{f.name}</p>
            <p className="text-xs text-muted-foreground">{f.description ?? '—'}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Updated {formatDateTime(f.updatedAt)}</p>
          </div>
          <Switch checked={f.enabled} onChange={(enabled) => toggle.mutate({ id: f.id, enabled })} disabled={toggle.isPending} />
        </div>
      ))}
      {(data ?? []).length === 0 && <p className="p-6 text-sm text-muted-foreground">No feature flags.</p>}
    </Card>
  )
}

function AnnouncementsTab() {
  const qc = useQueryClient()
  const [form, setForm] = useState({ title: '', body: '', severity: 'info' })
  const [createOpen, setCreateOpen] = useState(false)

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'announcements'],
    queryFn: () => api.get('/admin/announcements')
  })

  const create = useMutation({
    mutationFn: () => api.post('/admin/announcements', form),
    onSuccess: () => {
      toast.success('Announcement published')
      setCreateOpen(false)
      setForm({ title: '', body: '', severity: 'info' })
      void qc.invalidateQueries({ queryKey: ['admin', 'announcements'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Create failed')
  })

  const toggle = useMutation({
    mutationFn: ({ id, isActive }) => api.patch(`/admin/announcements/${id}`, { isActive }),
    onSuccess: () => {
      toast.success('Announcement updated')
      void qc.invalidateQueries({ queryKey: ['admin', 'announcements'] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed')
  })

  if (isError) return <ErrorState description="We couldn't load announcements. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Loading announcements" />

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex justify-end">
        <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
          <Megaphone className="h-4 w-4" /> New announcement
        </Button>
      </div>
      {(data ?? []).map((a) => (
        <Card key={a.id} className="flex items-start gap-4 p-5">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{a.title}</p>
              <Badge variant={a.severity === 'critical' ? 'destructive' : a.severity === 'warning' ? 'warning' : 'secondary'}>{a.severity}</Badge>
              {a.isActive && <Badge variant="success">Live</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(a.createdAt)}</p>
          </div>
          <Switch checked={a.isActive} onChange={(isActive) => toggle.mutate({ id: a.id, isActive })} disabled={toggle.isPending} />
        </Card>
      ))}
      {(data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No announcements.</p>}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="New announcement" description="Broadcast a message to all tenants.">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label>Body</Label>
            <Textarea value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} rows={3} />
          </div>
          <div className="space-y-1.5">
            <Label>Severity</Label>
            <Select
              value={form.severity}
              onChange={(v) => setForm((f) => ({ ...f, severity: v }))}
              options={['info', 'warning', 'critical'].map((s) => ({ value: s, label: s }))}
              aria-label="Severity"
            />
          </div>
          <Button className="w-full gap-1.5" disabled={!form.title.trim() || !form.body.trim() || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Publish
          </Button>
        </div>
      </Dialog>
    </div>
  )
}

function AuditTab() {
  const [search, setSearch] = useState('')
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [exporting, setExporting] = useState(false)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'audit', { search, action, from, to, page }],
    queryFn: () => {
      const params = new URLSearchParams({ limit: '25', page: String(page) })
      if (search) params.set('search', search)
      if (action) params.set('action', action)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      return api.get(`/admin/audit-logs?${params.toString()}`)
    }
  })

  if (isError) return <ErrorState description="We couldn't load the audit log. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Loading audit log" />

  const rows = data?.data ?? []
  const actionOptions = (data?.meta?.actions ?? []).map((a) => ({ value: a, label: a }))
  const clearFilters = () => {
    setSearch('')
    setAction('')
    setFrom('')
    setTo('')
    setPage(1)
  }
  const exportCsv = async () => {
    setExporting(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (action) params.set('action', action)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      const { blob, filename } = await api.exportAuditLogs(params.toString())
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'audit-log.csv'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('Audit log exported')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Export failed')
    } finally {
      setExporting(false)
    }
  }
  const hasFilters = !!(search || action || from || to)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Filter by action..."
            aria-label="Filter audit log"
            className="w-56 pl-9"
          />
        </div>
        <Select
          aria-label="Filter by exact action"
          value={action}
          onChange={(v) => {
            setAction(v)
            setPage(1)
          }}
          options={actionOptions}
          placeholder="All actions"
          className="w-52"
        />
        <Input
          type="date"
          aria-label="From date"
          value={from}
          max={to || undefined}
          onChange={(e) => {
            setFrom(e.target.value)
            setPage(1)
          }}
          className="w-40"
        />
        <span className="text-xs text-muted-foreground">to</span>
        <Input
          type="date"
          aria-label="To date"
          value={to}
          min={from || undefined}
          onChange={(e) => {
            setTo(e.target.value)
            setPage(1)
          }}
          className="w-40"
        />
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            Clear filters
          </button>
        )}
        <Button
          variant="outline"
          size="sm"
          className="ml-auto gap-1.5"
          onClick={exportCsv}
          disabled={exporting}
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Exports use the current filters. Audit entries are never deleted.
      </p>
      {rows.length === 0 ? (
        <Card className="p-5">
          <EmptyState
            title={hasFilters ? 'No matching audit entries' : 'No audit activity yet'}
            description={
              hasFilters
                ? 'No entries match these filters. Try widening the date range or clearing them.'
                : 'Admin actions such as company changes and feature flag toggles will appear here.'
            }
          />
        </Card>
      ) : (
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Action</th>
                <th className="px-5 py-3 font-semibold">Resource</th>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-5 py-3 font-semibold">Metadata</th>
                <th className="px-5 py-3 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3"><code className="rounded bg-muted px-1.5 py-0.5 text-xs">{l.action}</code></td>
                  <td className="px-5 py-3 text-muted-foreground">{l.resource}{l.resourceId ? ` · ${l.resourceId.slice(0, 8)}` : ''}</td>
                  <td className="px-5 py-3 text-muted-foreground">{l.user?.email ?? 'System'}</td>
                  <td className="max-w-[220px] truncate px-5 py-3 text-xs text-muted-foreground">{JSON.stringify(l.metadata ?? {})}</td>
                  <td className="px-5 py-3 text-muted-foreground">{formatDateTime(l.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      )}
      {data?.meta && rows.length > 0 && (
        <Pagination
          page={page}
          totalPages={data.meta.totalPages}
          total={data.meta.total}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}

function pricingDraft(plans) {
  const next = {}
  for (const plan of plans) {
    next[plan.name] = {
      priceMonthly: String(plan.priceMonthly ?? 0),
      priceYearly: String(plan.priceYearly ?? 0)
    }
  }
  return next
}

function PricingTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'billing-plans'],
    queryFn: () => api.get('/admin/billing/plans')
  })

  if (isError) return <ErrorState description="We couldn't load plan pricing. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Loading plan pricing" />

  const plans = data?.data ?? []
  const version = plans.map((plan) => `${plan.name}:${plan.priceMonthly}:${plan.priceYearly}:${plan.isOverridden}`).join('|')
  return <PricingEditor key={version} plans={plans} />
}

function PricingEditor({ plans }) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState(() => pricingDraft(plans))
  const [reason, setReason] = useState('')

  const editable = plans.filter((plan) => plan.name !== 'free' && !plan.customPrice)
  const changed = editable.filter((plan) => {
    const row = draft[plan.name] ?? {}
    return Number(row.priceMonthly) !== Number(plan.priceMonthly) || Number(row.priceYearly) !== Number(plan.priceYearly)
  })

  const save = useMutation({
    mutationFn: () => {
      const payload = {}
      for (const plan of changed) {
        const row = draft[plan.name] ?? {}
        const priceMonthly = Number(row.priceMonthly)
        const priceYearly = Number(row.priceYearly)
        if (!Number.isFinite(priceMonthly) || !Number.isFinite(priceYearly) || priceMonthly < 0 || priceYearly < 0) {
          throw new Error(`Enter valid prices for ${PLAN_LABELS[plan.name] ?? plan.displayName ?? plan.name}.`)
        }
        payload[plan.name] = { priceMonthly, priceYearly }
      }
      return api.patch('/admin/billing/plans', { plans: payload, reason: reason.trim() })
    },
    onSuccess: () => {
      toast.success('Plan prices updated for new checkouts and renewals.')
      setReason('')
      queryClient.invalidateQueries({ queryKey: ['admin', 'billing-plans'] })
    },
    onError: (error) => toast.error(error?.message || 'Could not update plan prices.')
  })

  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Plan catalog</h2>
            <p className="text-sm text-muted-foreground">
              Update launch prices across the platform. Existing paid terms keep their locked price until the next explicit renewal.
            </p>
          </div>
          <Badge variant="secondary">GHS</Badge>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 font-semibold">Monthly</th>
                <th className="px-4 py-3 font-semibold">Yearly</th>
                <th className="px-4 py-3 font-semibold">Catalog</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => {
                const label = PLAN_LABELS[plan.name] ?? plan.displayName ?? plan.name
                const isCustom = plan.customPrice || plan.name === 'enterprise'
                const isFree = plan.name === 'free'
                return (
                  <tr key={plan.name} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground">{plan.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      {isFree || isCustom ? (
                        <span className="text-muted-foreground">{isCustom ? 'Custom / Contact sales' : 'GHS 0'}</span>
                      ) : (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label={`${label} monthly price`}
                          value={draft[plan.name]?.priceMonthly ?? ''}
                          onChange={(event) => setDraft((current) => ({
                            ...current,
                            [plan.name]: { ...current[plan.name], priceMonthly: event.target.value }
                          }))}
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isFree || isCustom ? (
                        <span className="text-muted-foreground">{isCustom ? 'Custom / Contact sales' : 'GHS 0'}</span>
                      ) : (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label={`${label} yearly price`}
                          value={draft[plan.name]?.priceYearly ?? ''}
                          onChange={(event) => setDraft((current) => ({
                            ...current,
                            [plan.name]: { ...current[plan.name], priceYearly: event.target.value }
                          }))}
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={plan.isOverridden ? 'warning' : 'secondary'}>
                        {plan.isOverridden ? 'Operator override' : 'Launch price'}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-2">
          <Label htmlFor="pricing-reason">Audit reason</Label>
          <Textarea
            id="pricing-reason"
            rows={2}
            placeholder="Why are these catalog prices changing?"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Required for the audit log. Active subscriptions and issued invoices are never rewritten.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {changed.length > 0 ? `${changed.length} plan${changed.length === 1 ? '' : 's'} changed.` : 'No changes yet.'}
          </p>
          <Button
            onClick={() => save.mutate()}
            disabled={save.isPending || changed.length === 0 || reason.trim().length < 3}
          >
            <Save className="mr-2 h-4 w-4" />
            {save.isPending ? 'Saving...' : 'Save prices'}
          </Button>
        </div>
      </Card>
    </div>
  )
}

function PaymentsTab() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'payments', { page }],
    queryFn: () => api.get(`/admin/payments?limit=25&page=${page}`)
  })

  if (isError) return <ErrorState description="We couldn't load payments. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Loading payments" />

  return (
    <div className="space-y-4">
      {(data?.data ?? []).length === 0 ? (
        <Card className="p-5">
          <EmptyState
            title="No payments yet"
            description="Billing invoices appear here as soon as a seller starts or renews a paid plan."
          />
        </Card>
      ) : (
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Invoice</th>
                <th className="px-5 py-3 font-semibold">Company</th>
                <th className="px-5 py-3 font-semibold">Plan</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Amount</th>
                <th className="px-5 py-3 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody>
              {(data?.data ?? []).map((inv) => (
                <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3 font-medium">{inv.invoiceNumber}</td>
                  <td className="px-5 py-3">{inv.tenant?.name ?? '—'}</td>
                  <td className="px-5 py-3 text-muted-foreground">{inv.subscription?.plan?.displayName ?? '—'}</td>
                  <td className="px-5 py-3">
                    <Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'PENDING' ? 'warning' : 'secondary'}>{inv.status}</Badge>
                  </td>
                  <td className="px-5 py-3 font-semibold">{formatMoney(inv.amount, inv.currency)}</td>
                  <td className="px-5 py-3 text-muted-foreground">{formatDateTime(inv.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      )}
      {data?.meta && (
        <Pagination
          page={page}
          totalPages={data.meta.totalPages}
          total={data.meta.total}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}

function HealthRow({ k, v }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
}

const EXPIRY_STATUS = {
  expired: { label: 'Expired', variant: 'destructive', icon: AlertTriangle },
  due: { label: 'Due soon', variant: 'warning', icon: CalendarClock },
  ok: { label: 'OK', variant: 'success', icon: CheckCircle2 },
  unknown: { label: 'No date', variant: 'secondary', icon: Clock }
}

function daysLabel(days) {
  if (days == null) return 'No date set'
  if (days < 0) return `${Math.abs(days)}d overdue`
  if (days === 0) return 'Today'
  return `in ${days}d`
}

function KeyExpiryPanel({ data }) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(null)
  const [expiresAt, setExpiresAt] = useState('')
  const [warnDays, setWarnDays] = useState(30)
  const [notes, setNotes] = useState('')

  const rows = data?.keys ?? []
  const summary = data?.summary ?? {}

  const applyResult = (keyExpiry) => {
    qc.setQueryData(['admin', 'system-status'], (old) => (old ? { ...old, keyExpiry } : old))
    qc.invalidateQueries({ queryKey: ['admin', 'system-status'] })
  }

  const openEditor = (row) => {
    setEditing(row)
    setExpiresAt(row.expiresAt || '')
    setWarnDays(row.warnDays ?? 30)
    setNotes(row.notes || '')
  }

  const save = useMutation({
    mutationFn: () =>
      api.put(`/admin/system/key-expiry/${encodeURIComponent(editing.key)}`, {
        expiresAt: expiresAt || null,
        warnDays: Number(warnDays) || 0,
        notes
      }),
    onSuccess: (result) => {
      applyResult(result?.keyExpiry)
      setEditing(null)
      toast.success('Key expiry saved')
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Could not save the expiry date')
  })

  const clear = useMutation({
    mutationFn: () => api.delete(`/admin/system/key-expiry/${encodeURIComponent(editing.key)}`),
    onSuccess: (result) => {
      applyResult(result?.keyExpiry)
      setEditing(null)
      toast.success('Expiry date cleared')
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Could not clear the expiry date')
  })

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarClock className="h-4 w-4 text-muted-foreground" /> Key expiry
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Manual review dates for platform credentials, plus token expiry detected from connected channels. Secret values are never returned.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={summary.expired ? 'destructive' : 'secondary'}>{summary.expired ?? 0} expired</Badge>
          <Badge variant={summary.dueSoon ? 'warning' : 'secondary'}>{summary.dueSoon ?? 0} due soon</Badge>
          <Badge variant="success">{summary.ok ?? 0} ok</Badge>
          <Badge variant="secondary">{summary.unknown ?? 0} no date</Badge>
        </div>
      </div>

      <div className="mt-4 max-h-[30rem] overflow-auto rounded-lg border border-border/70">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-card">
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2.5 font-semibold">Key</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 font-semibold">Expires</th>
              <th className="px-4 py-2.5 font-semibold">Source</th>
              <th className="px-4 py-2.5 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const meta = EXPIRY_STATUS[row.status] ?? EXPIRY_STATUS.unknown
              const StatusIcon = meta.icon
              return (
                <tr key={row.key} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <KeyRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{row.label}</p>
                        <p className="truncate font-mono text-[10px] text-muted-foreground">{row.key}</p>
                      </div>
                      <Badge variant={row.configured ? 'success' : 'secondary'} className="shrink-0">
                        {row.configured ? 'set' : 'missing'}
                      </Badge>
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={meta.variant} className="gap-1">
                      <StatusIcon className="h-3 w-3" /> {meta.label}
                    </Badge>
                    <p className="mt-1 text-[11px] text-muted-foreground">{daysLabel(row.daysRemaining)}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p>{row.expiresAt ? formatDate(row.expiresAt) : 'Not set'}</p>
                    <p className="text-[11px] text-muted-foreground">Warn {row.warnDays ?? 30}d before</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={row.source === 'auto' ? 'info' : 'secondary'}>
                      {row.source === 'auto' ? 'auto' : row.source === 'manual' ? 'manual' : 'none'}
                    </Badge>
                    {row.notes && <p className="mt-1 max-w-[16rem] truncate text-[11px] text-muted-foreground" title={row.notes}>{row.notes}</p>}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {row.source === 'auto' ? (
                      <span className="text-[11px] text-muted-foreground">Detected</span>
                    ) : (
                      <Button type="button" variant="outline" size="sm" onClick={() => openEditor(row)}>
                        Set date
                      </Button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Expiry for ${editing.label}` : 'Key expiry'}
        description="Save the date this credential should be reviewed or rotated. This does not change the key itself."
      >
        {editing && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              save.mutate()
            }}
          >
            <div className="rounded-lg border border-border/70 bg-muted/30 p-3">
              <p className="text-sm font-medium">{editing.label}</p>
              <p className="break-all font-mono text-xs text-muted-foreground">{editing.key}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{editing.category}</p>
            </div>
            <Input
              id="key-expiry-date"
              label="Expiry / review date"
              type="date"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
            <Input
              id="key-expiry-warn-days"
              label="Warn days before"
              type="number"
              min="0"
              max="365"
              value={warnDays}
              onChange={(event) => setWarnDays(event.target.value)}
            />
            <Textarea
              id="key-expiry-notes"
              label="Notes"
              value={notes}
              maxLength={500}
              placeholder="For example: rotate the R2 token before this date."
              onChange={(event) => setNotes(event.target.value)}
            />
            {save.isError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/[0.04] px-3 py-2 text-xs font-medium text-destructive">
                {save.error instanceof Error ? save.error.message : 'Could not save the expiry date.'}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <div className="flex gap-2">
                {editing.source === 'manual' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={clear.isPending}
                    onClick={() => clear.mutate()}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear date
                  </Button>
                )}
                <Button type="submit" size="sm" loading={save.isPending}>
                  <Save className="h-3.5 w-3.5" /> Save
                </Button>
              </div>
            </div>
          </form>
        )}
      </Dialog>
    </Card>
  )
}

function HealthTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'system-status'],
    queryFn: async () => {
      const [status, attention, backupList, deliveryList] = await Promise.all([
        api.get('/admin/system/status'),
        api.get('/admin/system/attention'),
        api.get('/admin/system/backups?limit=5').catch(() => null),
        api.get('/admin/system/deliveries?limit=10').catch(() => null)
      ])
      return {
        ...status,
        attention: { ...status.attention, ...attention },
        backupList: backupList?.backups ?? [],
        deliveryList: deliveryList?.deliveries ?? []
      }
    }
  })
  const verify = useMutation({
    mutationFn: () => api.post('/admin/system/verify')
  })
  const backupNow = useMutation({
    mutationFn: () => api.post('/admin/system/backups'),
    onSuccess: (res) => {
      toast.success(res?.backup?.name ? `Backup created: ${res.backup.name}` : 'Backup created')
      refetch()
    },
    onError: (e) => toast.error(e?.message || 'Could not create a backup')
  })

  if (isError) return <ErrorState description="We couldn't check platform health. Please try again." onRetry={() => refetch()} />
  if (isLoading) return <PageLoader label="Checking platform health" />

  const d = data?.database ?? {}
  const dep = data?.deployment ?? {}
  const att = data?.attention ?? {}
  const cfg = data?.config ?? []
  const storage = data?.storage ?? {}
  const scheduler = data?.scheduler ?? {}
  const integrations = data?.integrations ?? []
  const credentialEncryption = data?.credentialEncryption ?? {}
  const deliveries = data?.deliveries ?? {}
  const snapshots = data?.backups ?? {}
  const backupRows = data?.backupList ?? []
  const deliveryRows = data?.deliveryList ?? []
  const keyExpiry = data?.keyExpiry ?? {}

  const uptime = dep.uptimeSeconds
    ? `${Math.floor(dep.uptimeSeconds / 86400)}d ${Math.floor((dep.uptimeSeconds % 86400) / 3600)}h ${Math.floor((dep.uptimeSeconds % 3600) / 60)}m`
    : '—'

  const Row = HealthRow

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Platform health</h2>
        <p className="text-sm text-muted-foreground">
          Read-only system status: database, deployment, config presence, and queues that may need a human. No secret values are shown.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Database"
          value={<span className="flex items-center gap-2"><Badge variant={d.reachable ? 'success' : 'destructive'}>{d.reachable ? 'Reachable' : 'Down'}</Badge></span>}
          icon={Database}
          sub={d.reachable ? `${d.latencyMs ?? '-'} ms response` : (d.error ?? 'unreachable')}
          delay={0}
        />
        <StatCard label="Open MoMo claims" value={formatNumber(att.openMomoClaims ?? 0)} icon={Activity} sub="Pending / claimed" delay={1} />
        <StatCard label="Pending orders" value={formatNumber(att.pendingOrders ?? 0)} icon={Hourglass} sub="Awaiting payment" delay={2} />
        <StatCard label="Pending invoices" value={formatNumber(att.pendingInvoices ?? 0)} icon={Wallet} sub="Billing awaiting settlement" delay={3} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Server className="h-4 w-4 text-muted-foreground" /> Deployment
          </h3>
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="Node" v={dep.nodeVersion ?? 'Unknown'} />
            <Row k="Platform" v={dep.platform ?? 'Unknown'} />
            <Row k="Environment" v={<Badge variant={dep.env === 'production' ? 'success' : 'warning'}>{dep.env ?? 'Unknown'}</Badge>} />
            <Row k="Uptime" v={uptime} />
            <Row k="Started" v={formatDateTime(dep.startedAt)} />
          </dl>
        </Card>
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-tight">
              <HardDrive className="h-4 w-4 shrink-0 text-muted-foreground" /> Storage and scheduler
            </h3>
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 whitespace-nowrap"
              onClick={() => backupNow.mutate()}
              loading={backupNow.isPending}
            >
              {backupNow.isPending ? 'Backing up' : 'Back up now'}
            </Button>
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="Data disk" v={<Badge variant={storage.persistent ? 'success' : 'warning'}>{storage.persistent ? 'Persistent' : 'Ephemeral'}</Badge>} />
            <Row k="Writable" v={<Badge variant={storage.writable ? 'success' : 'destructive'}>{storage.writable ? 'Yes' : 'No'}</Badge>} />
            <Row k="Free space" v={`${formatNumber(storage.freeGb ?? 0)} GB`} />
            <Row k="Campaign scheduler" v={<Badge variant={scheduler.running ? 'success' : 'destructive'}>{scheduler.running ? 'Running' : 'Stopped'}</Badge>} />
            <Row k="Credential encryption" v={<Badge variant={credentialEncryption.enabled ? 'success' : 'warning'}>{credentialEncryption.enabled ? 'At rest' : 'Off'}</Badge>} />
            <Row k="Recent deliveries" v={`${formatNumber(deliveries.SENT ?? deliveries.sent ?? 0)} sent / ${formatNumber(deliveries.FAILED ?? deliveries.failed ?? 0)} failed`} />
            <Row k="Store snapshots" v={snapshots.latest ? `${formatNumber(snapshots.count ?? 0)} · ${formatDateTime(snapshots.latest.createdAt)}` : 'None yet'} />
          </dl>
        </Card>
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Plug className="h-4 w-4 text-muted-foreground" /> Integrations
          </h3>
          <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {integrations.map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.label}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{item.note}</p>
                </div>
                <Badge variant={item.configured ? 'success' : 'secondary'} className="shrink-0">
                  {item.configured ? 'ready' : 'not connected'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" /> Config presence
          </h3>
          <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {cfg.map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-1.5">
                  {c.set ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" /> : <XCircle className="h-3.5 w-3.5 shrink-0 text-destructive" />}
                  <span className="truncate font-medium">{c.key}</span>
                  {c.secret && <span className="rounded bg-muted px-1 py-0.5 text-[10px] uppercase text-muted-foreground">secret</span>}
                </span>
                <Badge variant={c.set ? (c.severity === 'error' ? 'success' : 'secondary') : 'destructive'} className="shrink-0">
                  {c.set ? 'set' : 'missing'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-muted-foreground" /> Attention
          </h3>
          <dl className="mt-3 space-y-2 text-sm">
            <Row k="Failed outbound deliveries" v={formatNumber(att.failedWebhookDeliveries ?? 0)} />
            <Row k="Active sessions" v={formatNumber(att.activeSessions ?? 0)} />
            <Row k="Admin actions (24h)" v={formatNumber(att.adminActions24h ?? 0)} />
          </dl>
        </Card>
      </div>

      <KeyExpiryPanel data={keyExpiry} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <HardDrive className="h-4 w-4 text-muted-foreground" /> Recent backups
            </h3>
            <span className="text-xs text-muted-foreground">
              {formatNumber(snapshots.count ?? 0)} total
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {backupRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No snapshots yet.</p>
            ) : (
              backupRows.map((row) => (
                <div
                  key={row.name}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatDateTime(row.createdAt)} ·{' '}
                      {formatNumber(Math.round((row.bytes ?? 0) / 1024))} KB
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0">
                    {formatNumber(row.ageSeconds ?? 0)}s ago
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Send className="h-4 w-4 text-muted-foreground" /> Recent outbound deliveries
          </h3>
          <div className="mt-3 space-y-2">
            {deliveryRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No delivery attempts recorded.
              </p>
            ) : (
              deliveryRows.map((row) => {
                const status = String(row.status || 'PENDING').toUpperCase()
                const variant =
                  status === 'SENT'
                    ? 'success'
                    : status === 'FAILED'
                      ? 'destructive'
                      : 'warning'
                return (
                  <div
                    key={row.id}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium capitalize">
                        {row.channel || 'unknown'} · {row.kind || 'message'}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDateTime(row.createdAt)}
                      </p>
                      {row.error && (
                        <p
                          className="mt-0.5 truncate text-[11px] text-destructive"
                          title={row.error}
                        >
                          {row.error}
                        </p>
                      )}
                    </div>
                    <Badge variant={variant} className="shrink-0">
                      {status}
                    </Badge>
                  </div>
                )
              })
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Zap className="h-4 w-4 text-muted-foreground" /> Live credential checks
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Probes configured providers only. Missing keys show as skipped; no secret is returned.
            </p>
          </div>
          <Button size="sm" onClick={() => verify.mutate()} loading={verify.isPending}>
            {verify.isPending ? 'Checking' : 'Run live checks'}
          </Button>
        </div>
        {verify.isError && (
          <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/[0.04] px-3 py-2 text-xs font-medium text-destructive">
            {verify.error instanceof Error ? verify.error.message : 'Live checks failed to run.'}
          </p>
        )}
        {verify.data?.checks && (
          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="success">{verify.data.summary?.pass ?? 0} passed</Badge>
              <Badge variant="warning">{verify.data.summary?.warn ?? 0} warnings</Badge>
              <Badge variant="secondary">{verify.data.summary?.skip ?? 0} skipped</Badge>
              <Badge variant="destructive">{verify.data.summary?.fail ?? 0} failed</Badge>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {verify.data.checks.map((check) => {
                const variant = check.status === 'pass' ? 'success' : check.status === 'fail' ? 'destructive' : check.status === 'warn' ? 'warning' : 'secondary'
                return (
                  <div key={check.key} className="flex items-start justify-between gap-3 rounded-lg border border-border/70 p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{check.label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{check.detail}</p>
                      {check.latencyMs != null && <p className="mt-1 text-[11px] text-muted-foreground">{check.latencyMs} ms</p>}
                    </div>
                    <Badge variant={variant} className="shrink-0 capitalize">{check.status}</Badge>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

function TeamTab() {
  const profile = useAuthStore((s) => s.profile)
  const [createOpen, setCreateOpen] = useState(false)
  const [revealed, setRevealed] = useState(null)
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [tier, setTier] = useState('admin.read')
  const [password, setPassword] = useState('')
  const qc = useQueryClient()
  const canManageTeam = profile?.permissions?.includes('*')

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'team'],
    queryFn: () => api.get('/admin/team')
  })

  const tierOf = (perms) =>
    perms?.includes('*') ? 'Full' : perms?.includes('admin.write') ? 'Write' : perms?.includes('admin.read') ? 'Read-only' : 'None'
  const tierVariant = (t) => (t === 'Full' ? 'success' : t === 'Write' ? 'warning' : 'secondary')

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Could not copy - select the text manually')
    }
  }

  const createAdmin = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/admin/team', payload)
      setRevealed({ label: 'New admin password', email: res?.email, password: res?.initialPassword })
      return res
    },
    onSuccess: () => {
      setCreateOpen(false)
      setEmail(''); setFirstName(''); setLastName(''); setPassword(''); setTier('admin.read')
      qc.invalidateQueries({ queryKey: ['admin', 'team'] })
      toast.success('Platform admin created')
    },
    onError: (e) => toast.error(e?.message || 'Could not create the admin')
  })

  const updateAdmin = useMutation({
    mutationFn: ({ id, active }) => api.patch(`/admin/team/${id}`, { is_active: active }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'team'] })
      toast.success('Admin updated')
    },
    onError: (e) => toast.error(e?.message || 'Could not update the admin')
  })

  const revokeSessions = useMutation({
    mutationFn: (id) => api.post(`/admin/team/${id}/revoke-sessions`),
    onSuccess: () => toast.success('All sessions for that admin were signed out'),
    onError: (e) => toast.error(e?.message || 'Could not revoke sessions')
  })

  const resetPassword = useMutation({
    mutationFn: async (admin) => {
      const res = await api.post(`/admin/team/${admin.id}/reset-password`)
      setRevealed({ label: 'Reset password', email: admin.email, password: res?.initialPassword })
      return res
    },
    onSuccess: () => toast.success('Password reset; all sessions revoked'),
    onError: (e) => toast.error(e?.message || 'Could not reset the password')
  })

  if (isError)
    return <ErrorState description="We couldn't load the platform team. Please try again." onRetry={() => refetch()} />
  if (isLoading || !data) return <PageLoader label="Loading platform team" />

  const members = Array.isArray(data) ? data : []
  const mfaCount = members.filter((m) => m.mfaEnabled).length
  const readOnlyCount = members.filter((m) => tierOf(m.permissions) === 'Read-only').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Platform team</h2>
          <p className="text-sm text-muted-foreground">
            Who holds the keys. Every change here is audit-logged, and a platform admin without two-factor authentication is refused by every admin route.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            The platform owner account is protected from other administrators.
          </p>
        </div>
        {canManageTeam && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Add admin
          </Button>
        )}
      </div>

      {revealed?.password && (
        <Card className="border-primary/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-semibold">{revealed.label}</p>
              <p className="text-muted-foreground">{revealed.email}</p>
              <p className="mt-1 break-all font-mono text-base tracking-wider">{revealed.password}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => copyText(revealed.password)}>
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setRevealed(null)}>
                Dismiss
              </Button>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            This password is shown only once. Hand it to the admin over a secure channel.
          </p>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Admins" value={formatNumber(members.length)} icon={Users} sub="Platform administrators" delay={0} />
        <StatCard label="MFA on" value={`${mfaCount}/${members.length}`} icon={ShieldCheck} sub="Two-factor enrolment" delay={1} />
        <StatCard label="Read-only" value={formatNumber(readOnlyCount)} icon={Lock} sub="View-only access" delay={2} />
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Admin</th>
                <th className="px-5 py-3 font-semibold">Access</th>
                <th className="px-5 py-3 font-semibold">MFA</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Last active</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const tier = tierOf(m.permissions)
                const busy = updateAdmin.isLoading || revokeSessions.isLoading || resetPassword.isLoading
                return (
                  <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <p className="font-medium">
                        {m.firstName} {m.lastName}
                        {m.isOwner && <Badge variant="secondary" className="ml-2">Owner</Badge>}
                      </p>
                      <p className="text-xs text-muted-foreground">{m.email}</p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={tierVariant(tier)}>{tier}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      {m.mfaEnabled ? (
                        <Badge variant="success">Enabled</Badge>
                      ) : (
                        <Badge variant="destructive">Missing</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {m.isActive ? (
                        <Badge variant="success">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Disabled</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{m.lastSeenAt ? formatDateTime(m.lastSeenAt) : 'Never'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {canManageTeam ? (
                          m.isOwner && m.id !== profile?.uid ? (
                            <span className="text-xs text-muted-foreground">Protected owner</span>
                          ) : (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                onClick={() => revokeSessions.mutate(m.id)}
                                title="Sign out everywhere"
                              >
                                Sign out
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busy}
                                onClick={() => resetPassword.mutate(m)}
                                title="New password and sign out everywhere"
                              >
                                Reset password
                              </Button>
                              {m.id !== profile?.uid && (
                                m.isActive ? (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:text-destructive"
                                    disabled={busy}
                                    onClick={() => updateAdmin.mutate({ id: m.id, active: false })}
                                  >
                                    Deactivate
                                  </Button>
                                ) : (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={busy}
                                    onClick={() => updateAdmin.mutate({ id: m.id, active: true })}
                                  >
                                    Reactivate
                                  </Button>
                                )
                              )}
                            </>
                          )
                        ) : (
                          <span className="text-xs text-muted-foreground">View only</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create platform admin">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adm-email">Email</Label>
            <Input
              id="adm-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ops@yourcompany.com"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="adm-first">First name</Label>
              <Input id="adm-first" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adm-last">Last name</Label>
              <Input id="adm-last" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-tier">Access tier</Label>
            <Select
              id="adm-tier"
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              options={[
                { value: '*', label: 'Full access — every admin action, including team management' },
                { value: 'admin.write', label: 'Write — manage platform data, but not administrators' },
                { value: 'admin.read', label: 'Read-only — view the console, change nothing' }
              ]}
            />
            <p className="text-xs text-muted-foreground">
              Only Full access can add, deactivate, or reset other administrators.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="adm-pw">
              Initial password <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="adm-pw"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank to generate one"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={createAdmin.isLoading || !email || !firstName}
              onClick={() =>
                createAdmin.mutate({ email, firstName, lastName, permissions: [tier], password })
              }
            >
              {createAdmin.isLoading ? 'Creating…' : 'Create admin'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

function AdminMfaGate({ onDone }) {
  const [setup, setSetup] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(setup?.secret || '')
      toast.success('Secret copied to clipboard')
    } catch {
      toast.error('Could not copy - select the text manually')
    }
  }

  useEffect(() => {
    let cancelled = false
    api
      .post('/auth/mfa/setup')
      .then((res) => { if (!cancelled) setSetup(res) })
      .catch((e) => { if (!cancelled) setError(e?.message || 'Could not start two-factor setup') })
    return () => { cancelled = true }
  }, [])

  const verify = async () => {
    if (!/^\d{6}$/.test(code)) {
      toast.error('Enter the 6-digit code')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.post('/auth/mfa/enable', { code })
      toast.success('Two-factor authentication enabled')
      await onDone()
    } catch (e) {
      setError(e?.message || 'That code was not accepted')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-10">
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Two-factor authentication required</h2>
              <p className="text-sm text-muted-foreground">
                The admin console is only reachable with two-factor authentication enabled on your account.
              </p>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {!setup && !error && <PageLoader label="Preparing your authenticator setup" />}

          {setup?.qrDataUrl && (
            <>
              <div className="flex justify-center rounded-lg border border-border bg-white p-3">
                <img
                  src={setup.qrDataUrl}
                  alt="Scan this QR code with your authenticator app"
                  className="h-44 w-44 object-contain"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Scan the code with an authenticator app (Google Authenticator, Authy, 1Password). If you cannot scan,
                use the secret below.
              </p>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <code className="break-all text-xs">{setup.secret}</code>
                <Button variant="outline" size="sm" onClick={copySecret}>
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
              <div className="space-y-2 pt-1">
                <Label htmlFor="mfa-gate-code">6-digit code</Label>
                <Input
                  id="mfa-gate-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                />
              </div>
              <Button className="w-full" onClick={verify} disabled={busy}>
                {busy ? 'Verifying…' : 'Enable two-factor authentication'}
              </Button>
            </>
          )}
        </div>
      </Card>
    </div>
  )
}

function CompanyReport({ companyId, onBack }) {
  const qc = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTyped, setDeleteTyped] = useState('')
  const [purgeOpen, setPurgeOpen] = useState(false)
  const [purgeTyped, setPurgeTyped] = useState('')

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'company-report', companyId],
    queryFn: () => api.get(`/admin/companies/${companyId}/report`)
  })

  const setPlan = useMutation({
    mutationFn: (plan) => api.post(`/admin/companies/${companyId}/plan`, { plan, reason: planChangeReason() }),
    onSuccess: () => {
      toast.success('Plan updated')
      void qc.invalidateQueries({ queryKey: ['admin', 'company-report', companyId] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed')
  })

  const toggle = useMutation({
    mutationFn: (active) => api.post(`/admin/companies/${companyId}/toggle`, { active }),
    onSuccess: (_res, active) => {
      toast.success(active ? 'Account unlocked' : 'Account locked')
      void qc.invalidateQueries({ queryKey: ['admin', 'company-report', companyId] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Update failed')
  })

  const remove = useMutation({
    // Soft delete: the company is parked in the recycle bin, not erased. Access
    // is cut off immediately and the workspace can be restored inside the window.
    mutationFn: (confirm) => api.delete(`/admin/companies/${companyId}`, { confirm }),
    onSuccess: () => {
      toast.success('Company moved to the recycle bin')
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'company-report', companyId] })
      setDeleteOpen(false)
      setDeleteTyped('')
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Delete failed')
  })

  const restore = useMutation({
    mutationFn: () => api.post(`/admin/companies/${companyId}/restore`, {}),
    onSuccess: () => {
      toast.success('Company restored')
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'company-report', companyId] })
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Restore failed')
  })

  const purge = useMutation({
    // Permanent. Only reachable once the company is already in the recycle bin.
    mutationFn: (confirm) => api.delete(`/admin/companies/${companyId}/purge`, { confirm }),
    onSuccess: () => {
      toast.success('Company permanently deleted')
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
      onBack()
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Delete failed')
  })

  // Offboarding: download the workspace before it is purged. The API answers with
  // JSON rather than a file attachment because requests carry a bearer token, and
  // a plain <a download> cannot send one - so the file is assembled here.
  const exportData = useMutation({
    mutationFn: () => api.get(`/admin/companies/${companyId}/export`),
    onSuccess: (payload) => {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${data?.tenant?.slug || companyId}-export-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success('Export downloaded')
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Export failed')
  })

  const users = useQuery({
    queryKey: ['admin', 'company-users', companyId],
    queryFn: () => api.get(`/admin/companies/${companyId}/users`)
  })

  const resetPw = useMutation({
    mutationFn: (u) => api.post(`/admin/companies/${companyId}/users/${u.id}/reset-password`),
    onSuccess: (r) => {
      navigator.clipboard?.writeText(r.temporaryPassword ?? '').catch(() => {})
      toast.success(`Temporary password for ${r.email}: ${r.temporaryPassword}. The seller must change it on first sign-in.`)
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Reset failed')
  })

  if (isError)
    return (
      <ErrorState description="We couldn't load this company's report. Please try again." onRetry={() => refetch()} />
    )
  if (isLoading || !data) return <PageLoader label="Loading company report" />

  const maxRevenue = Math.max(1, ...data.series.map((s) => s.revenue))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" className="gap-1.5" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight">{data.tenant.name}</h2>
            <Badge variant={data.subscriptionStatus === 'ACTIVE' ? 'success' : 'secondary'}>
              {data.subscriptionStatus}
            </Badge>
            {!data.tenant.deletedAt && (
              <Badge variant={data.tenant.isActive ? 'success' : 'destructive'}>
                {data.tenant.isActive ? 'Active' : 'Locked'}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            @{data.tenant.slug} · joined {formatDateTime(data.tenant.createdAt)} · {data.plan?.displayName ?? data.tenant.subscriptionTier ?? 'Free'}
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {data.tenant.deletedAt ? (
            <>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => restore.mutate()} disabled={restore.isPending}>
                {restore.isPending ? <Spinner className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />} Restore
              </Button>
              <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => setPurgeOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete permanently
              </Button>
            </>
          ) : (
            <>
              <Select
                value={data.tenant.subscriptionTier ?? 'free'}
                onChange={(plan) => setPlan.mutate(plan)}
                options={PLAN_OPTIONS}
                className="w-32"
                aria-label="Change plan"
              />
              {data.tenant.isActive ? (
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toggle.mutate(false)} disabled={toggle.isPending}>
                  <Lock className="h-4 w-4" /> Lock account
                </Button>
              ) : (
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toggle.mutate(true)} disabled={toggle.isPending}>
                  <Unlock className="h-4 w-4" /> Unlock
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => exportData.mutate()}
                disabled={exportData.isPending}
              >
                {exportData.isPending ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />} Export data
              </Button>
              <Button variant="destructive" size="sm" className="gap-1.5" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" /> Delete company
              </Button>
            </>
          )}
        </div>
      </div>

      {data.tenant.deletedAt && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <span>
              This company was moved to the recycle bin on {formatDateTime(data.tenant.deletedAt)}. It can be restored for{' '}
              {data.graceDays ?? 30} days, after which it is deleted permanently and cannot be recovered.
            </span>
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (all-time)" value={formatMoney(data.totals.gmv)} icon={TrendingUp} delay={0} />
        <StatCard label="Revenue (30d)" value={formatMoney(data.totals.revenue30d)} icon={ShoppingCart} sub={`${formatNumber(data.totals.orders30d)} orders`} delay={1} />
        <StatCard label="Orders" value={formatNumber(data.counts.orders)} icon={ShoppingCart} delay={2} />
        <StatCard label="Customers" value={formatNumber(data.counts.customers)} icon={Users} delay={3} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Conversations" value={formatNumber(data.counts.conversations)} icon={MessageSquare} sub={`${formatNumber(data.counts.messages)} messages`} delay={0} />
        <StatCard label="Team members" value={formatNumber(data.counts.users)} icon={UserCheck} delay={1} />
        <StatCard label="AI tokens" value={formatNumber(data.totals.aiTokens)} icon={Zap} delay={2} />
        <StatCard label="AI cost" value={formatMoney(data.totals.aiCost)} icon={CreditCard} delay={3} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Products" value={formatNumber(data.inventory?.products ?? 0)} icon={Package} sub={`${formatNumber(data.inventory?.activeProducts ?? 0)} active`} delay={0} />
        <StatCard label="Total quantity" value={formatNumber(data.inventory?.quantity ?? 0)} icon={Layers} sub="Units in stock" delay={1} />
        <StatCard label="Inventory value" value={formatMoney(data.inventory?.value ?? 0)} icon={Banknote} sub="At retail price" delay={2} />
        <StatCard label="Low stock" value={formatNumber(data.inventory?.lowStock ?? 0)} icon={AlertTriangle} sub="5 or fewer units" delay={3} />
        <StatCard label="Riders" value={formatNumber(data.riders?.total ?? 0)} icon={Truck} sub={`${formatNumber(data.riders?.active ?? 0)} active, ${formatNumber(data.riders?.inactive ?? 0)} inactive`} delay={4} />
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Price</th>
                <th className="px-5 py-3 font-semibold">Stock</th>
                <th className="px-5 py-3 font-semibold">Value</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {(data.products ?? []).map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      {p.imageUrl && <img src={resolveMediaUrl(p.imageUrl)} alt="" className="h-8 w-8 rounded-md object-cover" />}
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{p.sku ?? '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{p.category ?? '—'}</td>
                  <td className="px-5 py-3 font-semibold">{formatMoney(p.price)}</td>
                  <td className="px-5 py-3">{formatNumber(p.stock)}</td>
                  <td className="px-5 py-3 font-semibold">{formatMoney(p.value ?? Number(p.price) * Number(p.stock))}</td>
                  <td className="px-5 py-3">
                    <Badge variant={p.isActive ? 'success' : 'secondary'}>{p.isActive ? 'Active' : 'Inactive'}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(data.products ?? []).length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">No products yet.</div>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <UserCheck className="h-4 w-4 text-primary" /> Team members
          </h3>
          <span className="text-xs text-muted-foreground">
            {(users.data ?? []).length} of {formatNumber(data.counts.users)} loaded
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Password</th>
              </tr>
            </thead>
            <tbody>
              {(users.data ?? []).map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                  <td className="px-5 py-3 font-medium">{u.firstName} {u.lastName}</td>
                  <td className="px-5 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-5 py-3 font-mono text-xs uppercase">{u.role}</td>
                  <td className="px-5 py-3">
                    <Badge variant={u.isActive ? 'success' : 'secondary'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => resetPw.mutate(u)}
                      disabled={resetPw.isPending}
                    >
                      <KeyRound className="h-3.5 w-3.5" /> Reset
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(users.data ?? []).length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">No team members yet.</div>
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-primary" /> Revenue — last 30 days
          </h3>
          <div className="mt-4 flex h-32 items-end gap-1">
            {data.series.map((s) => (
              <div key={s.date} className="group relative flex flex-1 flex-col items-center justify-end gap-1" title={`${s.date}: ${formatMoney(s.revenue)}`}>
                <div
                  className="w-full rounded-t bg-primary/70 transition-colors group-hover:bg-primary"
                  style={{ height: `${Math.max(2, (s.revenue / maxRevenue) * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">Daily order revenue (GHS) · {data.totals.orders30d} orders in range</p>
        </Card>

        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarDays className="h-4 w-4 text-primary" /> Breakdown
          </h3>
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Connected channels</p>
              <div className="mt-2 space-y-1.5">
                {(data.channelConnections ?? []).length === 0 && (
                  <p className="text-xs text-muted-foreground">No channel accounts connected.</p>
                )}
                {(data.channelConnections ?? []).map((c) => {
                  const live = c.enabled && String(c.status).toLowerCase() === 'connected'
                  return (
                    <div key={`${c.channel}-${c.displayName}`} className="flex items-center gap-2 text-sm">
                      <ChannelIcon channel={c.channel} className="h-4 w-4" />
                      <span className="flex-1 truncate text-muted-foreground">
                        {c.displayName || CHANNEL_LABELS[c.channel] || c.channel}
                      </span>
                      <Badge variant={live ? 'success' : c.configured ? 'secondary' : 'warning'}>
                        {live ? 'Live' : c.configured ? 'Configured' : 'Needs setup'}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Channels</p>
              <div className="mt-2 space-y-1.5">
                {data.channels.length === 0 && <p className="text-xs text-muted-foreground">No conversations yet.</p>}
                {data.channels.map((c) => (
                  <div key={c.channel} className="flex items-center gap-2 text-sm">
                    <span className="flex-1 capitalize text-muted-foreground">{c.channel}</span>
                    <span className="font-semibold">{formatNumber(c.count)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Order status</p>
              <div className="mt-2 space-y-1.5">
                {data.orderStatuses.length === 0 && <p className="text-xs text-muted-foreground">No orders yet.</p>}
                {data.orderStatuses.map((s) => (
                  <div key={s.status} className="flex items-center gap-2 text-sm">
                    <span className="flex-1 text-muted-foreground">{s.status}</span>
                    <span className="font-semibold">{formatNumber(s.count)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!remove.isPending) {
            setDeleteOpen(false)
            setDeleteTyped('')
          }
        }}
        title="Move company to the recycle bin"
        description="The company is locked out immediately but kept for the restore window."
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span>
                Moving <span className="font-semibold">{data.tenant.name}</span> to the recycle bin cuts off access to its
                team right away. Its customers, orders, conversations, products and invoices are kept, and it can be
                restored for {data.graceDays ?? 30} days before it is deleted permanently.
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Download a copy first if you may need this data later.</p>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => exportData.mutate()}
              disabled={exportData.isPending}
            >
              {exportData.isPending ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />} Download export
            </Button>
          </div>
          <div>
            <Label htmlFor="confirm-delete">Type <span className="font-semibold">{data.tenant.name}</span> to confirm</Label>
            <Input
              id="confirm-delete"
              value={deleteTyped}
              onChange={(e) => setDeleteTyped(e.target.value)}
              placeholder={data.tenant.name}
              className="mt-1.5"
              autoComplete="off"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={remove.isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="gap-1.5"
              disabled={deleteTyped !== data.tenant.name || remove.isPending}
              onClick={() => remove.mutate(deleteTyped)}
            >
              {remove.isPending ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              Move to recycle bin
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={purgeOpen}
        onClose={() => {
          if (!purge.isPending) {
            setPurgeOpen(false)
            setPurgeTyped('')
          }
        }}
        title="Delete company permanently"
        description="This erases the company and all of its data for good."
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <p className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span>
                This will irreversibly erase <span className="font-semibold">{data.tenant.name}</span> and everything it
                holds: team members, customers, orders, conversations, messages, tickets, campaigns, invoices and its
                subscription. There is no restore after this.
              </span>
            </p>
          </div>
          <div>
            <Label htmlFor="confirm-purge">
              Type <span className="font-semibold">DELETE {data.tenant.name}</span> to confirm
            </Label>
            <Input
              id="confirm-purge"
              value={purgeTyped}
              onChange={(e) => setPurgeTyped(e.target.value)}
              placeholder={`DELETE ${data.tenant.name}`}
              className="mt-1.5"
              autoComplete="off"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPurgeOpen(false)} disabled={purge.isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="gap-1.5"
              disabled={purgeTyped !== `DELETE ${data.tenant.name}` || purge.isPending}
              onClick={() => purge.mutate(purgeTyped)}
            >
              {purge.isPending ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              Delete permanently
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

function OrdersTab() {
  const [view, setView] = useState('sales')
  const [range, setRange] = useState('30')
  const [grain, setGrain] = useState('day')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [payment, setPayment] = useState('')

  const salesQ = useQuery({
    queryKey: ['admin', 'sales', { range, grain }],
    queryFn: () => api.get(`/admin/sales?days=${range}&groupBy=${grain}`),
    enabled: view === 'sales'
  })

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'orders', { page, search, status, payment }],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' })
      if (search) params.set('search', search)
      if (status) params.set('status', status)
      if (payment) params.set('paymentStatus', payment)
      return api.get(`/admin/orders?${params.toString()}`)
    },
    enabled: view === 'transactions'
  })

  const orders = data?.data ?? []
  const sales = salesQ.data
  const salesRows = sales?.data ?? []
  const salesSummary = sales?.summary

  const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

  const qc = useQueryClient()
  const [clearOpen, setClearOpen] = useState(false)
  const [clearTenantId, setClearTenantId] = useState('')
  const [clearTyped, setClearTyped] = useState('')

  const companiesQ = useQuery({
    queryKey: ['admin', 'companies', 'clear-selector'],
    queryFn: () => api.get('/admin/companies?limit=1000'),
    enabled: clearOpen
  })

  const clearTenant = companiesQ.data?.data?.find((c) => c.id === clearTenantId)
  const clearExpected = clearTenant?.slug ? `CLEAR_${String(clearTenant.slug).toUpperCase()}` : ''

  const clearOrders = useMutation({
    mutationFn: () => api.post(`/admin/tenants/${clearTenantId}/orders/clear`, { confirm: clearTyped }),
    onSuccess: (r) => {
      const counts = r?.counts ?? {}
      toast.success(
        `Cleared ${r?.deleted ?? 0} records for ${clearTenant?.name ?? 'the company'} ` +
        `(${counts.orders ?? 0} orders, ${counts.paymentAttempts ?? 0} payment attempts, ` +
        `${counts.momoClaims ?? 0} MoMo claims, ${counts.deliveryEvents ?? 0} delivery events)`
      )
      void qc.invalidateQueries({ queryKey: ['admin', 'orders'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'company-report'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'companies'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'analytics'] })
      setClearOpen(false)
      setClearTenantId('')
      setClearTyped('')
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Clear failed')
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Sales</h2>
          <p className="text-sm text-muted-foreground">What each seller has taken on the platform, day by day — totals per seller, not individual line items.</p>
        </div>
        <div className="inline-flex rounded-lg border border-border p-0.5">
          <button
            onClick={() => setView('sales')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${view === 'sales' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Sales by seller
          </button>
          <button
            onClick={() => setView('transactions')}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${view === 'transactions' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            All orders
          </button>
        </div>
      </div>

      {view === 'sales' ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total sales" value={<AnimatedNumber value={salesSummary?.grossSales ?? 0} format={(n) => formatMoney(n)} />} icon={Banknote} sub={`Last ${range} days`} delay={0} />
            <StatCard label="Collected" value={<AnimatedNumber value={salesSummary?.paidSales ?? 0} format={(n) => formatMoney(n)} />} icon={Wallet} sub="Paid orders only" delay={1} />
            <StatCard label="Outstanding" value={<AnimatedNumber value={salesSummary?.grossSalesUncollected ?? 0} format={(n) => formatMoney(n)} />} icon={Hourglass} sub="Sold, not yet collected" delay={2} />
            <StatCard label="Sellers with sales" value={<AnimatedNumber value={salesSummary?.sellersWithSales ?? 0} format={(n) => formatNumber(n)} />} icon={Building2} sub={`${formatNumber(salesSummary?.orders ?? 0)} orders`} delay={3} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={range}
              onChange={(v) => setRange(v)}
              options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }, { value: '90', label: 'Last 90 days' }]}
              className="w-40"
            />
            <div className="inline-flex rounded-lg border border-border p-0.5">
              <button
                onClick={() => setGrain('day')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${grain === 'day' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                Daily
              </button>
              <button
                onClick={() => setGrain('seller')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${grain === 'seller' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                By seller
              </button>
            </div>
            <Button variant="outline" size="sm" className="ml-auto gap-1.5" onClick={() => setClearOpen(true)}>
              <Trash2 className="h-4 w-4" /> Clear orders
            </Button>
          </div>

          {salesQ.isError ? (
            <ErrorState description="We couldn't load sales. Please try again." onRetry={() => salesQ.refetch()} />
          ) : salesQ.isLoading ? (
            <Card className="p-6">
              <TableSkeleton rows={6} cols={6} />
            </Card>
          ) : salesRows.length === 0 ? (
            <EmptyState title="No sales in this period" description="Widen the date range or check back once sellers start receiving orders." />
          ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                      {grain === 'day' && <th className="px-5 py-3 font-semibold">Date</th>}
                      <th className="px-5 py-3 font-semibold">Seller</th>
                      <th className="px-5 py-3 font-semibold">Orders</th>
                      <th className="px-5 py-3 font-semibold">Total sales</th>
                      <th className="px-5 py-3 font-semibold">Collected</th>
                      <th className="px-5 py-3 font-semibold">Outstanding</th>
                      <th className="px-5 py-3 font-semibold">Avg order</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesRows.map((r) => (
                      <tr key={`${r.tenantId}-${r.day ?? 'all'}`} className="border-b border-border last:border-0 hover:bg-muted/40">
                        {grain === 'day' && <td className="px-5 py-3 text-muted-foreground">{fmtDay(r.day)}</td>}
                        <td className="px-5 py-3 font-medium">{r.companyName}</td>
                        <td className="px-5 py-3 text-muted-foreground">{formatNumber(r.revenueOrders)}</td>
                        <td className="px-5 py-3 font-semibold">
                          {formatMoney(r.grossSales)} <span className="text-xs font-normal text-muted-foreground">{r.currency}</span>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{formatMoney(r.paidSales)}</td>
                        <td className="px-5 py-3 text-muted-foreground">{formatMoney(r.grossSales - r.paidSales)}</td>
                        <td className="px-5 py-3 text-muted-foreground">{formatMoney(r.averageOrderValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Order value" value={<AnimatedNumber value={data?.summary.valueExcludingCancellations ?? 0} format={(n) => formatMoney(n)} />} icon={Banknote} sub="Excluding cancellations" delay={0} />
            <StatCard label="Orders" value={<AnimatedNumber value={data?.summary.total ?? 0} format={(n) => formatNumber(n)} />} icon={ShoppingBag} sub="All companies" delay={1} />
            <StatCard label="Pending" value={<AnimatedNumber value={data?.summary.pending ?? 0} format={(n) => formatNumber(n)} />} icon={Hourglass} sub="Awaiting confirmation" delay={2} />
            <StatCard label="Collected" value={<AnimatedNumber value={data?.summary.paid ?? 0} format={(n) => formatNumber(n)} />} icon={Wallet} sub="Paid orders" delay={3} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search order #..."
                aria-label="Search orders"
                className="w-56 pl-9"
              />
            </div>
            <Select
              value={status}
              onChange={(v) => {
                setStatus(v)
                setPage(1)
              }}
              options={[{ value: '', label: 'All statuses' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s.replaceAll('_', ' ') }))]}
              className="w-40"
            />
            <Select
              value={payment}
              onChange={(v) => {
                setPayment(v)
                setPage(1)
              }}
              options={[{ value: '', label: 'All payments' }, ...PAYMENT_STATUSES.map((s) => ({ value: s, label: s.replaceAll('_', ' ') }))]}
              className="w-40"
            />
            <Button variant="outline" size="sm" className="ml-auto gap-1.5" onClick={() => setClearOpen(true)}>
              <Trash2 className="h-4 w-4" /> Clear orders
            </Button>
          </div>

          {isError ? (
            <ErrorState description="We couldn't load orders. Please try again." onRetry={() => refetch()} />
          ) : isLoading ? (
            <Card className="p-6">
              <TableSkeleton rows={6} cols={7} />
            </Card>
          ) : orders.length === 0 ? (
            <EmptyState title="No orders found" description="Try a different search or filter." />
          ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-3 font-semibold">Order</th>
                      <th className="px-5 py-3 font-semibold">Company</th>
                      <th className="px-5 py-3 font-semibold">Customer</th>
                      <th className="px-5 py-3 font-semibold">Total</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold">Payment</th>
                      <th className="px-5 py-3 font-semibold">Source</th>
                      <th className="px-5 py-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id} className="border-b border-border last:border-0 hover:bg-muted/40">
                        <td className="px-5 py-3 font-semibold">{o.orderNumber}</td>
                        <td className="px-5 py-3 text-muted-foreground">{o.companyName}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar name={o.customerName} size="sm" />
                            <span>{o.customerName ?? 'Walk-in'}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 font-semibold">{formatMoney(o.total)}</td>
                        <td className="px-5 py-3">
                          <Badge variant={ORDER_STATUS_VARIANT[o.status] ?? 'secondary'}>{o.status.replaceAll('_', ' ')}</Badge>
                        </td>
                        <td className="px-5 py-3">
                          <Badge variant={ORDER_PAYMENT_VARIANT[o.paymentStatus] ?? 'secondary'}>{o.paymentStatus.replaceAll('_', ' ')}</Badge>
                        </td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-xs capitalize text-muted-foreground">
                            <ChannelIcon channel={o.source ?? 'manual'} className="h-3.5 w-3.5" />
                            {o.source ?? 'manual'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{formatDateTime(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data?.meta?.totalPages > 1 && (
                <div className="flex justify-end border-t border-border px-5 py-3">
                  <Pagination page={data.meta.page} totalPages={data.meta.totalPages} total={data.meta.total} onPageChange={setPage} />
                </div>
              )}
            </Card>
          )}
        </>
      )}

      <Dialog
        open={clearOpen}
        onClose={() => {
          if (!clearOrders.isPending) {
            setClearOpen(false)
            setClearTenantId('')
            setClearTyped('')
          }
        }}
        title="Clear all orders for a company"
        description="Erases every order plus its payment attempts, MoMo claims and delivery events for one company."
      >
        <div className="space-y-4">
          <Select
            value={clearTenantId}
            onChange={(v) => {
              setClearTenantId(v)
              setClearTyped('')
            }}
            options={[
              { value: '', label: 'Select a company...' },
              ...(companiesQ.data?.data ?? []).map((c) => ({ value: c.id, label: `${c.name} (@${c.slug ?? 'no-slug'})` }))
            ]}
            aria-label="Company to clear"
          />
          {clearTenant && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <p className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <span>
                  This deletes every order, payment attempt, MoMo claim and delivery event for{' '}
                  <span className="font-semibold">{clearTenant.name}</span>. It cannot be undone.
                  The subscription, billing invoices, products, customers and conversations are untouched.
                </span>
              </p>
            </div>
          )}
          <div>
            <Label htmlFor="confirm-clear">
              Type <span className="font-semibold">{clearExpected || 'CLEAR_<SLUG>'}</span> to confirm
            </Label>
            <Input
              id="confirm-clear"
              value={clearTyped}
              onChange={(e) => setClearTyped(e.target.value)}
              placeholder={clearExpected || 'CLEAR_<SLUG>'}
              className="mt-1.5"
              autoComplete="off"
              disabled={!clearTenant}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setClearOpen(false)} disabled={clearOrders.isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="gap-1.5"
              disabled={!clearExpected || clearTyped !== clearExpected || clearOrders.isPending}
              onClick={() => clearOrders.mutate()}
            >
              {clearOrders.isPending ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              Clear all orders
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

function AnalyticsTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => api.get('/admin/analytics')
  })

  if (isError)
    return (
      <ErrorState description="We couldn't load platform analytics. Please try again." onRetry={() => refetch()} />
    )
  if (isLoading || !data) return <PageLoader label="Crunching platform numbers" />

  const salesData = data.series.orders.map((s) => ({ date: s.date, revenue: s.value }))
  const convData = data.conversations.series.map((s) => ({ date: s.date, conversations: s.count }))
  const totalRevenue = data.series.orders.reduce((s, p) => s + p.value, 0)
  const peakHour = data.busiestHours.reduce((max, h) => (h.count > max.count ? h : max), { hour: 0, count: 0 })
  const pieData = data.topProducts.slice(0, 6).map((p) => ({ name: p.name, value: p.sales }))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Analytics</h2>
        <p className="text-sm text-muted-foreground">Sales, conversations and customer behaviour across your channels — all companies.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (30d)" value={<AnimatedNumber value={totalRevenue} format={(n) => formatMoney(n)} />} icon={Trophy} delay={0} />
        <StatCard label="Conversations (30d)" value={<AnimatedNumber value={data.conversations.conversations30d} format={(n) => formatNumber(n)} />} icon={MessageSquare} delay={1} />
        <StatCard label="Retention rate" value={<AnimatedNumber value={data.retention.retentionRate} format={(n) => formatPercent(n)} />} icon={Repeat} sub={`${data.retention.repeatCustomers} repeat customers`} delay={2} />
        <StatCard label="Customers at risk" value={<AnimatedNumber value={data.customersAtRisk} format={(n) => formatNumber(n)} />} icon={UserX} sub="No order in 30 days" delay={3} />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Sales performance</h3>
            <p className="text-xs text-muted-foreground">Last 30 days · all companies</p>
          </div>
          <span className="text-xs font-semibold text-success">{formatMoney(totalRevenue)}</span>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={salesData} margin={{ left: -6, right: 8, top: 4 }}>
            <defs>
              <linearGradient id="admin-analytics-sales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={32} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatMoney(v)} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} />
            <Tooltip formatter={(value) => formatMoney(Number(value))} labelFormatter={(l) => new Date(String(l)).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long' })} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
            <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} fill="url(#admin-analytics-sales)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5">
          <h3 className="font-semibold">New conversations</h3>
          <p className="text-xs text-muted-foreground">Per day in range</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={convData} margin={{ left: -20, right: 4, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} minTickGap={36} />
              <YAxis tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.4 }} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="conversations" fill="var(--primary)" radius={[4, 4, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Revenue by product</h3>
          <p className="text-xs text-muted-foreground">Top sellers share · 30d</p>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3} strokeWidth={0}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatMoney(Number(value))} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No sales" className="py-10" />
          )}
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {data.topProducts.slice(0, 4).map((p, i) => (
              <Badge key={p.id} variant="outline" className="gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                {p.name}
              </Badge>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Busiest hours</h3>
          <p className="text-xs text-muted-foreground">When customers message</p>
          <div className="mt-4 flex h-[160px] items-end gap-1">
            {data.busiestHours.map((h) => (
              <div key={h.hour} className="group flex flex-1 flex-col items-center" title={`${h.hour}:00 — ${h.count}`}>
                <div
                  className="w-full rounded-t bg-primary/70 transition-all group-hover:bg-primary"
                  style={{ height: `${Math.max(4, (h.count / Math.max(...data.busiestHours.map((p) => p.count), 1)) * 140)}px` }}
                />
              </div>
            ))}
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> Peak at {peakHour.hour}:00 with {peakHour.count} messages
          </p>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-5">
          <h3 className="font-semibold">Top products</h3>
          <p className="text-xs text-muted-foreground">By units sold · 30d</p>
          <div className="mt-4 space-y-3">
            {data.topProducts.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.quantity} sold</p>
                </div>
                <span className="text-sm font-semibold">{formatMoney(p.sales)}</span>
              </div>
            ))}
            {data.topProducts.length === 0 && <EmptyState title="No sales yet" className="py-6" />}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Customer retention</h3>
          <p className="text-xs text-muted-foreground">Repeat purchase behaviour · 30d</p>
          <div className="mt-6 flex flex-col items-center">
            <div className="relative flex h-32 w-32 items-center justify-center">
              <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(var(--primary) ${data.retention.retentionRate}%, var(--muted) 0)` }} />
              <div className="absolute inset-3 flex flex-col items-center justify-center rounded-full bg-card">
                <span className="text-2xl font-bold">{formatPercent(data.retention.retentionRate)}</span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">repeat rate</span>
              </div>
            </div>
            <div className="mt-4 grid w-full grid-cols-2 gap-3 text-center">
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-lg font-bold">{data.retention.repeatCustomers}</p>
                <p className="text-[11px] text-muted-foreground">Repeat buyers</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <p className="text-lg font-bold">{data.retention.customersWithOrders}</p>
                <p className="text-[11px] text-muted-foreground">Buyers in range</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

function AITab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => api.get('/admin/analytics')
  })

  if (isError)
    return (
      <ErrorState description="We couldn't load AI usage. Please try again." onRetry={() => refetch()} />
    )
  if (isLoading || !data) return <PageLoader label="Loading AI usage" />

  const providers = data.ai.byProvider
  const maxCalls = Math.max(1, ...providers.map((p) => p.calls))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">AI agent</h2>
        <p className="text-sm text-muted-foreground">Platform-wide AI assistant usage across all companies.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="AI calls" value={<AnimatedNumber value={data.ai.calls} format={(n) => formatNumber(n)} />} icon={Zap} sub="Total requests" delay={0} />
        <StatCard label="Tokens used" value={<AnimatedNumber value={data.ai.totalTokens} format={(n) => formatNumber(n)} />} icon={Sparkles} sub="Across all models" delay={1} />
        <StatCard label="AI cost" value={<AnimatedNumber value={data.ai.totalCost} format={(n) => formatMoney(n)} />} icon={CreditCard} sub="All-time spend" delay={2} />
        <StatCard label="Models" value={<AnimatedNumber value={providers.length} format={(n) => formatNumber(n)} />} icon={Bot} sub="Providers in use" delay={3} />
      </div>

      <Card className="p-5">
        <h3 className="font-semibold">Usage by provider</h3>
        <p className="text-xs text-muted-foreground">Calls, tokens and cost per model provider</p>
        {providers.length === 0 ? (
          <EmptyState title="No AI usage yet" description="The AI assistant hasn't handled any requests yet." className="py-10" />
        ) : (
          <div className="mt-4 space-y-4">
            {providers.map((p) => (
              <div key={p.provider} className="flex items-center gap-4">
                <div className="w-32 shrink-0">
                  <Badge variant="outline">{PROVIDER_LABELS[p.provider] ?? p.provider}</Badge>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{formatNumber(p.calls)} calls</span>
                    <span>{formatNumber(p.tokens)} tokens · {formatMoney(p.cost)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((p.calls / maxCalls) * 100)}%` }} />
                  </div>
                </div>
                <div className="w-24 shrink-0 text-right text-sm font-semibold">{formatMoney(p.cost)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function ChannelsTab() {
  const [connectionSearch, setConnectionSearch] = useState('')
  const [connectionChannel, setConnectionChannel] = useState('')
  const [connectionPage, setConnectionPage] = useState(1)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => api.get('/admin/analytics')
  })
  const connectionParams = new URLSearchParams({ page: String(connectionPage), limit: '25' })
  if (connectionSearch) connectionParams.set('search', connectionSearch)
  if (connectionChannel) connectionParams.set('channel', connectionChannel)
  const connectionsQ = useQuery({
    queryKey: ['admin', 'channel-connections', connectionPage, connectionSearch, connectionChannel],
    queryFn: () => api.get(`/admin/channels?${connectionParams.toString()}`),
    placeholderData: (previous) => previous
  })

  if (isError)
    return (
      <ErrorState description="We couldn't load channels. Please try again." onRetry={() => refetch()} />
    )
  if (isLoading || !data) return <PageLoader label="Loading channels" />

  const connections = connectionsQ.data?.data ?? []
  const connectionMeta = connectionsQ.data?.meta ?? {}
  const connectionOptions = [{ value: '', label: 'All channels' }, ...CHANNELS.map((c) => ({ value: c.key, label: c.label }))]

  const convMap = new Map(data.conversationsByChannel.map((c) => [c.channel, c.count]))
  const totalConversations = data.conversationsByChannel.reduce((s, c) => s + c.count, 0)
  const totalConnected = data.channels.reduce((s, c) => s + c.connected, 0)
  const totalConfigured = data.channels.reduce((s, c) => s + c.configured, 0)
  const maxConversations = Math.max(1, ...data.conversationsByChannel.map((c) => c.count))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Channels</h2>
        <p className="text-sm text-muted-foreground">Connected sales & support channels across all companies.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Connected" value={<AnimatedNumber value={totalConnected} format={(n) => formatNumber(n)} />} icon={CheckCircle2} sub="Live connections" delay={0} />
        <StatCard label="Configured" value={<AnimatedNumber value={totalConfigured} format={(n) => formatNumber(n)} />} icon={Plug} sub="Across all companies" delay={1} />
        <StatCard label="Conversations" value={<AnimatedNumber value={totalConversations} format={(n) => formatNumber(n)} />} icon={Share2} sub="All-time" delay={2} />
        <StatCard label="Channels" value={<AnimatedNumber value={data.channels.length} format={(n) => formatNumber(n)} />} icon={Share2} sub="Distinct types" delay={3} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.channels.map((ch) => {
          const convs = convMap.get(ch.channel) ?? 0
          return (
            <Card key={ch.channel} className="flex flex-col p-5">
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40">
                  <ChannelIcon channel={ch.channel} className="h-5 w-5" />
                </div>
                {ch.connected > 0 ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </Badge>
                ) : (
                  <Badge variant="secondary">Not connected</Badge>
                )}
              </div>
              <h3 className="mt-4 font-semibold">{CHANNEL_LABELS[ch.channel] ?? ch.channel}</h3>
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Connections</span>
                  <span className="font-semibold">{formatNumber(ch.connected)} / {formatNumber(ch.configured)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Conversations</span>
                  <span className="font-semibold">{formatNumber(convs)}</span>
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((convs / maxConversations) * 100)}%` }} />
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">Share of platform conversations</p>
            </Card>
          )
        })}
        {data.channels.length === 0 && (
          <Card className="p-5 sm:col-span-2 xl:col-span-3">
            <EmptyState title="No channels connected" description="No company has connected a channel yet." className="py-10" />
          </Card>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="space-y-4 border-b border-border p-5">
          <div>
            <h3 className="font-semibold">Channel accounts</h3>
            <p className="text-sm text-muted-foreground">
              Every saved channel connection, with the company that owns it.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={connectionSearch}
              onChange={(e) => {
                setConnectionSearch(e.target.value)
                setConnectionPage(1)
              }}
              placeholder="Search company, account or channel"
              aria-label="Search channel accounts"
              className="sm:max-w-xs"
            />
            <Select
              value={connectionChannel}
              onChange={(value) => {
                setConnectionChannel(value)
                setConnectionPage(1)
              }}
              options={connectionOptions}
              aria-label="Filter by channel"
              className="sm:w-52"
            />
          </div>
        </div>
        {connectionsQ.isLoading ? (
          <div className="flex items-center justify-center p-8">
            <Spinner />
          </div>
        ) : connectionsQ.isError ? (
          <div className="p-5">
            <ErrorState description="We couldn't load channel accounts." onRetry={() => connectionsQ.refetch()} />
          </div>
        ) : connections.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No channel accounts" description="No company has saved a channel connection yet." className="py-8" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Company</th>
                    <th className="px-5 py-3 font-medium">Channel</th>
                    <th className="px-5 py-3 font-medium">Account</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Last connected</th>
                  </tr>
                </thead>
                <tbody>
                  {connections.map((row) => {
                    const live = row.enabled && String(row.status).toLowerCase() === 'connected'
                    return (
                      <tr key={`${row.tenantId}-${row.channel}-${row.displayName}`} className="border-b border-border last:border-0 hover:bg-muted/40">
                        <td className="px-5 py-3">
                          <p className="font-medium">{row.tenant}</p>
                          <p className="text-xs text-muted-foreground">@{row.slug}</p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <ChannelIcon channel={row.channel} className="h-4 w-4" />
                            <span>{CHANNEL_LABELS[row.channel] ?? row.channel}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{row.displayName || '—'}</td>
                        <td className="px-5 py-3">
                          <Badge variant={live ? 'success' : row.configured ? 'secondary' : 'warning'}>
                            {live ? 'Live' : row.configured ? 'Configured' : 'Needs setup'}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {row.lastConnectedAt ? formatDateTime(row.lastConnectedAt) : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3">
              <Pagination
                page={connectionMeta.page ?? 1}
                totalPages={connectionMeta.totalPages ?? 1}
                total={connectionMeta.total ?? 0}
                onPageChange={setConnectionPage}
              />
            </div>
          </>
        )}
      </Card>
    </div>
  )
}

function CampaignsTab() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: () => api.get('/admin/analytics')
  })

  if (isError)
    return (
      <ErrorState description="We couldn't load campaigns. Please try again." onRetry={() => refetch()} />
    )
  if (isLoading || !data) return <PageLoader label="Loading campaigns" />

  const campaigns = data.campaigns

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Campaigns</h2>
        <p className="text-sm text-muted-foreground">Broadcasts dispatched to customer segments — across all companies.</p>
      </div>

      {campaigns?.supported === false ? (
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col items-center justify-center py-8 text-center sm:py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted sm:h-14 sm:w-14">
              <Megaphone className="h-6 w-6 text-muted-foreground sm:h-7 sm:w-7" />
            </div>
            <h3 className="mt-4 text-lg font-semibold sm:text-xl">Campaign data is not available yet</h3>
            <p className="mt-2 max-w-lg text-sm text-muted-foreground sm:text-base">
              {campaigns.note || 'Campaign broadcasting is not connected to the platform yet, so no delivery data is recorded.'}
            </p>
          </div>
        </Card>
      ) : (
        <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Campaigns" value={<AnimatedNumber value={campaigns.count} format={(n) => formatNumber(n)} />} icon={Megaphone} sub="All-time" delay={0} />
        <StatCard label="Recipients targeted" value={<AnimatedNumber value={campaigns.recipients} format={(n) => formatNumber(n)} />} icon={Users} sub="Across all campaigns" delay={1} />
        <StatCard label="Messages sent" value={<AnimatedNumber value={campaigns.sent} format={(n) => formatNumber(n)} />} icon={Send} sub="Delivered so far" delay={2} />
        <StatCard label="Failed deliveries" value={<AnimatedNumber value={campaigns.failed} format={(n) => formatNumber(n)} />} icon={XCircle} sub="Needs attention" delay={3} />
      </div>

      <Card className="p-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <CalendarClock className="h-4 w-4 text-primary" /> Campaign status breakdown
        </h3>
        <p className="text-xs text-muted-foreground">Recipients and delivery across campaign states</p>
        {campaigns.byStatus.length === 0 ? (
          <EmptyState title="No campaigns yet" description="Companies haven't run any broadcasts yet." className="py-10" />
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {campaigns.byStatus.map((s) => (
              <div key={s.status} className="rounded-xl border border-border bg-background/60 p-4">
                <div className="flex items-center justify-between">
                  <Badge variant={CAMPAIGN_STATUS_VARIANT[s.status] ?? 'secondary'}>{s.status.replaceAll('_', ' ')}</Badge>
                  <span className="text-2xl font-bold">{formatNumber(s.count)}</span>
                </div>
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>Recipients</span>
                      <span className="font-semibold text-foreground">{formatNumber(s.recipients)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Sent</span>
                      <span className="font-semibold text-foreground">{formatNumber(s.sent)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Failed</span>
                      <span className="font-semibold text-foreground">{formatNumber(s.failed)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        </>
      )}
    </div>
  )
}
