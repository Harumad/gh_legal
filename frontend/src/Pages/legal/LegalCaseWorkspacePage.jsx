import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  FileText,
  FolderOpen,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "../../Components/ui";
import {
  useDocumentUpload,
  useMatterDocumentSearch,
  useMatterMemoryMutation,
  useMatterWorkspace,
} from "../../hooks/useLegalData";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(Number(value) * 1000);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

const formatDay = (value) => {
  if (!value) return "—";
  const date = new Date(Number(value) * 1000);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
};

const titleCase = (value) =>
  String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const tabs = [
  { key: "overview", label: "Overview" },
  { key: "documents", label: "Documents" },
  { key: "memory", label: "Case memory" },
];

const emptyMemory = { kind: "fact", title: "", content: "", pinned: false };

const LegalCaseWorkspacePage = () => {
  const { matterId } = useParams();
  const { data, isLoading, isError, refetch } = useMatterWorkspace(matterId);
  const memoryMutation = useMatterMemoryMutation(matterId);
  const uploadMutation = useDocumentUpload();
  const documentSearch = useMatterDocumentSearch();
  const fileRef = useRef(null);
  const [tab, setTab] = useState("overview");
  const [memoryForm, setMemoryForm] = useState(emptyMemory);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [uploadNotes, setUploadNotes] = useState("");
  const [uploadStatus, setUploadStatus] = useState("draft");
  const [documentQuery, setDocumentQuery] = useState("");
  const [documentResults, setDocumentResults] = useState(null);

  const matter = data?.matter || {};
  const counts = data?.counts || {};
  const documents = useMemo(() => data?.documents || [], [data?.documents]);
  const memory = useMemo(() => data?.memory || [], [data?.memory]);
  const events = useMemo(() => data?.events || [], [data?.events]);
  const analyses = useMemo(() => data?.analyses || [], [data?.analyses]);
  const argumentsList = useMemo(() => data?.arguments || [], [data?.arguments]);

  const addMemory = async (event) => {
    event.preventDefault();
    try {
      await memoryMutation.mutateAsync({
        method: "create",
        data: { ...memoryForm, matterId },
      });
      setMemoryForm(emptyMemory);
      setMemoryOpen(false);
      toast.success("Case memory saved.");
    } catch {
      toast.error("The case memory could not be saved.");
    }
  };

  const removeMemory = async (item) => {
    if (!window.confirm("Remove this case memory entry?")) return;
    try {
      await memoryMutation.mutateAsync({ id: item.id, method: "delete" });
      toast.success("Case memory removed.");
    } catch {
      toast.error("The case memory could not be removed.");
    }
  };

  const uploadFile = async (event) => {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.error("Choose a PDF, DOCX, TXT, MD or CSV file first.");
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    formData.append("matterId", matterId);
    formData.append("clientId", matter.clientId || "");
    formData.append("status", uploadStatus);
    formData.append("notes", uploadNotes);
    try {
      const result = await uploadMutation.mutateAsync(formData);
      if (fileRef.current) fileRef.current.value = "";
      setUploadNotes("");
      toast.success(
        result?.chunkCount
          ? `Uploaded and indexed ${result.chunkCount} text sections.`
          : "File uploaded. No readable text was extracted."
      );
      await refetch();
    } catch (error) {
      toast.error(error?.message || "The document could not be uploaded.");
    }
  };

  const searchDocuments = async (event) => {
    event.preventDefault();
    if (!documentQuery.trim()) return;
    try {
      const result = await documentSearch.mutateAsync({
        matterId,
        query: documentQuery.trim(),
        limit: 8,
      });
      setDocumentResults(result);
    } catch {
      toast.error("Matter documents could not be searched.");
    }
  };

  if (isLoading) {
    return (
      <div className="legal-module">
        <div className="legal-empty">Loading matter workspace...</div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="legal-module">
        <section className="legal-module-header">
          <div>
            <div className="legal-module-kicker">Matter workspace</div>
            <h1 className="legal-module-title">Matter unavailable</h1>
            <p className="legal-module-description">
              The matter could not be loaded. Confirm the API is running and that the matter belongs to this workspace.
            </p>
            <div className="legal-module-actions">
              <Link className="legal-action" to="/dashboard/cases">
                <ArrowLeft size={13} /> Back to cases
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="legal-module legal-case-workspace">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">Matter workspace</div>
          <h1 className="legal-module-title">{matter.title || "Untitled matter"}</h1>
          <p className="legal-module-description">
            {[matter.caseNumber, matter.court, matter.practiceArea].filter(Boolean).join(" · ") ||
              "Review the matter record, upload documents and preserve case memory."}
          </p>
          <div className="legal-module-actions">
            <Link className="legal-action" to="/dashboard/cases">
              <ArrowLeft size={13} /> Back to cases
            </Link>
            <Link className="legal-action" to={`/dashboard?matterId=${encodeURIComponent(matterId)}`}>
              <Bot size={13} /> Ask AI about this matter
            </Link>
          </div>
        </div>
        <span className={`legal-status ${String(matter.status || "active").toLowerCase()}`}>
          {titleCase(matter.status || "active")}
        </span>
      </section>

      <div className="legal-summary-strip">
        {[
          { label: "Documents", value: counts.documents },
          { label: "Indexed", value: counts.indexedDocuments },
          { label: "Case memory", value: counts.memory },
          { label: "Court events", value: counts.events },
        ].map((item) => (
          <div className="legal-summary-tile" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value ?? 0}</strong>
          </div>
        ))}
      </div>

      <div className="legal-case-tabs" role="tablist" aria-label="Matter workspace sections">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`legal-case-tab ${tab === item.key ? "active" : ""}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="legal-case-grid">
          <section className="legal-card">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Matter details</h2>
              <span className="legal-card-link"><FolderOpen size={12} /> Live record</span>
            </div>
            <div className="legal-card-body">
              {[
                ["Client", data.client?.name || matter.clientId || "Not linked"],
                ["Case number", matter.caseNumber || "—"],
                ["Court", matter.court || "—"],
                ["Responsible lawyer", matter.responsibleLawyer || "—"],
                ["Adverse parties", (matter.adverseParties || []).join(", ") || "—"],
                ["Next deadline", formatDate(matter.nextDeadline)],
              ].map(([label, value]) => (
                <div className="legal-highlight-row" key={label}>
                  <span className="legal-highlight-dot blue" />
                  <span className="legal-row-main">
                    <span className="legal-row-title">{label}</span>
                    <span className="legal-row-subtitle">{value}</span>
                  </span>
                </div>
              ))}
              {matter.description && (
                <div className="legal-demo-notice">{matter.description}</div>
              )}
            </div>
          </section>

          <section className="legal-card">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Court diary</h2>
              <Link className="legal-card-link" to="/dashboard/calendar">
                Calendar <ArrowRight size={11} />
              </Link>
            </div>
            <div className="legal-card-body">
              {events.length === 0 && <div className="legal-empty">No events linked to this matter.</div>}
              {events.slice(0, 5).map((event) => (
                <div className="legal-highlight-row" key={event.id}>
                  <span className="legal-highlight-dot amber" />
                  <span className="legal-row-main">
                    <span className="legal-row-title">{event.title}</span>
                    <span className="legal-row-subtitle">
                      {formatDate(event.startAt)}{event.court ? ` A� ${event.court}` : ""}
                    </span>
                    {event.outcome && (
                      <span className="legal-row-subtitle">Outcome: {event.outcome}</span>
                    )}
                    {event.reason && (
                      <span className="legal-row-subtitle">Reason: {event.reason}</span>
                    )}
                    {event.directions && (
                      <span className="legal-row-subtitle">Directions: {event.directions}</span>
                    )}
                    {event.nextCourtDate && (
                      <span className="legal-row-subtitle">Next court date: {formatDate(event.nextCourtDate)}</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="legal-card">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Case intelligence</h2>
              <Link className="legal-card-link" to={`/dashboard/case-intelligence?matterId=${encodeURIComponent(matterId)}`}>
                Open <ArrowRight size={11} />
              </Link>
            </div>
            <div className="legal-card-body">
              {analyses.length === 0 && <div className="legal-empty">No case analysis saved yet.</div>}
              {analyses.slice(0, 3).map((item) => (
                <div className="legal-highlight-row" key={item.id}>
                  <span className="legal-highlight-dot green" />
                  <span className="legal-row-main">
                    <span className="legal-row-title">{item.issue || "Case analysis"}</span>
                    <span className="legal-row-subtitle">{formatDay(item.createdAt)}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="legal-card">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Arguments and authorities</h2>
              <Link className="legal-card-link" to={`/dashboard/argument-builder?matterId=${encodeURIComponent(matterId)}`}>
                Build <ArrowRight size={11} />
              </Link>
            </div>
            <div className="legal-card-body">
              {argumentsList.length === 0 && <div className="legal-empty">No argument outline saved yet.</div>}
              {argumentsList.slice(0, 3).map((item) => (
                <div className="legal-highlight-row" key={item.id}>
                  <span className="legal-highlight-dot blue" />
                  <span className="legal-row-main">
                    <span className="legal-row-title">{item.documentType || "Argument outline"}</span>
                    <span className="legal-row-subtitle">{item.position || formatDay(item.createdAt)}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "documents" && (
        <div className="legal-case-grid">
          <section className="legal-card">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Upload to this matter</h2>
              <span className="legal-card-link"><Upload size={12} /> PDF, DOCX, TXT, MD, CSV</span>
            </div>
            <form className="legal-card-body legal-upload-form" onSubmit={uploadFile}>
              <label className="legal-field">
                <span>File</span>
                <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,.csv" required />
              </label>
              <label className="legal-field">
                <span>Status</span>
                <select value={uploadStatus} onChange={(event) => setUploadStatus(event.target.value)}>
                  {["draft", "review", "filed", "signed", "archived"].map((value) => (
                    <option key={value} value={value}>{titleCase(value)}</option>
                  ))}
                </select>
              </label>
              <label className="legal-field">
                <span>Notes</span>
                <textarea
                  value={uploadNotes}
                  onChange={(event) => setUploadNotes(event.target.value)}
                  placeholder="Purpose, source or review note"
                />
              </label>
              <div className="legal-demo-notice">
                Files are stored in this workspace and scoped to the matter. Scanned PDFs without readable text are kept but not indexed.
              </div>
              <button type="submit" className="legal-promo-button" disabled={uploadMutation.isPending}>
                <Upload size={14} /> {uploadMutation.isPending ? "Uploading..." : "Upload document"}
              </button>
            </form>
          </section>

          <section className="legal-card legal-case-span-2">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Matter documents</h2>
              <span className="legal-card-link"><FileText size={12} /> {documents.length} on record</span>
            </div>
            <div className="legal-card-body">
              {documents.length === 0 && <div className="legal-empty">No documents uploaded to this matter.</div>}
              {documents.map((document) => (
                <div className="legal-manager-row" key={document.id}>
                  <div className="legal-manager-values">
                    <div className="legal-manager-value">
                      <span>Document</span>
                      <strong>{document.name}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Type</span>
                      <strong>{document.fileType || "—"}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Status</span>
                      <strong>{titleCase(document.status)}</strong>
                    </div>
                    <div className="legal-manager-value">
                      <span>Indexed</span>
                      <strong>
                        {document.chunkCount
                          ? `${document.chunkCount} sections`
                          : titleCase(document.extractionStatus || "not indexed")}
                      </strong>
                    </div>
                  </div>
                  <div className="legal-manager-flags">
                    <span className={`legal-file-badge ${document.fileType === "DOCX" ? "docx" : "pdf"}`}>
                      {document.fileType || "FILE"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="legal-card legal-case-span-2">
            <div className="legal-card-header">
              <h2 className="legal-card-title">Search indexed matter documents</h2>
              <span className="legal-card-link"><Search size={12} /> Grounded excerpts</span>
            </div>
            <div className="legal-card-body">
              <form className="legal-case-search" onSubmit={searchDocuments}>
                <label className="legal-field">
                  <span>Query</span>
                  <input
                    value={documentQuery}
                    onChange={(event) => setDocumentQuery(event.target.value)}
                    placeholder="e.g. possession since 2015, notice to quit, payment records"
                  />
                </label>
                <button
                  type="submit"
                  className="legal-promo-button"
                  disabled={documentSearch.isPending || !documentQuery.trim()}
                >
                  <Search size={14} /> {documentSearch.isPending ? "Searching..." : "Search"}
                </button>
              </form>
              {!documentResults && (
                <div className="legal-empty">
                  Search asks only this matter's indexed documents. Results are case-file excerpts, not legal authority.
                </div>
              )}
              {documentResults && documentResults.matches.length === 0 && (
                <div className="legal-empty">
                  No indexed passage matched. Try a party name, date, document type or a short factual phrase.
                </div>
              )}
              {documentResults?.matches?.map((match) => (
                <div className="legal-document-match" key={`${match.documentId}-${match.chunkIndex}`}>
                  <div className="legal-document-match-head">
                    <strong>{match.documentName}</strong>
                    <span>
                      {match.fileType || "FILE"} · chunk {match.chunkIndex + 1} · score {match.score}
                    </span>
                  </div>
                  <p>{match.excerpt}</p>
                </div>
              ))}
              {documentResults && (
                <div className="legal-demo-notice">
                  Scanned {documentResults.documentCount} document(s) and {documentResults.chunkCount} indexed
                  section(s). Confirm every excerpt against the original before relying on it.
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {tab === "memory" && (
        <section className="legal-card">
          <div className="legal-card-header">
            <h2 className="legal-card-title">Case memory</h2>
            <button type="button" className="legal-promo-button" onClick={() => setMemoryOpen((value) => !value)}>
              <Plus size={14} /> Add memory
            </button>
          </div>
          <div className="legal-card-body">
            {memoryOpen && (
              <form className="legal-upload-form" onSubmit={addMemory}>
                <label className="legal-field">
                  <span>Type</span>
                  <select
                    value={memoryForm.kind}
                    onChange={(event) => setMemoryForm((current) => ({ ...current, kind: event.target.value }))}
                  >
                    {["fact", "issue", "evidence", "note", "deadline"].map((value) => (
                      <option key={value} value={value}>{titleCase(value)}</option>
                    ))}
                  </select>
                </label>
                <label className="legal-field">
                  <span>Title</span>
                  <input
                    value={memoryForm.title}
                    onChange={(event) => setMemoryForm((current) => ({ ...current, title: event.target.value }))}
                    placeholder="Short label"
                  />
                </label>
                <label className="legal-field">
                  <span>Content</span>
                  <textarea
                    value={memoryForm.content}
                    onChange={(event) => setMemoryForm((current) => ({ ...current, content: event.target.value }))}
                    required
                    placeholder="Verified fact, issue, evidence note or instruction"
                  />
                </label>
                <label className="legal-case-check">
                  <input
                    type="checkbox"
                    checked={memoryForm.pinned}
                    onChange={(event) => setMemoryForm((current) => ({ ...current, pinned: event.target.checked }))}
                  />
                  Pin this memory for the matter summary
                </label>
                <div className="legal-module-actions">
                  <button type="button" className="legal-action" onClick={() => setMemoryOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="legal-promo-button" disabled={memoryMutation.isPending}>
                    Save memory
                  </button>
                </div>
              </form>
            )}
            {memory.length === 0 && <div className="legal-empty">No case memory yet. Add verified facts, issues or evidence notes.</div>}
            {memory.map((item) => (
              <div className="legal-highlight-row" key={item.id}>
                <span className={`legal-highlight-dot ${item.kind === "issue" ? "amber" : item.kind === "evidence" ? "green" : "blue"}`} />
                <span className="legal-row-main">
                  <span className="legal-row-title">
                    {item.pinned ? <Pin size={11} /> : null} {item.title || titleCase(item.kind)}
                  </span>
                  <span className="legal-row-subtitle">{item.content}</span>
                </span>
                <button
                  type="button"
                  className="legal-icon-button"
                  aria-label="Remove case memory"
                  onClick={() => removeMemory(item)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="legal-card legal-case-footer">
        <div className="legal-card-body">
          <div className="legal-demo-notice">
            <ShieldCheck size={14} /> Matter files and memory are tenant-scoped. AI answers remain drafts for lawyer verification and are not legal advice.
          </div>
        </div>
      </section>
    </div>
  );
};

export default LegalCaseWorkspacePage;
