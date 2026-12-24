import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  UserPlus,
  Search,
  Mail,
  Shield,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Pencil,
  Save,
  Users,
  BadgeCheck,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { api } from "../service/api";
import { useEventStream } from "../hooks/useEventStream";
import { PageHeader } from "../Components/ui/PageHeader";
import { Avatar } from "../Components/ui/Avatar";
import { Badge } from "../Components/ui/Badge";
import { Button } from "../Components/ui/Button";
import { Input } from "../Components/ui/Input";
import { Label } from "../Components/ui/Label";
import { Select } from "../Components/ui/Select";
import { Card } from "../Components/ui/Card";
import { StatCard } from "../Components/ui/StatCard";
import { AnimatedNumber } from "../Components/ui/AnimatedNumber";
import { Switch } from "../Components/ui/Switch";
import { Dialog } from "../Components/ui/Dialog";
import { TableSkeleton } from "../Components/ui/Skeleton";
import { EmptyState } from "../Components/ui/EmptyState";
import { ErrorState } from "../Components/ui/ErrorState";
import { ConfirmDialog } from "../Components/ui/ConfirmDialog";
import { useConfirm } from "../Components/ui/useConfirm";
import { toast } from "../Components/ui/toastStore";
import { formatDateTime } from "../utils/format";

const ROLES = ["Owner", "Admin", "Agent", "Viewer"];
const INVITABLE_ROLES = ["Admin", "Agent", "Viewer"];
const ROLE_LABELS = { Owner: "Owner", Admin: "Admin", Agent: "Agent", Viewer: "Viewer" };

const PERMISSION_DEFS = [
 { key: "canManageProducts", label: "Products" },
 { key: "canManageOrders", label: "Orders" },
 { key: "canManageCustomers", label: "Customers" },
 { key: "canManageConversations", label: "Conversations" },
 { key: "canManageSettings", label: "Settings" },
 { key: "canManageTeam", label: "Team" },
 { key: "canViewAnalytics", label: "Analytics" },
];

const EMPTY_PERMISSIONS = {
 canManageProducts: false,
 canManageOrders: false,
 canManageCustomers: true,
 canManageConversations: true,
 canManageSettings: false,
 canManageTeam: false,
 canViewAnalytics: false,
};

const STATUS_META = {
 Active: { label: "Active", variant: "success", Icon: CheckCircle2 },
 Pending: { label: "Pending", variant: "warning", Icon: Clock },
 Inactive: { label: "Inactive", variant: "muted", Icon: XCircle },
};

function permissionSummary(permissions = {}) {
 const granted = PERMISSION_DEFS.filter((p) => permissions?.[p.key]).map((p) => p.label);
 if (granted.length === 0) return "No access";
 if (granted.length === PERMISSION_DEFS.length) return "Full access";
 if (granted.length <= 2) return granted.join(", ");
 return `${granted.slice(0, 2).join(", ")} +${granted.length - 2}`;
}

