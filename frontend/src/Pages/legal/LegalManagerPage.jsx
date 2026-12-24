import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, FolderOpen, Pencil, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "../../Components/ui";
import {
  useConflictCheck,
  useLegalClients,
  useLegalDocuments,
  useLegalEvents,
  useLegalMatters,
  useLegalMutation,
} from "../../hooks/useLegalData";

const asInputDate = (value) => {
  if (!value) return "";
  const date = new Date(Number(value) * 1000);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
};

const asTimestamp = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : Math.floor(date.getTime() / 1000);
};

const EventCalendar = ({ events }) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start.getTime() + index * 86400000);
    return {
      key: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString([], { weekday: "short" }),
      day: date.getDate(),
      month: date.toLocaleDateString([], { month: "short" }),
    };
  });
  const items = (events || [])
    .filter((event) => Number(event.startAt) >= Math.floor(start.getTime() / 1000))
    .sort((a, b) => Number(a.startAt || 0) - Number(b.startAt || 0));

  return (
    <section className="legal-card legal-calendar-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Next 7 days</h2>
        <span className="legal-card-link"><CalendarDays size={12} /> Court diary view</span>
      </div>
      <div className="legal-card-body">
        {items.length === 0 && <div className="legal-empty">No court events scheduled in the next 7 days.</div>}
        <div className="legal-calendar-strip">
          {days.map((day) => {
            const dayItems = items.filter((event) => {
              const date = new Date(Number(event.startAt) * 1000);
              return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day.key;
            });
            return (
              <div className="legal-calendar-day" key={day.key}>
                <div className="legal-calendar-date">
                  <span>{day.label}</span>
                  <strong>{day.day}</strong>
                  <span>{day.month}</span>
                </div>
                <div className="legal-calendar-events">
                  {dayItems.length === 0 ? (
                    <span className="legal-calendar-empty">No event</span>
                  ) : (
                    dayItems.map((event) => (
                      <div className="legal-calendar-event" key={event.id}>
                        <strong>{event.title}</strong>
                        <span>
                          {new Date(Number(event.startAt) * 1000).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {event.court ? ` · ${event.court}` : ""}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const resources = {
  clients: {
    title: "Client Management",
    kicker: "Client relations",
    description: "Maintain verified client records, contact details and conflict status.",
    columns: [
      { key: "name", label: "Client" },
      { key: "phone", label: "Phone" },
      { key: "email", label: "Email" },
      { key: "conflictStatus", label: "Conflict" },
    ],
    fields: [
      { name: "name", label: "Full name", required: true },
      { name: "phone", label: "Phone" },
      { name: "email", label: "Email", type: "email" },
      { name: "clientType", label: "Client type", type: "select", options: ["individual", "company"] },
      { name: "companyName", label: "Company name" },
      { name: "address", label: "Address", type: "textarea" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    defaults: { name: "", phone: "", email: "", clientType: "individual", companyName: "", address: "", notes: "" },
    dateFields: [],
  },
  matters: {
    title: "Case Management",
    kicker: "Practice management",
    description: "Track matters, courts, responsible lawyers, deadlines and adverse parties.",
    columns: [
      { key: "title", label: "Matter" },
      { key: "caseNumber", label: "Case number" },
      { key: "court", label: "Court" },
      { key: "status", label: "Status" },
    ],
    fields: [
      { name: "title", label: "Matter title", required: true },
      { name: "clientId", label: "Client ID" },
      { name: "caseNumber", label: "Case number" },
      { name: "court", label: "Court" },
      { name: "practiceArea", label: "Practice area" },
      { name: "status", label: "Status", type: "select", options: ["active", "hearing", "pending", "on_hold", "closed", "appeal"] },
      { name: "responsibleLawyer", label: "Responsible lawyer" },
      { name: "openDate", label: "Opened", type: "datetime-local" },
      { name: "nextDeadline", label: "Next deadline", type: "datetime-local" },
      { name: "adverseParties", label: "Adverse parties, comma separated" },
      { name: "description", label: "Description", type: "textarea" },
    ],
    defaults: {
      title: "",
      clientId: "",
      caseNumber: "",
      court: "",
      practiceArea: "",
      status: "active",
      responsibleLawyer: "",
      openDate: "",
      nextDeadline: "",
      adverseParties: "",
      description: "",
    },
    dateFields: ["openDate", "nextDeadline"],
    listFields: ["adverseParties"],
  },
  documents: {
    title: "Document Studio",
    kicker: "Document workspace",
    description: "Manage document metadata, linked matters, status and review notes.",
    columns: [
      { key: "name", label: "Document" },
      { key: "fileType", label: "Type" },
      { key: "status", label: "Status" },
      { key: "updatedAt", label: "Updated" },
    ],
    fields: [
      { name: "name", label: "Document name", required: true },
      { name: "matterId", label: "Matter ID" },
      { name: "clientId", label: "Client ID" },
      { name: "fileType", label: "File type", type: "select", options: ["", "PDF", "DOCX", "TXT"] },
      { name: "fileSize", label: "File size in bytes", type: "number" },
      { name: "status", label: "Status", type: "select", options: ["draft", "review", "filed", "signed", "archived"] },
      { name: "uploadedBy", label: "Uploaded by" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    defaults: {
      name: "",
      matterId: "",
      clientId: "",
      fileType: "",
      fileSize: 0,
      status: "draft",
      uploadedBy: "",
      notes: "",
    },
    dateFields: [],
  },
  events: {
    title: "Court Calendar",
    kicker: "Court diary",
    description: "Manage court appearances, filing deadlines and practice events.",
    columns: [
      { key: "title", label: "Event" },
      { key: "court", label: "Court" },
      { key: "startAt", label: "Date" },
      { key: "eventType", label: "Type" },
    ],
    fields: [
      { name: "title", label: "Event title", required: true },
      { name: "eventType", label: "Event type", type: "select", options: ["hearing", "deadline", "meeting", "filing", "other"] },
      { name: "court", label: "Court" },
      { name: "matterId", label: "Matter ID" },
      { name: "startAt", label: "Starts", type: "datetime-local", required: true },
      { name: "endAt", label: "Ends", type: "datetime-local" },
      { name: "location", label: "Location" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
    defaults: {
      title: "",
      eventType: "hearing",
      court: "",
      matterId: "",
      startAt: "",
      endAt: "",
      location: "",
      notes: "",
    },
    dateFields: ["startAt", "endAt"],
  },
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(Number(value) * 1000);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
};

const displayValue = (record, field) => {
  if (field.key === "startAt") return formatDate(record[field.key]);
  if (field.key === "updatedAt") return formatDate(record[field.key]);
  if (field.key === "adverseParties") return (record.adverseParties || []).join(", ") || "—";
  return record[field.key] || "—";
};

const LegalResourceManager = ({ resource, query }) => {
  const config = resources[resource] || resources.clients;
  const mutation = useLegalMutation(resource);
  const conflictMutation = useConflictCheck();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(config.defaults);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictName, setConflictName] = useState("");

  const records = useMemo(() => {
    const values = query.data || [];
    const needle = search.trim().toLowerCase();
    if (!needle) return values;
    return values.filter((record) =>
      Object.values(record).some((value) => String(value || "").toLowerCase().includes(needle))
    );
  }, [query.data, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(config.defaults);
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    const next = { ...config.defaults };
    config.fields.forEach((field) => {
      if (config.dateFields.includes(field.name)) {
        next[field.name] = asInputDate(record[field.name]);
      } else if (field.name === "adverseParties") {
        next[field.name] = (record[field.name] || []).join(", ");
      } else {
        next[field.name] = record[field.name] ?? "";
      }
    });
    setForm(next);
    setFormOpen(true);
  };

  const buildPayload = () => {
    const payload = { ...form };
    config.dateFields.forEach((field) => {
      payload[field] = asTimestamp(form[field]);
    });
    if (config.listFields?.includes("adverseParties")) {
      payload.adverseParties = String(form.adverseParties || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    if (config.fields.some((field) => field.name === "fileSize")) {
      payload.fileSize = Number(form.fileSize || 0);
    }
    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const payload = buildPayload();
      if (editing) {
        await mutation.mutateAsync({ id: editing.id, data: payload, method: "update" });
        toast.success("Record updated.");
      } else {
        await mutation.mutateAsync({ data: payload, method: "create" });
        toast.success("Record created.");
      }
      setFormOpen(false);
    } catch {
      toast.error("The record could not be saved.");
    }
  };

  const handleDelete = async (record) => {
    if (!window.confirm(`Delete ${record.name || record.title}?`)) return;
    try {
      await mutation.mutateAsync({ id: record.id, method: "delete" });
      toast.success("Record removed.");
    } catch {
      toast.error("The record could not be removed.");
    }
  };

  const handleConflictCheck = async (event) => {
    event.preventDefault();
    try {
      await conflictMutation.mutateAsync({ clientName: conflictName, matterTitle: "", adverseParties: [] });
      setConflictName("");
      setConflictOpen(false);
      toast.success("Conflict check completed.");
    } catch {
      toast.error("Conflict check failed.");
    }
  };

  const Icon = config.title === "Court Calendar" ? ShieldCheck : Plus;

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">{config.kicker}</div>
          <h1 className="legal-module-title">{config.title}</h1>
          <p className="legal-module-description">{config.description}</p>
          <div className="legal-module-actions">
            <Link className="legal-action" to="/dashboard">
              Back to dashboard <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      {resource === "events" && <EventCalendar events={records} />}

      <section className="legal-card">
        <div className="legal-manager-toolbar">
          <div className="legal-manager-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${resource}...`}
              aria-label={`Search ${resource}`}
            />
          </div>
          <div className="legal-module-actions">
            {resource === "clients" && (
              <button type="button" className="legal-action" onClick={() => setConflictOpen(true)}>
                <ShieldCheck size={14} /> Check conflict
              </button>
            )}
            <button type="button" className="legal-promo-button" onClick={openCreate}>
              <Icon size={14} /> Add {resource === "matters" ? "matter" : resource.slice(0, -1)}
            </button>
          </div>
        </div>

        <div className="legal-card-body">
          {query.isLoading && <div className="legal-empty">Loading records...</div>}
          {query.isError && (
            <div className="legal-demo-notice">
              Live records are unavailable. Confirm the API is running.
            </div>
          )}
          {!query.isLoading && records.length === 0 && <div className="legal-empty">No records found yet.</div>}
          {records.map((record) => (
            <div className="legal-manager-row" key={record.id}>
              <div className="legal-manager-values">
                {config.columns.map((field) => (
                  <div className="legal-manager-value" key={field.key}>
                    <span>{field.label}</span>
                    <strong>{displayValue(record, field)}</strong>
                  </div>
                ))}
              </div>
              <div className="legal-manager-flags">
                <span className={`legal-file-badge ${record.isDemo ? "docx" : "pdf"}`}>
                  {record.isDemo ? "Demo" : "Live"}
                </span>
                {resource === "matters" && (
                  <Link
                    className="legal-icon-button"
                    to={`/dashboard/cases/${encodeURIComponent(record.id)}`}
                    aria-label="Open matter workspace"
                  >
                    <FolderOpen size={15} />
                  </Link>
                )}
                <button type="button" className="legal-icon-button" aria-label="Edit record" onClick={() => openEdit(record)}>
                  <Pencil size={15} />
                </button>
                <button type="button" className="legal-icon-button" aria-label="Delete record" onClick={() => handleDelete(record)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {formOpen && (
        <div className="legal-modal-backdrop" onMouseDown={() => setFormOpen(false)}>
          <form className="legal-modal" onSubmit={handleSubmit} onMouseDown={(event) => event.stopPropagation()}>
            <div className="legal-modal-title">
              {editing ? "Edit" : "Add"} {resource === "matters" ? "matter" : resource.slice(0, -1)}
            </div>
            {config.fields.map((field) => (
              <label className="legal-field" key={field.name}>
                <span>{field.label}</span>
                {field.type === "textarea" ? (
                  <textarea
                    value={form[field.name] ?? ""}
                    onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                    required={field.required}
                  />
                ) : field.type === "select" ? (
                  <select
                    value={form[field.name] ?? ""}
                    onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                  >
                    {field.options.map((option) => (
                      <option key={option} value={option}>
                        {option || "—"}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type || "text"}
                    value={form[field.name] ?? ""}
                    onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                    required={field.required}
                  />
                )}
              </label>
            ))}
            <div className="legal-modal-actions">
              <button type="button" className="legal-action" onClick={() => setFormOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="legal-promo-button" disabled={mutation.isPending}>
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {conflictOpen && (
        <div className="legal-modal-backdrop" onMouseDown={() => setConflictOpen(false)}>
          <form className="legal-modal legal-modal-small" onSubmit={handleConflictCheck} onMouseDown={(event) => event.stopPropagation()}>
            <div className="legal-modal-title">Run conflict check</div>
            <label className="legal-field">
              <span>Client or party name</span>
              <input value={conflictName} onChange={(event) => setConflictName(event.target.value)} required />
            </label>
            {conflictMutation.data && (
              <div className={`legal-demo-notice ${conflictMutation.data.status === "clear" ? "clear" : "warning"}`}>
                {conflictMutation.data.status === "clear"
                  ? "No matching client, matter or adverse party found."
                  : `${conflictMutation.data.matches.length} possible match(es) found. Review before opening the matter.`}
              </div>
            )}
            <div className="legal-modal-actions">
              <button type="button" className="legal-action" onClick={() => setConflictOpen(false)}>
                Close
              </button>
              <button type="submit" className="legal-promo-button" disabled={conflictMutation.isPending}>
                Run check
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const ClientManager = () => (
  <LegalResourceManager resource="clients" query={useLegalClients({ limit: 500 })} />
);

const MatterManager = () => (
  <LegalResourceManager resource="matters" query={useLegalMatters({ limit: 500 })} />
);

const DocumentManager = () => (
  <LegalResourceManager resource="documents" query={useLegalDocuments({ limit: 500 })} />
);

const EventManager = () => (
  <LegalResourceManager resource="events" query={useLegalEvents({ limit: 500 })} />
);

const LegalManagerPage = ({ resource }) => {
  if (resource === "matters") return <MatterManager />;
  if (resource === "documents") return <DocumentManager />;
  if (resource === "events") return <EventManager />;
  return <ClientManager />;
};

export default LegalManagerPage;
