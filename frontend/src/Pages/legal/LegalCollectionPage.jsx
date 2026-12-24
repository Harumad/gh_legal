import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "../../Components/ui";
import { useLegalResource, useWorkspaceMutation } from "../../hooks/useLegalData";

const displayValue = (value) => {
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
};

const LegalCollectionPage = ({
  resource,
  kicker,
  title,
  description,
  icon: Icon,
  addLabel,
  fields,
  columns,
  defaults,
  searchPlaceholder,
  notice,
  children,
}) => {
  const query = useLegalResource(resource);
  const mutation = useWorkspaceMutation(resource);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaults || {});

  const statuses = useMemo(() => {
    const values = query.data || [];
    return Array.from(
      new Set(
        values
          .filter((record) => record && typeof record.status === "string" && record.status.trim())
          .map((record) => record.status.trim())
      )
    ).sort((a, b) => a.localeCompare(b));
  }, [query.data]);

  const activeStatus = statuses.includes(statusFilter) ? statusFilter : "All statuses";

  const records = useMemo(() => {
    const values = query.data || [];
    const needle = search.trim().toLowerCase();
    return values.filter((record) => {
      if (activeStatus !== "All statuses" && String(record.status ?? "").trim() !== activeStatus) return false;
      if (!needle) return true;
      return Object.values(record).some((value) => displayValue(value).toLowerCase().includes(needle));
    });
  }, [query.data, search, activeStatus]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...(defaults || {}) });
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    const next = { ...(defaults || {}) };
    fields.forEach((field) => {
      next[field.name] = Array.isArray(record[field.name])
        ? record[field.name].join(", ")
        : record[field.name] ?? "";
    });
    setForm(next);
    setFormOpen(true);
  };

  const buildPayload = () => {
    const payload = { ...form };
    fields.forEach((field) => {
      if (field.type === "number") payload[field.name] = Number(form[field.name] || 0);
      if (field.type === "checkbox") payload[field.name] = Boolean(form[field.name]);
      if (field.list) {
        payload[field.name] = String(form[field.name] || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
      }
    });
    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      if (editing) {
        await mutation.mutateAsync({ id: editing.id, data: buildPayload(), method: "update" });
        toast.success("Record updated.");
      } else {
        await mutation.mutateAsync({ data: buildPayload(), method: "create" });
        toast.success("Record created.");
      }
      setFormOpen(false);
    } catch {
      toast.error("The record could not be saved.");
    }
  };

  const handleDelete = async (record) => {
    if (!window.confirm(`Remove ${record.title || record.name || "this record"}?`)) return;
    try {
      await mutation.mutateAsync({ id: record.id, method: "delete" });
      toast.success("Record removed.");
    } catch {
      toast.error("The record could not be removed.");
    }
  };

  const handleExport = () => {
    const escapeCell = (value) => `"${displayValue(value).replace(/"/g, '""')}"`;
    const header = columns.map((column) => escapeCell(column.label)).join(",");
    const lines = records.map((record) =>
      columns.map((column) => escapeCell(record[column.key])).join(",")
    );
    const csv = `\uFEFF${[header, ...lines].join("\r\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${resource}-records.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">{kicker}</div>
          <h1 className="legal-module-title">{title}</h1>
          <p className="legal-module-description">{description}</p>
          <div className="legal-module-actions">
            <Link className="legal-action" to="/dashboard">
              Back to dashboard <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        {Icon && (
          <span className="legal-module-icon">
            <Icon size={22} />
          </span>
        )}
      </section>

      {children}

      <section className="legal-card">
        <div className="legal-manager-toolbar">
          <div className="legal-manager-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder || `Search ${title}...`}
              aria-label={`Search ${title}`}
            />
          </div>
          <div className="legal-module-actions">
            <span className="legal-card-link">{records.length} record(s)</span>
            <select
              className="legal-action"
              value={activeStatus}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              <option value="All statuses">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button type="button" className="legal-action" onClick={handleExport}>
              <Download size={14} /> Export CSV
            </button>
            <button type="button" className="legal-promo-button" onClick={openCreate}>
              <Plus size={14} /> {addLabel || "Add record"}
            </button>
          </div>
        </div>

        <div className="legal-card-body">
          {notice && <div className="legal-demo-notice">{notice}</div>}
          {query.isLoading && <div className="legal-empty">Loading records...</div>}
          {query.isError && (
            <div className="legal-demo-notice">Live records are unavailable. Confirm the API is running.</div>
          )}
          {!query.isLoading && records.length === 0 && (
            <div className="legal-empty">No records found yet. Add the first record when ready.</div>
          )}
          {records.map((record) => (
            <div className="legal-manager-row" key={record.id}>
              <div className="legal-manager-values">
                {columns.map((column) => (
                  <div className="legal-manager-value" key={column.key}>
                    <span>{column.label}</span>
                    <strong className={column.className ? column.className(record) : undefined}>
                      {column.render ? column.render(record) : displayValue(record[column.key])}
                    </strong>
                  </div>
                ))}
              </div>
              <div className="legal-manager-flags">
                <span className={`legal-file-badge ${record.isDemo ? "docx" : "pdf"}`}>
                  {record.isDemo ? "Demo" : "Live"}
                </span>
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
              {editing ? "Edit" : "Add"} {title.replace(/ & .*/, "")}
            </div>
            {fields.map((field) => (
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
                    {(field.options || []).map((option) => (
                      <option key={option} value={option}>
                        {option || "—"}
                      </option>
                    ))}
                  </select>
                ) : field.type === "checkbox" ? (
                  <input
                    type="checkbox"
                    checked={Boolean(form[field.name])}
                    onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.checked }))}
                  />
                ) : (
                  <input
                    type={field.type || "text"}
                    value={form[field.name] ?? ""}
                    placeholder={field.placeholder}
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
    </div>
  );
};

export default LegalCollectionPage;
