import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BookOpen, Building2, CreditCard, FileCheck2, Flag, HardDrive, LifeBuoy, LogOut, Scale, Search, Shield, Users } from "lucide-react";
import { api } from "../../service/api";
import useAuthStore from "../../Store/AuthStore";
import { ErrorState, PageLoader } from "../../Components/ui";

const tabs = [
  { id: "overview", label: "Overview", icon: Shield },
  { id: "tenants", label: "Firms & Lawyers", icon: Building2 },
  { id: "sources", label: "Legal Sources", icon: BookOpen },
  { id: "billing", label: "Plans & Billing", icon: CreditCard },
  { id: "health", label: "System Health", icon: HardDrive },
  { id: "support", label: "Support & Audit", icon: LifeBuoy },
];
const fmtDate = (v) => { if (!v) return "—"; const d = new Date(Number(v) * 1000); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString(); };
const money = (v, c = "GHS") => `${c} ${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const Pill = ({ tone = "neutral", children }) => <span className={`pa-pill ${tone}`}>{children}</span>;
const Stat = ({ label, value, sub, icon: Icon }) => (<div className="pa-stat"><div className="pa-stat-top"><span>{label}</span><Icon size={16} /></div><div className="pa-stat-value">{value}</div>{sub ? <div className="pa-stat-sub">{sub}</div> : null}</div>);
const Panel = ({ title, action, children }) => (<section className="pa-panel"><div className="pa-panel-head"><h2>{title}</h2>{action}</div>{children}</section>);

export default function LegalAdminWorkspace() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const logout = useAuthStore((s) => s.logout);
  const [tab, setTab] = useState("overview");
  const [q, setQ] = useState("");
  const enabled = profile?.accountRole === "admin";
  const overview = useQuery({ queryKey: ["pa", "overview"], queryFn: () => api.get("/admin/platform/overview"), enabled });
  const tenants = useQuery({ queryKey: ["pa", "tenants", q], queryFn: () => api.get(`/admin/platform/tenants${q ? `?search=${encodeURIComponent(q)}` : ""}`), enabled: enabled && (tab === "tenants" || tab === "overview") });
  const sources = useQuery({ queryKey: ["pa", "sources"], queryFn: () => api.get("/admin/platform/sources"), enabled: enabled && tab === "sources" });
  const health = useQuery({ queryKey: ["pa", "health"], queryFn: () => api.get("/admin/platform/health"), enabled: enabled && (tab === "health" || tab === "overview") });
  const support = useQuery({ queryKey: ["pa", "support"], queryFn: () => api.get("/admin/platform/support"), enabled: enabled && tab === "support" });
  const billing = useQuery({ queryKey: ["pa", "billing"], queryFn: () => api.get("/admin/platform/billing"), enabled: enabled && tab === "billing" });
  const tenantRows = useMemo(() => tenants.data?.items || [], [tenants.data]);

  if (!user || profile?.accountRole !== "admin") return <div className="pa-shell pa-center"><div className="pa-empty"><Shield size={28} /><h1>Administrator access required</h1><p>Sign in with a platform administrator account.</p></div></div>;
  if (overview.isLoading) return <PageLoader label="Loading platform console" />;
  if (overview.isError) return <ErrorState description={overview.error?.message || "Could not load platform console."} onRetry={() => overview.refetch()} />;
  const data = overview.data || {}; const k = data.kpis || {};

  return (
    <div className="pa-shell">
      <style>{`
        .pa-shell{min-height:100vh;background:#f4f6f8;color:#17212b;font-family:Georgia,"Times New Roman",serif}
        .pa-center{display:grid;place-items:center}.pa-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;padding:28px 28px 10px;border-bottom:1px solid #dbe2e8;background:#fbfcfd}
        .pa-brand{display:flex;gap:14px;align-items:flex-start}.pa-mark{width:42px;height:42px;border-radius:10px;background:#1f3a5f;color:#fff;display:grid;place-items:center}
        .pa-kicker{font:600 11px/1.2 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#5b6b7c;margin-bottom:6px}.pa-top h1{margin:0;font-size:30px;line-height:1.15;color:#152332}
        .pa-sub{margin:8px 0 0;max-width:760px;font:14px/1.7 Arial,sans-serif;color:#5b6b7c}.pa-top-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
        .pa-user{font:13px/1.4 Arial,sans-serif;color:#5b6b7c}.pa-btn{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid #cfd8e1;border-radius:8px;background:#fff;color:#1f3a5f;font:600 13px/1 Arial,sans-serif;cursor:pointer}
        .pa-layout{display:grid;grid-template-columns:240px minmax(0,1fr);min-height:calc(100vh - 110px)}.pa-nav{padding:18px;border-right:1px solid #dbe2e8;background:#f8fafb}
        .pa-nav button{width:100%;display:flex;align-items:center;gap:10px;padding:11px 12px;margin-bottom:6px;border:1px solid transparent;border-radius:8px;background:transparent;color:#445464;font:600 13px/1.2 Arial,sans-serif;cursor:pointer;text-align:left}
        .pa-nav button.active{background:#eaf1f8;border-color:#cddae7;color:#1f3a5f}.pa-main{padding:24px 28px 40px}
        .pa-note{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:1px solid #d7e3cf;border-radius:10px;background:#f5f9f2;color:#49603b;font:13px/1.6 Arial,sans-serif;margin-bottom:18px}
        .pa-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:18px}.pa-stat{background:#fff;border:1px solid #dbe2e8;border-radius:10px;padding:16px}
        .pa-stat-top{display:flex;justify-content:space-between;gap:10px;color:#5b6b7c;font:600 12px/1.2 Arial,sans-serif;text-transform:uppercase}.pa-stat-value{margin-top:12px;font-size:28px;color:#152332}.pa-stat-sub{margin-top:6px;font:12px/1.5 Arial,sans-serif;color:#6a7785}
        .pa-panel{background:#fff;border:1px solid #dbe2e8;border-radius:10px;margin-bottom:18px;overflow:hidden}.pa-panel-head{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:14px 16px;border-bottom:1px solid #e3e9ee;background:#fbfcfd}
        .pa-panel-head h2{margin:0;font:700 15px/1.2 Arial,sans-serif;color:#1f3347}.pa-table{width:100%;border-collapse:collapse;font:13px/1.5 Arial,sans-serif}
        .pa-table th{padding:11px 14px;text-align:left;font-size:11px;text-transform:uppercase;color:#5f6d7c;background:#f7f9fb;border-bottom:1px solid #e3e9ee}.pa-table td{padding:12px 14px;border-bottom:1px solid #edf1f4;color:#2a3642;vertical-align:middle}
        .pa-muted{color:#687684}.pa-pill{display:inline-flex;padding:4px 9px;border-radius:999px;font:700 11px/1 Arial,sans-serif;background:#eef2f6;color:#4f6070}.pa-pill.good{background:#eaf5ee;color:#1f6a45}.pa-pill.warn{background:#fbf3df;color:#8a5b12}.pa-pill.bad{background:#f9ecea;color:#a13a2f}
        .pa-search{min-width:280px;padding:9px 12px;border:1px solid #ccd7e2;border-radius:8px;font:13px/1.2 Arial,sans-serif}.pa-empty{padding:28px;text-align:center;color:#667584;font:14px/1.6 Arial,sans-serif}.pa-empty h1{margin:12px 0 6px;font-size:24px;color:#1f3347}
        .pa-kpis-note{font:12px/1.5 Arial,sans-serif;color:#6a7785}
        @media (max-width:900px){.pa-layout{grid-template-columns:1fr}.pa-nav{border-right:0;border-bottom:1px solid #dbe2e8;display:flex;gap:8px;overflow:auto}.pa-nav button{width:auto}.pa-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media (max-width:640px){.pa-grid{grid-template-columns:1fr}.pa-top{flex-direction:column}}
      `}</style>
      <header className="pa-top">
        <div className="pa-brand"><div className="pa-mark"><Scale size={20} /></div><div><div className="pa-kicker">Platform Administration</div><h1>Legal Workspace Console</h1><p className="pa-sub">Operational control for firms, subscriptions, legal sources, and system health. Tenant matter content is isolated and not accessible here.</p></div></div>
        <div className="pa-top-actions"><span className="pa-user">{profile?.email || "Administrator"}</span><button className="pa-btn" onClick={() => logout()}><LogOut size={14} /> Sign out</button></div>
      </header>
      <div className="pa-layout">
        <nav className="pa-nav">{tabs.map((item) => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><Icon size={16} /> {item.label}</button>; })}</nav>
        <main className="pa-main">
          <div className="pa-note"><FileCheck2 size={16} style={{ marginTop: 2 }} /><div><strong>Privacy boundary:</strong> this console shows tenant metadata and platform operations only. Client names, matter facts, documents, chats, and research queries are not exposed.</div></div>
          {tab === "overview" && (<>
            <div className="pa-grid">
              <Stat label="Workspaces" value={k.tenants ?? 0} sub={`${k.activeTenants ?? 0} active`} icon={Building2} />
              <Stat label="Platform users" value={k.users ?? 0} sub="Across workspaces" icon={Users} />
              <Stat label="Published sources" value={k.publishedSources ?? 0} sub={`${k.sourceChunks ?? 0} indexed chunks`} icon={BookOpen} />
              <Stat label="Paid subscriptions" value={k.paidSubscriptions ?? 0} sub={`MRR ${money(k.mrr || 0)}`} icon={CreditCard} />
            </div>
            <div className="pa-grid">
              <Stat label="Open support" value={k.openSupportTickets ?? 0} sub="Tenant-reported issues" icon={LifeBuoy} />
              <Stat label="Audit events" value={k.auditEvents ?? 0} sub="Platform actions" icon={Flag} />
              <Stat label="Storage footprint" value={data.storage?.totalLabel || "—"} sub="Indexed workspace storage" icon={HardDrive} />
              <Stat label="System status" value={health.data?.ok ? "Healthy" : "Check"} sub={health.data?.checkedAt ? `Checked ${fmtDate(health.data.checkedAt)}` : "Loading"} icon={AlertTriangle} />
            </div>
            <Panel title="Recent workspaces" action={<span className="pa-kpis-note">Metadata only</span>}>
              <div style={{ overflowX: "auto" }}><table className="pa-table"><thead><tr><th>Workspace</th><th>Owner</th><th>Plan</th><th>Status</th><th>Created</th></tr></thead><tbody>
                {tenantRows.slice(0, 8).map((row) => (<tr key={row.id}><td><strong>{row.name}</strong><div className="pa-muted">{row.slug || row.id}</div></td><td>{row.email || "—"}</td><td>{String(row.plan || "free").toUpperCase()}</td><td><Pill tone={row.isActive ? "good" : "bad"}>{row.isActive ? "Active" : "Suspended"}</Pill></td><td>{fmtDate(row.createdAt)}</td></tr>))}
                {!tenantRows.length && <tr><td colSpan="5" className="pa-empty">No workspaces found.</td></tr>}
              </tbody></table></div>
            </Panel>
          </>)}

          {tab === "tenants" && (
            <Panel title="Firms & lawyers" action={<div style={{ display: "flex", gap: 8, alignItems: "center" }}><Search size={14} color="#687684" /><input className="pa-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search workspace or email..." /></div>}>
              {tenants.isLoading ? <div className="pa-empty">Loading workspaces...</div> : tenants.isError ? <div className="pa-empty">{tenants.error?.message || "Could not load workspaces."}</div> : (
                <div style={{ overflowX: "auto" }}><table className="pa-table"><thead><tr><th>Workspace</th><th>Owner email</th><th>Plan</th><th>Users</th><th>Status</th><th>Created</th></tr></thead><tbody>
                  {tenantRows.map((row) => (<tr key={row.id}><td><strong>{row.name}</strong><div className="pa-muted">{row.id}</div></td><td>{row.email || "—"}</td><td>{String(row.plan || "free").toUpperCase()}</td><td>{row.usersCount ?? 1}</td><td><Pill tone={row.isActive ? "good" : "bad"}>{row.isActive ? "Active" : "Suspended"}</Pill></td><td>{fmtDate(row.createdAt)}</td></tr>))}
                  {!tenantRows.length && <tr><td colSpan="6" className="pa-empty">No workspaces match this search.</td></tr>}
                </tbody></table></div>
              )}
              <div style={{ padding: "12px 16px", borderTop: "1px solid #edf1f4" }} className="pa-kpis-note">No access to tenant matters, documents, clients, chats, or research content.</div>
            </Panel>
          )}

          {tab === "sources" && (
            <Panel title="Published legal sources" action={<span className="pa-kpis-note">Source registry metadata</span>}>
              {sources.isLoading ? <div className="pa-empty">Loading sources...</div> : sources.isError ? <div className="pa-empty">{sources.error?.message || "Could not load sources."}</div> : (
                <div style={{ overflowX: "auto" }}><table className="pa-table"><thead><tr><th>Title</th><th>Citation</th><th>Type</th><th>Status</th><th>Updated</th></tr></thead><tbody>
                  {(sources.data?.items || []).map((s) => (<tr key={s.id}><td><strong>{s.title}</strong></td><td className="pa-muted">{s.citation || "—"}</td><td>{s.instrumentType || "—"}</td><td><Pill tone={s.status === "published" ? "good" : "warn"}>{s.status || "draft"}</Pill></td><td>{fmtDate(s.updatedAt)}</td></tr>))}
                  {!(sources.data?.items || []).length && <tr><td colSpan="5" className="pa-empty">No legal sources found.</td></tr>}
                </tbody></table></div>
              )}
            </Panel>
          )}

          {tab === "billing" && (
            <Panel title="Plans & subscriptions" action={<span className="pa-kpis-note">Commercial metadata only</span>}>
              {billing.isLoading ? <div className="pa-empty">Loading billing...</div> : billing.isError ? <div className="pa-empty">{billing.error?.message || "Could not load billing."}</div> : (
                <div style={{ overflowX: "auto" }}><table className="pa-table"><thead><tr><th>Workspace</th><th>Plan</th><th>Status</th><th>Amount</th><th>Period end</th></tr></thead><tbody>
                  {(billing.data?.items || []).map((row) => (<tr key={row.id}><td><strong>{row.workspaceName || row.workspaceId}</strong><div className="pa-muted">{row.email || ""}</div></td><td>{String(row.plan || "free").toUpperCase()}</td><td><Pill tone={row.status === "active" ? "good" : row.status === "past_due" ? "warn" : "neutral"}>{row.status || "inactive"}</Pill></td><td>{money(row.amount || 0, row.currency || "GHS")}</td><td>{fmtDate(row.currentPeriodEnd)}</td></tr>))}
                  {!(billing.data?.items || []).length && <tr><td colSpan="5" className="pa-empty">No subscription records found.</td></tr>}
                </tbody></table></div>
              )}
            </Panel>
          )}

          {tab === "health" && (
            <Panel title="System health" action={<button className="pa-btn" onClick={() => health.refetch()}>Refresh</button>}>
              {health.isLoading ? <div className="pa-empty">Checking system...</div> : health.isError ? <div className="pa-empty">{health.error?.message || "Could not load system health."}</div> : (
                <div style={{ overflowX: "auto" }}><table className="pa-table"><thead><tr><th>Check</th><th>Status</th><th>Detail</th></tr></thead><tbody>
                  {(health.data?.checks || []).map((check) => (<tr key={check.name}><td><strong>{check.name}</strong></td><td><Pill tone={check.ok ? "good" : "bad"}>{check.ok ? "OK" : "Attention"}</Pill></td><td className="pa-muted">{check.detail || "—"}</td></tr>))}
                </tbody></table></div>
              )}
            </Panel>
          )}

          {tab === "support" && (
            <Panel title="Support tickets & platform audit" action={<span className="pa-kpis-note">No tenant content</span>}>
              {support.isLoading ? <div className="pa-empty">Loading support data...</div> : support.isError ? <div className="pa-empty">{support.error?.message || "Could not load support data."}</div> : (
                <div style={{ overflowX: "auto" }}><table className="pa-table"><thead><tr><th>Type</th><th>Workspace</th><th>Summary</th><th>Status</th><th>When</th></tr></thead><tbody>
                  {(support.data?.items || []).map((row) => (<tr key={row.id}><td>{row.type}</td><td className="pa-muted">{row.workspaceName || row.workspaceId || "Platform"}</td><td><strong>{row.summary || "—"}</strong></td><td><Pill tone={row.status === "open" ? "warn" : row.status === "resolved" ? "good" : "neutral"}>{row.status || "logged"}</Pill></td><td>{fmtDate(row.createdAt)}</td></tr>))}
                  {!(support.data?.items || []).length && <tr><td colSpan="5" className="pa-empty">No support or audit records found.</td></tr>}
                </tbody></table></div>
              )}
            </Panel>
          )}
        </main>
      </div>
    </div>
  );
}
