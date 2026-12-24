import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Download, History, Plus, Search, ShieldCheck } from "lucide-react";
import { toast } from "../../Components/ui";
import {
  useConflictCheck,
  useLegalAuditLog,
  useLegalConflicts,
  useLegalMutation,
  useLegalSummary,
} from "../../hooks/useLegalData";

const formatTimestamp = (value) => {
  if (!value) return "—";
  const date = new Date(Number(value) * 1000);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
};

const csvCell = (value) => {
  const text = Array.isArray(value) ? value.join("; ") : String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCsv = (filename, rows, columns) => {
  const header = columns.map((column) => csvCell(column.label)).join(",");
  const body = rows.map((row) => columns.map((column) => csvCell(column.value(row))).join(",")).join("\n");
  const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

const SummaryStrip = () => {
  const { data, isLoading, isError } = useLegalSummary();
  const counts = data?.counts || {};
  const values = [
    { label: "Clients", value: counts.clients },
    { label: "Matters", value: counts.matters },
    { label: "Documents", value: counts.documents },
    { label: "Upcoming events", value: data?.upcomingEvents?.length },
  ];

  return (
    <div className="legal-summary-strip">
      {values.map((item) => (
        <div className="legal-summary-tile" key={item.label}>
          <span>{item.label}</span>
          <strong>{isLoading ? "..." : isError ? "—" : item.value ?? 0}</strong>
        </div>
      ))}
    </div>
  );
};

const LegalOperationsPage = ({ mode }) => {
  const isAudit = mode === "audit";
  const [auditFilters, setAuditFilters] = useState({ action: "", entityType: "", actor: "", search: "" });
  const [conflictSearch, setConflictSearch] = useState("");
  const [clearanceFilter, setClearanceFilter] = useState("All");
  const [conflictOpen, setConflictOpen] = useState(false);
  const [clearanceOpen, setClearanceOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [adverseParties, setAdverseParties] = useState("");
  const [selectedCheck, setSelectedCheck] = useState(null);
  const [clearanceStatus, setClearanceStatus] = useState("pending");
  const [clearanceNote, setClearanceNote] = useState("");

  const auditParams = useMemo(
    () => ({
      limit: 500,
      action: auditFilters.action || undefined,
      entityType: auditFilters.entityType || undefined,
      actor: auditFilters.actor || undefined,
      search: auditFilters.search || undefined,
    }),
    [auditFilters]
  );

  const audit = useLegalAuditLog(auditParams);
  const conflicts = useLegalConflicts({ limit: 500 });
  const conflictMutation = useConflictCheck();
  const clearanceMutation = useLegalMutation("conflict-checks");

  const query = isAudit ? audit : conflicts;
  const title = isAudit ? "Audit Log" : "Conflict Checks";
  const description = isAudit
    ? "Review recorded actions across clients, matters, documents and court events."
    : "Screen parties, record potential conflicts and clear or waive results before a matter is opened.";
  const Icon = isAudit ? History : ShieldCheck;

  const records = useMemo(() => {
    const values = query.data || [];
    if (isAudit) return values;
    const needle = conflictSearch.trim().toLowerCase();
    return values.filter((record) => {
      if (clearanceFilter !== "All" && (record.clearanceStatus || "pending") !== clearanceFilter) return false;
      if (!needle) return true;
      return `${record.clientName} ${(record.adverseParties || []).join(" ")} ${record.status}`
        .toLowerCase()
        .includes(needle);
    });
  }, [query.data, isAudit, conflictSearch, clearanceFilter]);

  const exportColumns = isAudit
    ? [
        { label: "When", value: (record) => formatTimestamp(record.createdAt) },
        { label: "Action", value: (record) => record.action },
        { label: "Entity", value: (record) => record.entityType },
        { label: "Actor", value: (record) => record.actor },
        { label: "Summary", value: (record) => record.summary },
      ]
    : [
        { label: "Client", value: (record) => record.clientName },
        { label: "Status", value: (record) => record.status },
        { label: "Clearance", value: (record) => record.clearanceStatus || "pending" },
        { label: "Clearance note", value: (record) => record.clearanceNote || "" },
        { label: "Adverse parties", value: (record) => (record.adverseParties || []).join("; ") },
        { label: "Matches", value: (record) => record.matches?.length || 0 },
        { label: "Checked", value: (record) => formatTimestamp(record.checkedAt || record.createdAt) },
      ];

  const handleExport = () => {
    downloadCsv(`${isAudit ? "audit-log" : "conflict-checks"}.csv`, records, exportColumns);
    toast.success("CSV exported.");
  };

  const handleConflictCheck = async (event) => {
    event.preventDefault();
    try {
      const result = await conflictMutation.mutateAsync({
        clientName,
        matterTitle: "",
        adverseParties: adverseParties
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        clearanceStatus: "pending",
      });
      setClientName("");
      setAdverseParties("");
      setConflictOpen(false);
      if (result?.status === "clear") toast.success("No potential conflict found.");
      else toast.success("Potential matches found. Review before opening the matter.");
    } catch {
      toast.error("The conflict check could not be completed.");
    }
  };

  const openClearance = (record) => {
    setSelectedCheck(record);
    setClearanceStatus(record.clearanceStatus || "pending");
    setClearanceNote(record.clearanceNote || "");
    setClearanceOpen(true);
  };

  const handleClearance = async (event) => {
    event.preventDefault();
    if (!selectedCheck) return;
    try {
      await clearanceMutation.mutateAsync({
        id: selectedCheck.id,
        method: "update",
        data: { clearanceStatus, clearanceNote },
      });
      setClearanceOpen(false);
      setSelectedCheck(null);
      toast.success("Conflict clearance updated.");
    } catch {
      toast.error("The clearance could not be updated.");
    }
  };

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">Practice safeguards</div>
          <h1 className="legal-module-title">{title}</h1>
          <p className="legal-module-description">{description}</p>
          <div className="legal-module-actions">
            {!isAudit && (
              <button type="button" className="legal-promo-button" onClick={() => setConflictOpen(true)}>
                <Plus size={14} /> Run conflict check
              </button>
            )}
            <button type="button" className="legal-action" onClick={handleExport} disabled={records.length === 0}>
              <Download size={13} /> Export CSV
            </button>
            <Link className="legal-action" to="/dashboard">
              Back to dashboard <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        <span className="legal-module-icon"><Icon size={22} /></span>
      </section>

      <SummaryStrip />

      <section className="legal-card">
        <div className="legal-manager-toolbar">
          {isAudit ? (
            <div className="legal-filter-bar">
              <div className="legal-manager-search">
                <Search size={15} />
                <input
                  value={auditFilters.search}
                  onChange={(event) => setAuditFilters((current) => ({ ...current, search: event.target.value }))}
                  placeholder="Search audit activity..."
                  aria-label="Search audit activity"
                />
              </div>
              <input
                value={auditFilters.action}
                onChange={(event) => setAuditFilters((current) => ({ ...current, action: event.target.value }))}
                placeholder="Action"
                aria-label="Filter by action"
              />
              <input
                value={auditFilters.entityType}
                onChange={(event) => setAuditFilters((current) => ({ ...current, entityType: event.target.value }))}
                placeholder="Entity type"
                aria-label="Filter by entity type"
              />
              <input
                value={auditFilters.actor}
                onChange={(event) => setAuditFilters((current) => ({ ...current, actor: event.target.value }))}
                placeholder="Actor"
                aria-label="Filter by actor"
              />
            </div>
          ) : (
            <div className="legal-filter-bar">
              <div className="legal-manager-search">
                <Search size={15} />
                <input
                  value={conflictSearch}
                  onChange={(event) => setConflictSearch(event.target.value)}
                  placeholder="Search conflict checks..."
                  aria-label="Search conflict checks"
                />
              </div>
              <select
                value={clearanceFilter}
                onChange={(event) => setClearanceFilter(event.target.value)}
                aria-label="Filter by clearance"
              >
                <option value="All">All clearance</option>
                <option value="pending">Pending</option>
                <option value="cleared">Cleared</option>
                <option value="waived">Waived</option>
                <option value="declined">Declined</option>
              </select>
            </div>
          )}
          <span className="legal-record-count">{records.length} record(s)</span>
        </div>

        <div className="legal-card-body">
          {query.isLoading && <div className="legal-empty">Loading records...</div>}
          {query.isError && (
            <div className="legal-demo-notice">Live records are unavailable. Confirm the API is running.</div>
          )}
          {!query.isLoading && records.length === 0 && (
            <div className="legal-empty">
              {isAudit
                ? "No recorded activity matched these filters."
                : "No conflict checks matched these filters."}
            </div>
          )}
          {records.map((record) => (
            <div className="legal-manager-row" key={record.id}>
              <div className="legal-manager-values">
                {isAudit ? (
                  <>
                    <div className="legal-manager-value">
                      <span>Action</span>
                      <strong>{record.action}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Record</span>
                      <strong>{record.entityType}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Actor</span>
                      <strong>{record.actor}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>When</span>
                      <strong>{formatTimestamp(record.createdAt)}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Summary</span>
                      <strong>{record.summary || "—"}</strong>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="legal-manager-value">
                      <span>Client</span>
                      <strong>{record.clientName}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Status</span>
                      <strong className={`legal-conflict-status ${record.status}`}>{record.status}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Clearance</span>
                      <strong className={`legal-conflict-status ${record.clearanceStatus || "pending"}`}>
                        {record.clearanceStatus || "pending"}
                      </strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Adverse parties</span>
                      <strong>{(record.adverseParties || []).join(", ") || "—"}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Matches</span>
                      <strong>{record.matches?.length || 0}</strong>
                    </div>
                  </>
                )}
              </div>
              <div className="legal-manager-flags">
                <span className={`legal-case-indicator ${isAudit ? "blue" : record.status === "clear" ? "green" : "orange"}`} />
                {!isAudit && (
                  <button
                    type="button"
                    className="legal-icon-button"
                    aria-label="Review conflict clearance"
                    onClick={() => openClearance(record)}
                  >
                    <CheckCircle2 size={15} />
                  </button>
                )}
                <Icon size={15} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {conflictOpen && !isAudit && (
        <div className="legal-modal-backdrop" onMouseDown={() => setConflictOpen(false)}>
          <form
            className="legal-modal legal-modal-small"
            onSubmit={handleConflictCheck}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="legal-modal-title">Run conflict check</div>
            <label className="legal-field">
              <span>Client or party name</span>
              <input value={clientName} onChange={(event) => setClientName(event.target.value)} required />
            </label>
            <label className="legal-field">
              <span>Adverse parties</span>
              <input
                value={adverseParties}
                onChange={(event) => setAdverseParties(event.target.value)}
                placeholder="Separate names with commas"
              />
            </label>
            {conflictMutation.data && (
              <div className={`legal-demo-notice ${conflictMutation.data.status === "clear" ? "clear" : "warning"}`}>
                {conflictMutation.data.status === "clear"
                  ? "No matching client, matter or adverse party found."
                  : `${conflictMutation.data.matches?.length || 0} possible match(es) found. Review before opening the matter.`}
              </div>
            )}
            <div className="legal-modal-actions">
              <button type="button" className="legal-action" onClick={() => setConflictOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="legal-promo-button" disabled={conflictMutation.isPending}>
                Run check
              </button>
            </div>
          </form>
        </div>
      )}

      {clearanceOpen && !isAudit && selectedCheck && (
        <div className="legal-modal-backdrop" onMouseDown={() => setClearanceOpen(false)}>
          <form
            className="legal-modal legal-modal-small"
            onSubmit={handleClearance}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="legal-modal-title">Review conflict clearance</div>
            <div className="legal-demo-notice">
              {selectedCheck.clientName} · {selectedCheck.matches?.length || 0} possible match(es)
            </div>
            <label className="legal-field">
              <span>Clearance decision</span>
              <select value={clearanceStatus} onChange={(event) => setClearanceStatus(event.target.value)}>
                <option value="pending">Pending</option>
                <option value="cleared">Cleared</option>
                <option value="waived">Waived with consent</option>
                <option value="declined">Declined</option>
              </select>
            </label>
            <label className="legal-field">
              <span>Decision note</span>
              <textarea value={clearanceNote} onChange={(event) => setClearanceNote(event.target.value)} />
            </label>
            <div className="legal-modal-actions">
              <button type="button" className="legal-action" onClick={() => setClearanceOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="legal-promo-button" disabled={clearanceMutation.isPending}>
                Save decision
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default LegalOperationsPage;
