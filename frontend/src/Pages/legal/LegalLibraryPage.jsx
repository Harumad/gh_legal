import { useEffect, useMemo, useState } from "react";
import { BookOpen, CheckSquare, ExternalLink, Search, ShieldCheck, Square } from "lucide-react";
import { toast } from "../../Components/ui";
import {
  useLegalKnowledgeSearch,
  useLegalSourceScope,
  usePublishedLegalSources,
  useSetLegalSourceScope,
} from "../../hooks/useLegalKnowledge";

const emptyQuery = { query: "", sourceId: "", instrumentType: "", limit: 5 };

const typeLabel = (value) => {
  const map = {
    constitution: "Constitution",
    statute: "Statutes / Acts",
    court_rules: "Court Rules",
    regulation: "Regulations",
    practice_direction: "Practice Directions",
    judgment: "Judgments",
  };
  return map[value] || "Other Sources";
};

const typeOrder = ["constitution", "court_rules", "statute", "regulation", "practice_direction", "judgment", "other"];

const LegalLibraryPage = () => {
  const sources = usePublishedLegalSources();
  const scope = useLegalSourceScope();
  const setScope = useSetLegalSourceScope();
  const [form, setForm] = useState(emptyQuery);
  const [activeQuery, setActiveQuery] = useState(null);
  const [sourceFilter, setSourceFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [localEnabled, setLocalEnabled] = useState(null);
  const results = useLegalKnowledgeSearch(activeQuery, Boolean(activeQuery));

  const availableIds = useMemo(() => (sources.data || []).map((source) => source.id), [sources.data]);

  useEffect(() => {
    if (!sources.data) return;
    if (scope.data && Array.isArray(scope.data.enabledSourceIds)) {
      const available = new Set(availableIds);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocalEnabled(new Set(scope.data.enabledSourceIds.filter((id) => available.has(id))));
    } else if (!scope.isLoading) {
      setLocalEnabled(new Set(availableIds));
    }
  }, [scope.data, scope.isLoading, sources.data, availableIds]);

  const enabledIds = localEnabled || new Set(availableIds);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const runSearch = (event) => {
    event.preventDefault();
    if (form.query.trim().length < 2) {
      toast.error("Enter at least two characters to search.");
      return;
    }
    setActiveQuery({
      query: form.query.trim(),
      sourceId: form.sourceId || undefined,
      instrumentType: form.instrumentType || undefined,
      limit: Number(form.limit) || 5,
    });
  };

  const persistScope = async (nextSet, successMessage) => {
    const nextIds = availableIds.filter((id) => nextSet.has(id));
    setLocalEnabled(new Set(nextIds));
    try {
      const data = await setScope.mutateAsync(nextIds);
      if (data && Array.isArray(data.enabledSourceIds)) {
        const available = new Set(availableIds);
        setLocalEnabled(new Set(data.enabledSourceIds.filter((id) => available.has(id))));
      }
      if (successMessage) toast.success(successMessage);
    } catch {
      if (scope.data && Array.isArray(scope.data.enabledSourceIds)) {
        const available = new Set(availableIds);
        setLocalEnabled(new Set(scope.data.enabledSourceIds.filter((id) => available.has(id))));
      } else {
        setLocalEnabled(new Set(availableIds));
      }
      toast.error("Could not update source selection.");
    }
  };

  const toggleSource = async (source) => {
    const next = new Set(enabledIds);
    const willInclude = !next.has(source.id);
    if (willInclude) next.add(source.id);
    else next.delete(source.id);
    await persistScope(next, willInclude ? `Included: ${source.title}` : `Excluded: ${source.title}`);
  };

  const setAll = async (include) => {
    const next = include ? new Set(availableIds) : new Set();
    await persistScope(next, include ? "All sources included for Counsel AI." : "All sources excluded from Counsel AI.");
  };

  const filteredSources = useMemo(() => {
    const needle = sourceFilter.trim().toLowerCase();
    return (sources.data || []).filter((source) => {
      if (typeFilter !== "all" && String(source.instrumentType || "other") !== typeFilter) return false;
      if (!needle) return true;
      return `${source.title} ${source.citation || ""} ${source.instrumentType || ""}`.toLowerCase().includes(needle);
    });
  }, [sources.data, sourceFilter, typeFilter]);

  const copyCitation = (record) => {
    const citation = [record.title, record.citation, record.provision].filter(Boolean).join(" - ");
    navigator.clipboard.writeText(citation).then(
      () => toast.success("Citation copied"),
      () => toast.error("The citation could not be copied.")
    );
  };

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">GhanaLII plain-text library</div>
          <h1 className="legal-module-title">Ghana Law Library</h1>
          <p className="legal-module-description">
            Browse the GhanaLII legislation and judgments loaded into this workspace as lightweight text. Tick the documents Counsel AI may rely on for a particular answer; every result shows its source and provision.
          </p>
        </div>
        <span className="legal-module-icon"><BookOpen size={22} /></span>
      </section>

      <div className="legal-demo-notice">
        <ShieldCheck size={16} />
        <span>
          Counsel AI answers from library excerpts only when the documents containing them are ticked below. Excluding documents stops their text being sent to the model; if none are selected, Counsel AI will decline to answer from the library. Confirm amendment status before filing or relying on a provision.
        </span>
      </div>

      <section className="legal-card">
        <div className="legal-card-header">
          <h2 className="legal-card-title">Find a provision</h2>
          <span className="legal-card-link">Keyword search across loaded documents</span>
        </div>
        <div className="legal-card-body">
          <form className="legal-knowledge-search" onSubmit={runSearch}>
            <label className="legal-field">
              <span>Search query</span>
              <input
                value={form.query}
                onChange={(event) => setField("query", event.target.value)}
                placeholder="e.g. Judicial Service Act section 1"
              />
            </label>
            <label className="legal-field">
              <span>Source</span>
              <select value={form.sourceId} onChange={(event) => setField("sourceId", event.target.value)}>
                <option value="">All library sources</option>
                {(sources.data || []).map((source) => (
                  <option key={source.id} value={source.id}>{source.title}</option>
                ))}
              </select>
            </label>
            <label className="legal-field">
              <span>Instrument type</span>
              <select value={form.instrumentType} onChange={(event) => setField("instrumentType", event.target.value)}>
                <option value="">All types</option>
                <option value="constitution">Constitution</option>
                <option value="statute">Statute</option>
                <option value="court_rules">Court rules</option>
                <option value="regulation">Regulation</option>
                <option value="practice_direction">Practice direction</option>
                <option value="judgment">Judgment</option>
                <option value="other">Other</option>
              </select>
            </label>
            <button type="submit" className="legal-promo-button">
              <Search size={14} /> Search law
            </button>
          </form>
        </div>
      </section>

      <section className="legal-card">
        <div className="legal-card-header">
          <h2 className="legal-card-title">Law library sources</h2>
          <span className="legal-card-link">{enabledIds.size}/{sources.data?.length || 0} selected for Counsel AI</span>
        </div>
        <div className="legal-card-body">
          <div className="legal-demo-notice">
            <ShieldCheck size={16} />
            <span>
              {enabledIds.size === 0
                ? "No library documents are selected. Counsel AI will not answer from the library until you tick a document or choose Include all."
                : "All loaded documents are included by default. Untick a document to exclude it, or choose Exclude all to stop Counsel AI using library excerpts."}
            </span>
          </div>

          <div className="legal-library-toolbar">
            <input
              className="legal-library-filter"
              value={sourceFilter}
              onChange={(event) => setSourceFilter(event.target.value)}
              placeholder="Filter by title or citation..."
              aria-label="Filter sources"
            />
            <select className="legal-library-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by type">
              <option value="all">All types</option>
              <option value="constitution">Constitution</option>
              <option value="court_rules">Court rules</option>
              <option value="statute">Statutes / Acts</option>
              <option value="regulation">Regulations</option>
              <option value="practice_direction">Practice directions</option>
              <option value="judgment">Judgments</option>
              <option value="other">Other sources</option>
            </select>
            <div className="legal-library-toolbar-actions">
              <button type="button" className="legal-action" onClick={() => setAll(true)} disabled={setScope.isPending || !sources.data?.length}>Include all</button>
              <button type="button" className="legal-action" onClick={() => setAll(false)} disabled={setScope.isPending || !sources.data?.length}>Exclude all</button>
            </div>
          </div>

          {sources.isLoading && <div className="legal-empty">Loading sources...</div>}
          {sources.error && <div className="legal-empty">Could not load the law sources.</div>}
          {!sources.isLoading && !sources.error && sources.data?.length === 0 && (
            <div className="legal-empty">No legal documents are loaded in the library yet.</div>
          )}

          {!sources.isLoading && filteredSources.length > 0 && (
            <div className="legal-library-table-wrap">
              <table className="legal-library-table">
                <thead>
                  <tr>
                    <th className="col-use">Use</th>
                    <th>Title</th>
                    <th>Citation / Reference</th>
                    <th>Type</th>
                    <th className="col-status">Counsel AI</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSources
                    .slice()
                    .sort((a, b) => {
                      const ta = typeOrder.indexOf(String(a.instrumentType || "other"));
                      const tb = typeOrder.indexOf(String(b.instrumentType || "other"));
                      return (ta === -1 ? 99 : ta) - (tb === -1 ? 99 : tb) || String(a.title || "").localeCompare(String(b.title || ""));
                    })
                    .map((source) => {
                      const included = enabledIds.has(source.id);
                      const quality = source.qualityStatus === "red" || source.qualityStatus === "green" ? source.qualityStatus : "";
                      const qualityTitle = quality === "red" ? (source.qualityReasons || []).join("; ") : "Complete text check passed";
                      return (
                        <tr
                          key={source.id}
                          className={included ? "is-included" : "is-excluded"}
                          onClick={() => toggleSource(source)}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleSource(source); } }}
                          tabIndex={0}
                          aria-pressed={included}
                        >
                          <td className="col-use">
                            <span className="legal-source-check" aria-hidden="true">{included ? <CheckSquare size={17} /> : <Square size={17} />}</span>
                          </td>
                          <td className={`legal-library-title${quality ? ` is-${quality}` : ""}`} title={qualityTitle}>
                            {source.title}
                            {quality === "red" && source.qualityReasons?.length > 0 && (
                              <span className="legal-quality-reason">{source.qualityReasons[0]}</span>
                            )}
                          </td>
                          <td className="legal-library-citation">{source.citation || "—"}</td>
                          <td><span className="legal-library-type">{typeLabel(source.instrumentType || "other")}</span></td>
                          <td className="col-status">
                            <span className={`legal-source-status ${included ? "included" : "excluded"}`}>{included ? "Included" : "Excluded"}</span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
          {!sources.isLoading && sources.data?.length > 0 && filteredSources.length === 0 && (
            <div className="legal-empty">No sources match the current filter.</div>
          )}
        </div>
      </section>

      {activeQuery && (
        <section className="legal-card">
          <div className="legal-card-header">
            <h2 className="legal-card-title">Results for "{activeQuery.query}"</h2>
            <span className="legal-card-link">{results.data?.length || 0} provisions across all loaded documents</span>
          </div>
          <div className="legal-card-body">
            {results.isLoading && <div className="legal-empty">Searching published provisions...</div>}
            {results.error && <div className="legal-empty">Search failed. Please try again.</div>}
            {results.data?.length === 0 && (
              <div className="legal-empty">No provision matched that query in the loaded documents.</div>
            )}
            <div className="legal-knowledge-results">
              {(results.data || []).map((result) => (
                <article className="legal-knowledge-result" key={result.id}>
                  <div className="legal-knowledge-result-head">
                    <strong>{result.provision}</strong>
                    <span>{Math.round((result.score || 0) * 100)}% match</span>
                  </div>
                  <p className="legal-knowledge-source">{result.title} - {result.citation}</p>
                  <p className="legal-knowledge-text">{result.text}</p>
                  <div className="legal-module-actions">
                    <button type="button" className="legal-action" onClick={() => copyCitation(result)}>
                      Copy citation
                    </button>
                    {result.officialUrl && (
                      <a className="legal-action" href={result.officialUrl} target="_blank" rel="noreferrer">
                        Source <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default LegalLibraryPage;
