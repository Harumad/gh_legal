import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Download, FileText, FolderPlus, Gavel, Landmark, Pencil, Plus, Search, Sparkles, Trash2, Upload, Users } from "lucide-react";
import { toast } from "../../Components/ui";
import { api } from "../../service/api";
import {
  useCourtFormWorkspaceCopy,
  useCourtForms,
  useDocumentUpload,
  useLegalClients,
  useLegalDocuments,
  useLegalMatters,
  useLegalMutation,
} from "../../hooks/useLegalData";

const templates = [
  { name: "Statement of Claim", type: "DOCX", description: "Pleadings with parties, facts and relief sought.", icon: Gavel },
  { name: "Affidavit in Support", type: "DOCX", description: "Deponent details, paragraphs and verification block.", icon: FileText },
  { name: "Tenancy Agreement", type: "DOCX", description: "Property terms, rent, notice and execution blocks.", icon: Landmark },
  { name: "Client Engagement Letter", type: "DOCX", description: "Scope, fees, client details and acceptance.", icon: Users },
];

const statuses = ["draft", "review", "filed", "served", "signed", "archived"];

const saveBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename || "document.pdf";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

const DraftBriefPanel = ({ matters, clients }) => {
  const [title, setTitle] = useState("Statement of Claim");
  const [clientId, setClientId] = useState("");
  const [matterId, setMatterId] = useState("");
  const [facts, setFacts] = useState("");
  const [brief, setBrief] = useState("");

  const generate = () => {
    const client = (clients || []).find((item) => item.id === clientId)?.name || "Client name";
    const matter = (matters || []).find((item) => item.id === matterId);
    const matterLine = matter
      ? `Matter: ${matter.title}${matter.caseNumber ? ` (${matter.caseNumber})` : ""}${matter.court ? ` · ${matter.court}` : ""}`
      : "Matter: Not linked";
    setBrief(
      [
        `DRAFTING BRIEF — ${title}`,
        `Client: ${client}`,
        matterLine,
        "",
        "Objective",
        "State the relief or outcome the client wants and the document required to pursue it.",
        "",
        "Key facts",
        facts.trim() || "Insert the facts in numbered paragraphs, with dates and supporting documents.",
        "",
        "Authorities and verification",
        "List Ghanaian statutes, regulations and cases to be checked. Verify every citation before filing.",
        "",
        "Review standard",
        "AI-assisted drafting is a starting point only. Confirm parties, court, dates, relief sought and procedural compliance.",
      ].join("\n")
    );
  };

  const downloadBrief = () => {
    if (!brief) return;
    const blob = new Blob([brief], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "drafting-brief.txt";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Drafting brief builder</h2>
        <span className="legal-card-link"><Sparkles size={12} /> Ghana workspace helper</span>
      </div>
      <div className="legal-card-body">
        <div className="legal-template-grid">
          <label className="legal-field">
            <span>Document</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} />
          </label>
          <label className="legal-field">
            <span>Client</span>
            <select value={clientId} onChange={(event) => setClientId(event.target.value)}>
              <option value="">No client selected</option>
              {(clients || []).map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </label>
          <label className="legal-field">
            <span>Matter</span>
            <select value={matterId} onChange={(event) => setMatterId(event.target.value)}>
              <option value="">No matter selected</option>
              {(matters || []).map((matter) => (
                <option key={matter.id} value={matter.id}>{matter.title}</option>
              ))}
            </select>
          </label>
          <label className="legal-field">
            <span>Key facts</span>
            <textarea value={facts} onChange={(event) => setFacts(event.target.value)} />
          </label>
        </div>
        <div className="legal-module-actions">
          <button type="button" className="legal-promo-button" onClick={generate}>
            <Sparkles size={14} /> Generate brief
          </button>
          <button type="button" className="legal-action" onClick={downloadBrief} disabled={!brief}>
            <Download size={13} /> Download brief
          </button>
        </div>
        {brief && (
          <textarea className="legal-brief-output" value={brief} readOnly aria-label="Generated drafting brief" />
        )}
      </div>
    </section>
  );
};

const DocumentStudioPage = () => {
  const documents = useLegalDocuments({ limit: 500 });
  const matters = useLegalMatters({ limit: 500 });
  const clients = useLegalClients({ limit: 500 });
  const courtForms = useCourtForms();
  const mutation = useLegalMutation("documents");
  const courtFormCopy = useCourtFormWorkspaceCopy();
  const uploadMutation = useDocumentUpload();
  const uploadFileRef = useRef(null);
  const [search, setSearch] = useState("");
  const [courtFormSearch, setCourtFormSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploadDraft, setUploadDraft] = useState(null);
  const [form, setForm] = useState({
    name: "",
    matterId: "",
    clientId: "",
    fileType: "DOCX",
    status: "draft",
    uploadedBy: "Haruna Mohammed",
    notes: "",
  });

  const rows = useMemo(() => {
    const values = documents.data || [];
    const needle = search.trim().toLowerCase();
    if (!needle) return values;
    return values.filter((record) =>
      `${record.name} ${record.fileType} ${record.status} ${record.notes}`.toLowerCase().includes(needle)
    );
  }, [documents.data, search]);

  const courtFormRows = useMemo(() => {
    const values = courtForms.data || [];
    const needle = courtFormSearch.trim().toLowerCase();
    if (!needle) return values;
    return values.filter((record) =>
      `${record.title} ${record.category} ${record.filename}`.toLowerCase().includes(needle)
    );
  }, [courtForms.data, courtFormSearch]);

  const downloadCourtForm = async (courtForm) => {
    try {
      const { blob, filename } = await api.legal.courtFormFile(courtForm.id);
      saveBlob(blob, filename || courtForm.filename);
    } catch {
      toast.error("The court form could not be downloaded.");
    }
  };

  const downloadDocumentFile = async (document) => {
    try {
      const { blob, filename } = await api.legal.documentFile(document.id);
      saveBlob(blob, filename || document.name || "document.pdf");
    } catch {
      toast.error("The document file could not be opened.");
    }
  };

  const addCourtFormToWorkspace = async (courtForm) => {
    try {
      await courtFormCopy.mutateAsync({ id: courtForm.id, data: { notes: `Working copy of ${courtForm.title}.` } });
      toast.success("Court form working copy saved in the workspace.");
    } catch {
      toast.error("The court form could not be added to the workspace.");
    }
  };

  const openCompletedUpload = (courtForm) => {
    setUploadDraft({
      form: courtForm,
      file: null,
      matterId: "",
      clientId: "",
      status: "review",
      notes: `Completed copy of ${courtForm.title}.`,
    });
  };

  const submitCompletedUpload = async (event) => {
    event.preventDefault();
    if (!uploadDraft?.file) {
      toast.error("Choose the completed PDF file first.");
      return;
    }
    const formData = new FormData();
    formData.append("file", uploadDraft.file);
    formData.append("matterId", uploadDraft.matterId);
    formData.append("clientId", uploadDraft.clientId);
    formData.append("status", uploadDraft.status);
    formData.append("notes", uploadDraft.notes);
    formData.append("templateId", uploadDraft.form.id);
    try {
      await uploadMutation.mutateAsync(formData);
      toast.success("Completed court form saved in the workspace.");
      if (uploadFileRef.current) uploadFileRef.current.value = "";
      setUploadDraft(null);
    } catch (error) {
      toast.error(error?.message || "The completed form could not be uploaded.");
    }
  };

  const createFromTemplate = async (template) => {
    try {
      await mutation.mutateAsync({
        method: "create",
        data: {
          name: `${template.name} - Draft.docx`,
          matterId: "",
          clientId: "",
          fileType: template.type,
          status: "draft",
          uploadedBy: "Haruna Mohammed",
          notes: `Draft created from the ${template.name} template. Verify all clauses and citations.`,
        },
      });
      toast.success(`${template.name} draft created.`);
    } catch {
      toast.error("The draft could not be created.");
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      matterId: "",
      clientId: "",
      fileType: "DOCX",
      status: "draft",
      uploadedBy: "Haruna Mohammed",
      notes: "",
    });
    setFormOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    setForm({
      name: record.name || "",
      matterId: record.matterId || "",
      clientId: record.clientId || "",
      fileType: record.fileType || "DOCX",
      status: record.status || "draft",
      uploadedBy: record.uploadedBy || "",
      notes: record.notes || "",
    });
    setFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      if (editing) {
        await mutation.mutateAsync({ method: "update", id: editing.id, data: form });
        toast.success("Document updated.");
      } else {
        await mutation.mutateAsync({ method: "create", data: form });
        toast.success("Document added.");
      }
      setFormOpen(false);
    } catch {
      toast.error("The document could not be saved.");
    }
  };

  const handleDelete = async (record) => {
    if (!window.confirm(`Remove ${record.name}?`)) return;
    try {
      await mutation.mutateAsync({ method: "delete", id: record.id });
      toast.success("Document removed.");
    } catch {
      toast.error("The document could not be removed.");
    }
  };

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">Drafting workspace</div>
          <h1 className="legal-module-title">Document Studio</h1>
          <p className="legal-module-description">
            Start from a Ghana legal template, link it to a client or matter, and track the document through review and filing.
          </p>
          <div className="legal-module-actions">
            <Link className="legal-action" to="/dashboard/assistant?command=%2Fdraft">
              Ask the assistant to draft <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        <span className="legal-module-icon"><FileText size={22} /></span>
      </section>

      <DraftBriefPanel matters={matters.data || []} clients={clients.data || []} />

      <section className="legal-template-grid">
        {templates.map((template) => {
          const Icon = template.icon;
          return (
            <div className="legal-template-card" key={template.name}>
              <span className="legal-info-icon"><Icon size={18} /></span>
              <div>
                <h2>{template.name}</h2>
                <p>{template.description}</p>
              </div>
              <button type="button" className="legal-action" onClick={() => createFromTemplate(template)}>
                <Plus size={13} /> Create draft
              </button>
            </div>
          );
        })}
      </section>

      <section className="legal-card">
        <div className="legal-card-header">
          <h2 className="legal-card-title">Court Forms Library</h2>
          <span className="legal-card-link"><FileText size={12} /> {(courtForms.data || []).length} original PDFs</span>
        </div>
        <div className="legal-card-body">
          <div className="legal-manager-toolbar">
            <div className="legal-manager-search">
              <Search size={15} />
              <input
                value={courtFormSearch}
                onChange={(event) => setCourtFormSearch(event.target.value)}
                placeholder="Search court forms…"
                aria-label="Search court forms"
              />
            </div>
          </div>
          <div className="legal-demo-notice">
            Original court forms are served unchanged. Save a working copy, complete it outside the app, then upload the finished PDF to the workspace.
          </div>
          {courtForms.isLoading && <div className="legal-empty">Loading court forms…</div>}
          {courtForms.isError && (
            <div className="legal-demo-notice">The court forms library is unavailable. Confirm the API is running.</div>
          )}
          {!courtForms.isLoading && courtFormRows.length === 0 && (
            <div className="legal-empty">No court forms match your search.</div>
          )}
          {courtFormRows.map((courtForm) => (
            <div className="legal-manager-row" key={courtForm.id}>
              <div className="legal-manager-values">
                <div className="legal-manager-value">
                  <span>Form</span>
                  <strong>{courtForm.title}</strong>
                </div>
                <div className="legal-manager-value">
                  <span>Category</span>
                  <strong>{courtForm.category}</strong>
                </div>
                <div className="legal-manager-value">
                  <span>Pages</span>
                  <strong>{courtForm.pages || "—"}</strong>
                </div>
              </div>
              <div className="legal-manager-flags">
                <button type="button" className="legal-action" onClick={() => downloadCourtForm(courtForm)}>
                  <Download size={13} /> PDF
                </button>
                <button
                  type="button"
                  className="legal-action"
                  onClick={() => addCourtFormToWorkspace(courtForm)}
                  disabled={courtFormCopy.isPending}
                >
                  <FolderPlus size={13} /> Workspace
                </button>
                <button type="button" className="legal-action" onClick={() => openCompletedUpload(courtForm)}>
                  <Upload size={13} /> Completed
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="legal-card">
        <div className="legal-manager-toolbar">
          <div className="legal-manager-search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search documents…"
              aria-label="Search documents"
            />
          </div>
          <div className="legal-module-actions">
            <button type="button" className="legal-promo-button" onClick={openCreate}>
              <Plus size={14} /> Add document
            </button>
          </div>
        </div>

        <div className="legal-card-body">
          <div className="legal-demo-notice">
            Document records are metadata drafts only. Upload, storage, version history and e-signature must be connected before production use.
          </div>
          {documents.isLoading && <div className="legal-empty">Loading documents…</div>}
          {documents.isError && (
            <div className="legal-demo-notice">Live records are unavailable. Confirm the API is running.</div>
          )}
          {!documents.isLoading && rows.length === 0 && (
            <div className="legal-empty">No documents found yet. Create a draft from a template above.</div>
          )}
          {rows.map((document) => (
            <div className="legal-manager-row" key={document.id}>
              <div className="legal-manager-values">
                <div className="legal-manager-value">
                  <span>Document</span>
                  <strong>{document.name}</strong>
                </div>
                <div className="legal-manager-value">
                  <span>Type</span>
                  <strong>{document.fileType || "DOCX"}</strong>
                </div>
                <div className="legal-manager-value">
                  <span>Status</span>
                  <strong>{document.status || "draft"}</strong>
                </div>
                <div className="legal-manager-value">
                  <span>Uploaded by</span>
                  <strong>{document.uploadedBy || "—"}</strong>
                </div>
                <div className="legal-manager-value">
                  <span>Notes</span>
                  <strong>{document.notes || "—"}</strong>
                </div>
              </div>
              <div className="legal-manager-flags">
                <span className={`legal-file-badge ${document.isDemo ? "docx" : "pdf"}`}>
                  {document.isDemo ? "Demo" : "Live"}
                </span>
                {document.storagePath && (
                  <button type="button" className="legal-icon-button" aria-label="Open document file" onClick={() => downloadDocumentFile(document)}>
                    <Download size={15} />
                  </button>
                )}
                <button type="button" className="legal-icon-button" aria-label="Edit document" onClick={() => openEdit(document)}>
                  <Pencil size={15} />
                </button>
                <button type="button" className="legal-icon-button" aria-label="Delete document" onClick={() => handleDelete(document)}>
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
            <div className="legal-modal-title">{editing ? "Edit document" : "Add document"}</div>
            <label className="legal-field">
              <span>Document name</span>
              <input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} required />
            </label>
            <label className="legal-field">
              <span>Linked matter</span>
              <select value={form.matterId} onChange={(event) => setForm((current) => ({ ...current, matterId: event.target.value }))}>
                <option value="">No linked matter</option>
                {(matters.data || []).map((matter) => (
                  <option key={matter.id} value={matter.id}>{matter.title}</option>
                ))}
              </select>
            </label>
            <label className="legal-field">
              <span>Client</span>
              <select value={form.clientId} onChange={(event) => setForm((current) => ({ ...current, clientId: event.target.value }))}>
                <option value="">No linked client</option>
                {(clients.data || []).map((client) => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
            </label>
            <label className="legal-field">
              <span>File type</span>
              <select value={form.fileType} onChange={(event) => setForm((current) => ({ ...current, fileType: event.target.value }))}>
                {["DOCX", "PDF", "TXT", "ODT"].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="legal-field">
              <span>Status</span>
              <select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                {statuses.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="legal-field">
              <span>Uploaded by</span>
              <input value={form.uploadedBy} onChange={(event) => setForm((current) => ({ ...current, uploadedBy: event.target.value }))} />
            </label>
            <label className="legal-field">
              <span>Notes</span>
              <textarea value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            </label>
            <div className="legal-modal-actions">
              <button type="button" className="legal-action" onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" className="legal-promo-button" disabled={mutation.isPending}>Save</button>
            </div>
          </form>
        </div>
      )}

      {uploadDraft && (
        <div className="legal-modal-backdrop" onMouseDown={() => setUploadDraft(null)}>
          <form className="legal-modal" onSubmit={submitCompletedUpload} onMouseDown={(event) => event.stopPropagation()}>
            <div className="legal-modal-title">Save completed form</div>
            <p className="legal-module-description">{uploadDraft.form.title}</p>
            <label className="legal-field">
              <span>Completed PDF</span>
              <input
                ref={uploadFileRef}
                type="file"
                accept=".pdf,application/pdf"
                required
                onChange={(event) => setUploadDraft((current) => ({ ...current, file: event.target.files?.[0] || null }))}
              />
            </label>
            <label className="legal-field">
              <span>Linked matter</span>
              <select value={uploadDraft.matterId} onChange={(event) => setUploadDraft((current) => ({ ...current, matterId: event.target.value }))}>
                <option value="">No linked matter</option>
                {(matters.data || []).map((matter) => (
                  <option key={matter.id} value={matter.id}>{matter.title}</option>
                ))}
              </select>
            </label>
            <label className="legal-field">
              <span>Client</span>
              <select value={uploadDraft.clientId} onChange={(event) => setUploadDraft((current) => ({ ...current, clientId: event.target.value }))}>
                <option value="">No linked client</option>
                {(clients.data || []).map((client) => (
                  <option key={client.id} value={client.id}>{client.name}</option>
                ))}
              </select>
            </label>
            <label className="legal-field">
              <span>Status</span>
              <select value={uploadDraft.status} onChange={(event) => setUploadDraft((current) => ({ ...current, status: event.target.value }))}>
                {statuses.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="legal-field">
              <span>Notes</span>
              <textarea value={uploadDraft.notes} onChange={(event) => setUploadDraft((current) => ({ ...current, notes: event.target.value }))} />
            </label>
            <div className="legal-modal-actions">
              <button type="button" className="legal-action" onClick={() => setUploadDraft(null)}>Cancel</button>
              <button type="submit" className="legal-promo-button" disabled={uploadMutation.isPending}>Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default DocumentStudioPage;
