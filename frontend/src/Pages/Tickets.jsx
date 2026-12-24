import { useMemo, useState } from "react";
import { Search, Plus, Save, Send, Ticket as TicketIcon, CircleDot, Loader2, CheckCircle2, TriangleAlert } from "lucide-react";
import { PageHeader } from "../Components/ui/PageHeader";
import { Avatar } from "../Components/ui/Avatar";
import { Badge } from "../Components/ui/Badge";
import { Button } from "../Components/ui/Button";
import { Input } from "../Components/ui/Input";
import { Label } from "../Components/ui/Label";
import { Textarea } from "../Components/ui/Textarea";
import { Select } from "../Components/ui/Select";
import { Card } from "../Components/ui/Card";
import { Dialog } from "../Components/ui/Dialog";
import { StatCard } from "../Components/ui/StatCard";
import { AnimatedNumber } from "../Components/ui/AnimatedNumber";
import { Pagination } from "../Components/ui/Pagination";
import { EmptyState } from "../Components/ui/EmptyState";
import { TableSkeleton } from "../Components/ui/Skeleton";
import { ErrorState } from "../Components/ui/ErrorState";
import { toast } from "../Components/ui/toastStore";
import { makeId } from "../hooks/useLocalCollection";
import { useTickets } from "../hooks/useTickets";
import { formatDateTime } from "../utils/format";

const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "PENDING", "RESOLVED", "CLOSED"];
const TICKET_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT", "CRITICAL"];
const TICKET_CATEGORIES = ["Order issue", "Delivery", "Refund", "Product quality", "Payment", "Account", "Other"];

const STATUS_VARIANT = {
 OPEN: "default",
 IN_PROGRESS: "info",
 PENDING: "warning",
 RESOLVED: "success",
 CLOSED: "muted",
};

const PRIORITY_VARIANT = {
 LOW: "muted",
 NORMAL: "default",
 HIGH: "warning",
 URGENT: "error",
 CRITICAL: "error",
};

const PAGE_SIZE = 8;

function humanize(value) {
 return String(value ?? "").replaceAll("_", " ").toLowerCase();
}