export default function Team() {
 const [members, setMembers] = useState([]);
 const [invitations, setInvitations] = useState([]);
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState(null);
 const [search, setSearch] = useState("");
 const [inviteOpen, setInviteOpen] = useState(false);
 const [editing, setEditing] = useState(null);
 const [busy, setBusy] = useState(false);
 const confirm = useConfirm();

 const fetchMembers = useCallback(async () => {
  try {
   const [data, invites] = await Promise.all([
    api.team.list(),
    api.team.listInvitations().catch(() => []),
   ]);
   setMembers(Array.isArray(data) ? data : []);
   setInvitations(Array.isArray(invites) ? invites : []);
   setError(null);
  } catch (err) {
   setError(err.message);
  } finally {
   setLoading(false);
  }
 }, []);

 const acceptInvitation = async (invitation) => {
  setBusy(true);
  try {
   await api.team.acceptInvite(invitation.id);
   toast.success(`Joined ${invitation.businessName}`);
   setTimeout(() => window.location.reload(), 600);
  } catch (err) {
   toast.error("Could not accept invitation", { description: err.message });
  } finally {
   setBusy(false);
  }
 };

 const load = async () => {
  setLoading(true);
  await fetchMembers();
 };

  useEffect(() => {
    (async () => {
      await fetchMembers();
    })();
  }, [fetchMembers]);

 // Live refresh: the backend publishes team_updated whenever a member is
 // invited/updated/removed, plus a 60s poll as the safety net for missed
 // frames (same pattern as the Inbox conversation stream).
 const fetchRef = useRef(fetchMembers);
 useEffect(() => {
  fetchRef.current = fetchMembers;
 }, [fetchMembers]);

 useEffect(() => {
  const intervalId = setInterval(() => fetchRef.current(), 60000);
  return () => clearInterval(intervalId);
 }, []);

 const debounceRef = useRef(null);
 useEffect(() => () => {
  if (debounceRef.current) clearTimeout(debounceRef.current);
 }, []);

 useEventStream(useCallback((event) => {
  if (event?.type !== "team_updated") return;
  if (debounceRef.current) clearTimeout(debounceRef.current);
  debounceRef.current = setTimeout(() => fetchRef.current(), 250);
 }, []));

 const filtered = useMemo(() => {
  const q = search.trim().toLowerCase();
  if (!q) return members;
  return members.filter(
   (m) => m.name?.toLowerCase().includes(q) || m.email?.toLowerCase().includes(q)
  );
 }, [members, search]);

 const activeCount = members.filter((m) => m.status === "Active").length;
 const adminCount = members.filter((m) => ["Owner", "Admin"].includes(m.role)).length;
 const pendingCount = members.filter((m) => m.status === "Pending").length;

 const removeMember = (member) => {
  if (member.role === "Owner") {
   toast.error("The owner cannot be removed");
   return;
  }
  confirm.ask({
   variant: "danger",
   title: `Remove ${member.name}?`,
   description: "They will lose access to your workspace immediately. You can invite them again later.",
   confirmLabel: "Remove member",
   onConfirm: async () => {
    setBusy(true);
    try {
     await api.team.remove(member.id);
     toast.success("Team member removed");
     await load();
    } catch (err) {
     toast.error("Could not remove member", { description: err.message });
    } finally {
     setBusy(false);
    }
   },
  });
 };

 const toggleStatus = async (member) => {
  const nextStatus = member.status === "Active" ? "Inactive" : "Active";
  setBusy(true);
  try {
   await api.team.update(member.id, { status: nextStatus });
   toast.success(nextStatus === "Active" ? "Member enabled" : "Member disabled");
   await load();
  } catch (err) {
   toast.error("Could not update member", { description: err.message });
  } finally {
   setBusy(false);
  }
 };

 return (
  <div className="space-y-6">
   <PageHeader title="Team" description="Manage who has access to your workspace and what they can do.">
    <Button className="gap-1.5" onClick={() => setInviteOpen(true)}>
     <UserPlus className="h-4 w-4" /> Invite member
    </Button>
   </PageHeader>

   {invitations.length > 0 && (
    <Card className="space-y-3 border-primary/30 p-5">
     <div>
      <h3 className="font-semibold">Workspace invitations</h3>
      <p className="text-xs text-muted-foreground">Accept an invitation to work inside another company&apos;s workspace.</p>
     </div>
     {invitations.map((invitation) => (
      <div key={`${invitation.sellerId}-${invitation.id}`} className="flex flex-col gap-2 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
       <div>
        <p className="text-sm font-medium">{invitation.businessName}</p>
        <p className="text-xs text-muted-foreground">{invitation.role} · invited {formatDateTime(invitation.invitedAt)}</p>
       </div>
       <Button size="sm" disabled={busy} onClick={() => acceptInvitation(invitation)}>
        Accept invitation
       </Button>
      </div>
     ))}
    </Card>
   )}

   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard label="Members" value={<AnimatedNumber value={members.length} />} icon={Users} sub="In workspace" delay={0} />
    <StatCard label="Active" value={<AnimatedNumber value={activeCount} />} icon={BadgeCheck} sub="Can sign in" delay={1} />
    <StatCard label="Admins" value={<AnimatedNumber value={adminCount} />} icon={Shield} sub="Owner / Admin" delay={2} />
    <StatCard label="Pending" value={<AnimatedNumber value={pendingCount} />} icon={Clock} sub="Awaiting join" delay={3} />
   </div>

   <div className="flex flex-wrap items-center gap-3">
    <div className="w-full max-w-xs">
     <div className="relative">
      <Search className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
       value={search}
       onChange={(e) => setSearch(e.target.value)}
       placeholder="Search by name or email..."
       aria-label="Search team members"
       className="pl-9"
      />
     </div>
    </div>
   </div>

   {error ? (
    <ErrorState title="Could not load your team" description="Make sure the backend is running, then try again." onRetry={load} />
   ) : loading ? (
    <Card className="p-5">
     <TableSkeleton rows={5} cols={5} />
    </Card>
   ) : filtered.length === 0 ? (
    <EmptyState
     icon={Users}
     title={search ? "No matching members" : "No team members yet"}
     description={search ? "Try a different name or email." : "Invite teammates to help you manage conversations and orders."}
     action={
      !search && (
       <Button className="gap-1.5" onClick={() => setInviteOpen(true)}>
        <UserPlus className="h-4 w-4" /> Invite member
       </Button>
      )
     }
    />
   ) : (
    <Card className="overflow-hidden p-0">
     <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
       <thead>
        <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
         <th className="px-5 py-3 font-semibold">Member</th>
         <th className="px-5 py-3 font-semibold">Role</th>
         <th className="px-5 py-3 font-semibold">Status</th>
         <th className="px-5 py-3 font-semibold">Access</th>
         <th className="px-5 py-3 font-semibold">Joined</th>
         <th className="px-5 py-3 text-right font-semibold">Actions</th>
        </tr>
       </thead>
       <tbody>
        {filtered.map((m) => {
         const meta = STATUS_META[m.status] ?? STATUS_META.Pending;
         const isOwner = m.role === "Owner";
         return (
          <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/40">
           <td className="px-5 py-3">
            <div className="flex items-center gap-3">
             <Avatar name={m.name} />
             <div className="min-w-0">
              <p className="font-semibold text-foreground">{m.name}</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
               <Mail className="h-3 w-3" /> {m.email}
              </p>
             </div>
            </div>
           </td>
           <td className="px-5 py-3">
            <Badge variant={isOwner ? "default" : "muted"} className="gap-1">
             <Shield className="h-3 w-3" /> {ROLE_LABELS[m.role] ?? m.role}
            </Badge>
           </td>
           <td className="px-5 py-3">
            <span
             className={
              m.status === "Active"
               ? "inline-flex items-center gap-1.5 text-success"
               : m.status === "Inactive"
                 ? "inline-flex items-center gap-1.5 text-destructive"
                 : "inline-flex items-center gap-1.5 text-warning"
             }
            >
             <meta.Icon className="h-4 w-4" /> {meta.label}
            </span>
           </td>
           <td className="px-5 py-3 text-muted-foreground">{permissionSummary(m.permissions)}</td>
           <td className="px-5 py-3 text-muted-foreground">
            {m.joinedAt ? (
             <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> {formatDateTime(m.joinedAt)}
             </span>
            ) : m.invitedAt ? (
             <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Invited {formatDateTime(m.invitedAt)}
             </span>
            ) : (
             "—"
            )}
           </td>
           <td className="px-5 py-3">
            <div className="flex justify-end gap-1">
             <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit ${m.name}`}
              onClick={() => setEditing(m)}
              disabled={busy}
             >
              <Pencil className="h-3.5 w-3.5" />
             </Button>
             {!isOwner && (
              <>
               <Button
                variant="ghost"
                size="sm"
                className={m.status === "Active" ? "text-destructive" : "text-success"}
                onClick={() => toggleStatus(m)}
                disabled={busy}
               >
                {m.status === "Active" ? "Disable" : "Enable"}
               </Button>
               <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                aria-label={`Remove ${m.name}`}
                onClick={() => removeMember(m)}
                disabled={busy}
               >
                <Trash2 className="h-3.5 w-3.5" />
               </Button>
              </>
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

   <InviteDialog open={inviteOpen} onClose={() => setInviteOpen(false)} onSaved={load} />
   {editing && <EditMemberDialog member={editing} onClose={() => setEditing(null)} onSaved={load} />}
   <ConfirmDialog {...confirm.props} pending={busy} />
  </div>
 );
}

function PermissionToggles({ value, onChange, disabled }) {
 return (
  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
   {PERMISSION_DEFS.map((perm) => (
    <label
     key={perm.key}
     className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm"
    >
     <span className="text-foreground">{perm.label}</span>
     <Switch
      checked={Boolean(value?.[perm.key])}
      onCheckedChange={(checked) => onChange({ ...value, [perm.key]: checked })}
      disabled={disabled}
      aria-label={perm.label}
     />
    </label>
   ))}
  </div>
 );
}

function InviteDialog({ open, onClose, onSaved }) {
 const [form, setForm] = useState({ name: "", email: "", role: "Agent" });
 const [permissions, setPermissions] = useState(EMPTY_PERMISSIONS);
 const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      await Promise.resolve();
      if (open) {
        setForm({ name: "", email: "", role: "Agent" });
        setPermissions(EMPTY_PERMISSIONS);
      }
    })();
  }, [open]);

 const submit = async () => {
  setSaving(true);
  try {
   await api.team.add({ name: form.name.trim(), email: form.email.trim(), role: form.role, permissions });
   toast.success("Invitation sent", { description: `${form.email} will show as Pending until they join.` });
   onClose();
   await onSaved();
  } catch (err) {
   toast.error("Could not add member", { description: err.message });
  } finally {
   setSaving(false);
  }
 };

 const canSubmit = form.name.trim() && /\S+@\S+\.\S+/.test(form.email) && !saving;

 return (
  <Dialog open={open} onClose={onClose} title="Invite a teammate" description="Add someone to your workspace by email.">
   <div className="space-y-4">
    <div className="space-y-1.5">
     <Label required>Full name</Label>
     <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Ama Owusu" />
    </div>
    <div className="space-y-1.5">
     <Label required>Email</Label>
     <Input
      type="email"
      value={form.email}
      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
      placeholder="teammate@company.com"
     />
    </div>
    <div className="space-y-1.5">
     <Label>Role</Label>
     <Select
      value={form.role}
      onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
      options={INVITABLE_ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
     />
    </div>
    <div className="space-y-2">
     <Label>Permissions</Label>
     <PermissionToggles value={permissions} onChange={setPermissions} disabled={saving} />
    </div>
    <div className="flex justify-end gap-2 pt-1">
     <Button variant="ghost" onClick={onClose} disabled={saving}>
      Cancel
     </Button>
     <Button className="gap-1.5" disabled={!canSubmit} onClick={submit}>
      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send invitation
     </Button>
    </div>
   </div>
  </Dialog>
 );
}

function EditMemberDialog({ member, onClose, onSaved }) {
 const [role, setRole] = useState(member.role);
 const [status, setStatus] = useState(member.status);
 const [permissions, setPermissions] = useState({ ...EMPTY_PERMISSIONS, ...(member.permissions ?? {}) });
 const [saving, setSaving] = useState(false);

 const isOwner = member.role === "Owner";

 const submit = async () => {
  setSaving(true);
  try {
   await api.team.update(member.id, { role, status, permissions });
   toast.success("Member updated");
   onClose();
   await onSaved();
  } catch (err) {
   toast.error("Could not update member", { description: err.message });
  } finally {
   setSaving(false);
  }
 };

 return (
  <Dialog open onClose={onClose} title={member.name} description={member.email}>
   <div className="space-y-4">
    <div className="grid grid-cols-2 gap-3">
     <div className="space-y-1.5">
      <Label>Role</Label>
      <Select
       value={role}
       onChange={(e) => setRole(e.target.value)}
       options={(isOwner ? ROLES : INVITABLE_ROLES).map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
       disabled={isOwner}
      />
     </div>
     <div className="space-y-1.5">
      <Label>Status</Label>
      <Select
       value={status}
       onChange={(e) => setStatus(e.target.value)}
       options={[
        { value: "Active", label: "Active" },
        { value: "Inactive", label: "Inactive" },
        { value: "Pending", label: "Pending" },
       ]}
      />
     </div>
    </div>

    <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
     <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
     <span>Permissions decide which areas this member can view and change. Changes take effect immediately.</span>
    </div>

    <div className="space-y-2">
     <Label>Permissions</Label>
     <PermissionToggles value={permissions} onChange={setPermissions} disabled={saving || isOwner} />
    </div>

    <div className="flex justify-end gap-2 pt-1">
     <Button variant="ghost" onClick={onClose} disabled={saving}>
      Cancel
     </Button>
     <Button className="gap-1.5" disabled={saving} onClick={submit}>
      {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
     </Button>
    </div>
   </div>
  </Dialog>
 );
}