export default function Tickets() {
 const { items: tickets, loading, error, add, update, refetch } = useTickets();
 const [search, setSearch] = useState("");
 const [status, setStatus] = useState("");
 const [page, setPage] = useState(1);
 const [selectedId, setSelectedId] = useState(null);
 const [createOpen, setCreateOpen] = useState(false);

 const selected = tickets.find((t) => t.id === selectedId) ?? null;

 const filtered = useMemo(() => {
  const q = search.trim().toLowerCase();
  return tickets.filter((t) => {
   const matchesSearch = !q || t.subject.toLowerCase().includes(q) || t.ticketNumber.toLowerCase().includes(q) || t.customer?.name?.toLowerCase().includes(q);
   const matchesStatus = !status || t.status === status;
   return matchesSearch && matchesStatus;
  });
 }, [tickets, search, status]);

 const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
 const safePage = Math.min(page, totalPages);
 const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

 const openCount = tickets.filter((t) => t.status === "OPEN").length;
 const inProgressCount = tickets.filter((t) => t.status === "IN_PROGRESS").length;
 const resolvedCount = tickets.filter((t) => t.status === "RESOLVED" || t.status === "CLOSED").length;
 const urgentCount = tickets.filter((t) => t.priority === "URGENT" || t.priority === "CRITICAL").length;

 return (
  <div className="space-y-6">
   <PageHeader title="Tickets" description="Complaints and support requests, escalated out of conversations.">
    <Button className="gap-1.5" onClick={() => setCreateOpen(true)}>
     <Plus className="h-4 w-4" /> New ticket
    </Button>
   </PageHeader>

   <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <StatCard label="Open" value={<AnimatedNumber value={openCount} />} icon={CircleDot} sub="Awaiting first response" delay={0} />
    <StatCard label="In progress" value={<AnimatedNumber value={inProgressCount} />} icon={Loader2} sub="Being handled" delay={1} />
    <StatCard label="Resolved" value={<AnimatedNumber value={resolvedCount} />} icon={CheckCircle2} sub="Closed or resolved" delay={2} />
    <StatCard label="Urgent" value={<AnimatedNumber value={urgentCount} />} icon={TriangleAlert} sub="High priority" delay={3} />
   </div>

   <div className="flex flex-wrap items-center gap-2">
    <div className="w-full max-w-xs">
     <div className="relative">
      <Search className="absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
       value={search}
       onChange={(e) => {
        setSearch(e.target.value);
        setPage(1);
       }}
       placeholder="Search tickets..."
       aria-label="Search tickets"
       className="pl-9"
      />
     </div>
    </div>
    <div className="w-44">
     <Select
      value={status}
      onChange={(e) => {
       setStatus(e.target.value);
       setPage(1);
      }}
      options={[{ value: "", label: "All statuses" }, ...TICKET_STATUSES.map((s) => ({ value: s, label: humanize(s) }))]}
     />
    </div>
   </div>

   {error ? (
    <ErrorState title="Could not load tickets" description={error} onRetry={refetch} />
   ) : loading ? (
    <Card className="p-6">
     <TableSkeleton rows={5} cols={8} />
    </Card>
   ) : filtered.length === 0 ? (
    <EmptyState
     icon={TicketIcon}
     title={search || status ? "No matching tickets" : "No tickets yet"}
     description={search || status ? "Try a different search or status." : "Escalated complaints will appear here."}
    />
   ) : (
    <>
     <Card className="overflow-hidden p-0">
      <div className="overflow-x-auto">
       <table className="w-full min-w-[820px] text-sm">
        <thead>
         <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
          <th className="px-5 py-3 font-semibold">Ticket</th>
          <th className="px-5 py-3 font-semibold">Customer</th>
          <th className="px-5 py-3 font-semibold">Category</th>
          <th className="px-5 py-3 font-semibold">Priority</th>
          <th className="px-5 py-3 font-semibold">Status</th>
          <th className="px-5 py-3 font-semibold">Assignee</th>
          <th className="px-5 py-3 font-semibold">Created</th>
          <th className="px-5 py-3 text-right font-semibold">Actions</th>
         </tr>
        </thead>
        <tbody>
         {paged.map((t) => (
          <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/40">
           <td className="px-5 py-3">
            <p className="font-semibold text-foreground">{t.ticketNumber}</p>
            <p className="max-w-[220px] truncate text-xs text-muted-foreground">{t.subject}</p>
           </td>
           <td className="px-5 py-3">
            <div className="flex items-center gap-2">
             <Avatar name={t.customer?.name} size="sm" />
             <span className="text-foreground">{t.customer?.name ?? "—"}</span>
            </div>
           </td>
           <td className="px-5 py-3">
            <Badge variant="muted">{t.category}</Badge>
           </td>
           <td className="px-5 py-3">
            <Badge variant={PRIORITY_VARIANT[t.priority] ?? "default"}>{humanize(t.priority)}</Badge>
           </td>
           <td className="px-5 py-3">
            <Badge variant={STATUS_VARIANT[t.status] ?? "default"}>{humanize(t.status)}</Badge>
           </td>
           <td className="px-5 py-3 text-muted-foreground">{t.assignee?.name ?? "Unassigned"}</td>
           <td className="px-5 py-3 text-muted-foreground">{formatDateTime(t.createdAt)}</td>
           <td className="px-5 py-3 text-right">
            <Button variant="ghost" size="sm" onClick={() => setSelectedId(t.id)}>
             View
            </Button>
           </td>
          </tr>
         ))}
        </tbody>
       </table>
      </div>
     </Card>

     <Pagination page={safePage} totalPages={totalPages} total={filtered.length} onPageChange={setPage} />
    </>
   )}

   <TicketDialog
    ticket={selected}
    onClose={() => setSelectedId(null)}
    onUpdate={(patch) => (selected ? update(selected.id, patch) : Promise.resolve())}
   />
   <CreateTicketDialog
    open={createOpen}
    onClose={() => setCreateOpen(false)}
    onCreate={async (payload) => {
     const created = await add(payload);
     toast.success("Ticket created", { description: `${created.ticketNumber} added to your queue.` });
    }}
   />
   </div>
 );
}

function CreateTicketDialog({ open, onClose, onCreate }) {
 const [form, setForm] = useState({ customerName: "", subject: "", description: "", category: TICKET_CATEGORIES[0], priority: "NORMAL" });
 const [saving, setSaving] = useState(false);

 const reset = () => setForm({ customerName: "", subject: "", description: "", category: TICKET_CATEGORIES[0], priority: "NORMAL" });

 const submit = async () => {
  setSaving(true);
  try {
   await onCreate({
    subject: form.subject.trim(),
    description: form.description.trim(),
    category: form.category,
    priority: form.priority,
    customer: { name: form.customerName.trim() || "Unknown customer" },
   });
   reset();
   onClose();
  } catch (err) {
   toast.error(err?.message || "Could not create ticket.");
  } finally {
   setSaving(false);
  }
 };

 return (
  <Dialog open={open} onClose={onClose} title="Create ticket" description="Escalate a complaint for your team to resolve.">
   <div className="space-y-3">
    <div className="space-y-1.5">
     <Label>Customer name</Label>
     <Input value={form.customerName} onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))} placeholder="e.g. Ama Owusu" />
    </div>
    <div className="space-y-1.5">
     <Label required>Subject</Label>
     <Input value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} placeholder="e.g. Wrong item delivered" />
    </div>
    <div className="space-y-1.5">
     <Label>Description</Label>
     <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} />
    </div>
    <div className="grid grid-cols-2 gap-3">
     <div className="space-y-1.5">
      <Label>Category</Label>
      <Select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} options={TICKET_CATEGORIES.map((c) => ({ value: c, label: c }))} />
     </div>
     <div className="space-y-1.5">
      <Label>Priority</Label>
      <Select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} options={TICKET_PRIORITIES.map((p) => ({ value: p, label: humanize(p) }))} />
     </div>
    </div>
    <Button className="w-full gap-1.5" disabled={!form.subject.trim() || saving} onClick={submit}>
     {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Create ticket
    </Button>
   </div>
  </Dialog>
 );
}

function TicketDialog({ ticket, onClose, onUpdate }) {
 const [note, setNote] = useState("");

 if (!ticket) return null;

 const change = async (patch) => {
  try {
   await onUpdate(patch);
   toast.success("Ticket updated");
  } catch (err) {
   toast.error(err?.message || "Could not update ticket.");
  }
 };

 const addNote = async () => {
  if (!note.trim()) return;
  try {
   await onUpdate({
    updates: [...(ticket.updates ?? []), { id: makeId(), content: note.trim(), actor: "You", createdAt: Date.now() }],
   });
   setNote("");
   toast.success("Note added");
  } catch (err) {
   toast.error(err?.message || "Could not add note.");
  }
 };

 return (
  <Dialog open onClose={onClose} title={`${ticket.ticketNumber} — ${ticket.subject}`} description={ticket.category}>
   <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-2">
     <Badge variant={PRIORITY_VARIANT[ticket.priority] ?? "default"}>{humanize(ticket.priority)}</Badge>
     <Badge variant={STATUS_VARIANT[ticket.status] ?? "default"}>{humanize(ticket.status)}</Badge>
     <span className="text-xs text-muted-foreground">Opened {formatDateTime(ticket.createdAt)}</span>
    </div>

    {ticket.description && (
     <p className="rounded-lg bg-muted/50 p-3 text-sm text-foreground">{ticket.description}</p>
    )}

    <div className="grid grid-cols-2 gap-3">
     <div className="space-y-1.5">
      <Label>Status</Label>
       <Select
        value={ticket.status}
        onChange={(e) => change({ status: e.target.value })}
        options={TICKET_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
       />
     </div>
     <div className="space-y-1.5">
      <Label>Priority</Label>
       <Select
        value={ticket.priority}
        onChange={(e) => change({ priority: e.target.value })}
        options={TICKET_PRIORITIES.map((p) => ({ value: p, label: humanize(p) }))}
       />
     </div>
    </div>

    <div>
     <h4 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Updates</h4>
     {ticket.updates?.length ? (
      <div className="max-h-44 space-y-2 overflow-y-auto">
       {ticket.updates.map((u) => (
        <div key={u.id} className="rounded-lg bg-muted/50 p-2.5 text-sm">
         <p className="text-foreground">{u.content}</p>
         <p className="mt-1 text-[11px] text-muted-foreground">
          {u.actor ?? "System"} · {formatDateTime(u.createdAt)}
         </p>
        </div>
       ))}
      </div>
     ) : (
      <p className="text-sm text-muted-foreground">No updates yet.</p>
     )}
    </div>

    <div className="flex gap-2">
     <div className="flex-1">
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note..." />
     </div>
     <Button onClick={addNote} disabled={!note.trim()} className="gap-1.5">
      <Send className="h-4 w-4" /> Add
     </Button>
    </div>
   </div>
  </Dialog>
 );
}
