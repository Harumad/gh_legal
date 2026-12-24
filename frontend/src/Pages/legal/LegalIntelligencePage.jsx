import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, History, Scale, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "../../Components/ui";
import {
  useArgumentBuilder,
  useArgumentBuilderMutation,
  useCaseIntelligence,
  useCaseIntelligenceMutation,
  useLegalMatters,
} from "../../hooks/useLegalData";

const splitList = (value) =>
  String(value || "")
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);

const formatTimestamp = (value) => {
  if (!value) return "—";
  const date = new Date(Number(value) * 1000);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
};

const ResultList = ({ title, items, tone = "blue" }) => {
  if (!items || items.length === 0) return null;
  return (
    <div className="legal-result-section">
      <h3>{title}</h3>
      <ul className="legal-result-list">
        {items.map((item, index) => (
          <li key={`${title}-${index}`}>
            <span className={`legal-highlight-dot ${tone}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const DocumentEvidenceList = ({ items = [] }) => {
  if (!items.length) return null;
  return (
    <div className="legal-result-section">
      <h3>Matter document evidence</h3>
      <div className="legal-document-evidence-list">
        {items.map((item, index) => (
          <div className="legal-document-evidence" key={`${item.documentId}-${item.chunkIndex}-${index}`}>
            <div className="legal-document-match-head">
              <strong>{item.documentName}</strong>
              <span>Chunk {(item.chunkIndex || 0) + 1}</span>
            </div>
            <p>{item.excerpt}</p>
          </div>
        ))}
      </div>
      <div className="legal-demo-notice">
        Extracted from uploaded matter documents. Check each passage against the original before relying on it.
      </div>
    </div>
  );
};

const HistoryList = ({ records, onSelect }) => {
  if (!records || records.length === 0) {
    return <div className="legal-empty">No generated work product yet.</div>;
  }
  return (
    <div className="legal-history-list">
      {records.map((record) => (
        <button className="legal-history-row" type="button" key={record.id} onClick={() => onSelect(record)}>
          <History size={14} />
          <span>
            <strong>{record.issue || record.documentType || "Generated work product"}</strong>
            <span>{formatTimestamp(record.createdAt)}</span>
          </span>
          <ArrowRight size={13} />
        </button>
      ))}
    </div>
  );
};

const MatterSelect = ({ matters, value, onChange }) => (
  <label className="legal-field">
    <span>Linked matter</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">No linked matter</option>
      {matters.map((matter) => (
        <option key={matter.id} value={matter.id}>
          {matter.title} {matter.caseNumber ? `· ${matter.caseNumber}` : ""}
        </option>
      ))}
    </select>
  </label>
);

const Disclaimer = () => (
  <div className="legal-demo-notice">
    Structured work product for lawyer review. It is not legal advice, and every fact, citation and procedural step must be verified before use or filing.
  </div>
);

const CaseIntelligencePanel = () => {
  const [searchParams] = useSearchParams();
  const { data: matters = [] } = useLegalMatters({ limit: 500 });
  const history = useCaseIntelligence({ limit: 100 });
  const mutation = useCaseIntelligenceMutation();
  const [matterId, setMatterId] = useState(() => searchParams.get("matterId") || "");
  const [issue, setIssue] = useState("");
  const [facts, setFacts] = useState("");
  const [adverseParties, setAdverseParties] = useState("");
  const [jurisdiction, setJurisdiction] = useState("Ghana");
  const [result, setResult] = useState(null);

  const handleMatterChange = (value) => {
    setMatterId(value);
    const selected = matters.find((matter) => matter.id === value);
    if (selected) {
      setIssue((current) => current || selected.practiceArea || "");
      setAdverseParties((current) => current || (selected.adverseParties || []).join(", "));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const record = await mutation.mutateAsync({
        matterId,
        issue,
        facts,
        adverseParties: splitList(adverseParties),
        jurisdiction,
      });
      setResult(record);
      toast.success("Case analysis generated.");
    } catch {
      toast.error("Case analysis could not be generated.");
    }
  };

  return (
    <div className="legal-intelligence-grid">
      <form className="legal-card" onSubmit={handleSubmit}>
        <div className="legal-card-header">
          <h2 className="legal-card-title">Analyse a matter</h2>
        </div>
        <div className="legal-card-body">
          <Disclaimer />
          <MatterSelect matters={matters} value={matterId} onChange={handleMatterChange} />
          {matterId && (
            <div className="legal-demo-notice">
              Indexed documents uploaded to this matter are searched automatically for relevant evidence.
            </div>
          )}
          <label className="legal-field">
            <span>Legal issue</span>
            <input value={issue} onChange={(event) => setIssue(event.target.value)} placeholder="e.g. adverse possession" required />
          </label>
          <label className="legal-field">
            <span>Facts and chronology</span>
            <textarea value={facts} onChange={(event) => setFacts(event.target.value)} rows={8} placeholder="Set out the facts in date order, including documents and witnesses." required minLength={10} />
          </label>
          <label className="legal-field">
            <span>Adverse parties, comma separated</span>
            <input value={adverseParties} onChange={(event) => setAdverseParties(event.target.value)} />
          </label>
          <label className="legal-field">
            <span>Jurisdiction</span>
            <input value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value)} />
          </label>
          <div className="legal-generate-actions">
            <button type="submit" className="legal-promo-button" disabled={mutation.isPending}>
              <Sparkles size={14} /> Generate analysis
            </button>
          </div>
        </div>
      </form>

      <div className="legal-stack">
        <section className="legal-card">
          <div className="legal-card-header">
            <h2 className="legal-card-title">Analysis</h2>
          </div>
          <div className="legal-card-body">
            {!result && <div className="legal-empty">Generate an analysis to see the issue map, evidence gaps and next steps.</div>}
            {result && (
              <>
                <div className="legal-result-summary">
                  <Scale size={16} />
                  <p>{result.summary}</p>
                </div>
                <ResultList title="Potential issues" items={result.issues} tone="blue" />
                <ResultList title="Key facts" items={result.keyFacts} tone="green" />
                <ResultList title="Evidentiary strengths" items={result.strengths} tone="green" />
                <ResultList title="Risks" items={result.risks} tone="orange" />
                <ResultList title="Missing evidence" items={result.missingEvidence} tone="purple" />
                <ResultList title="Recommended next steps" items={result.nextSteps} tone="teal" />
                <DocumentEvidenceList items={result.documentEvidence} />
              </>
            )}
          </div>
        </section>

        <section className="legal-card">
          <div className="legal-card-header">
            <h2 className="legal-card-title">Previous analyses</h2>
          </div>
          <div className="legal-card-body">
            {history.isLoading && <div className="legal-empty">Loading history…</div>}
            {history.isError && <div className="legal-demo-notice">Live history is unavailable. Confirm the API is running.</div>}
            <HistoryList records={history.data} onSelect={setResult} />
          </div>
        </section>
      </div>
    </div>
  );
};

const ArgumentBuilderPanel = () => {
  const [searchParams] = useSearchParams();
  const { data: matters = [] } = useLegalMatters({ limit: 500 });
  const history = useArgumentBuilder({ limit: 100 });
  const mutation = useArgumentBuilderMutation();
  const [matterId, setMatterId] = useState(() => searchParams.get("matterId") || "");
  const [documentType, setDocumentType] = useState("written submission");
  const [position, setPosition] = useState("");
  const [positionTouched, setPositionTouched] = useState(false);
  const [objective, setObjective] = useState("");
  const [facts, setFacts] = useState("");
  const [factsTouched, setFactsTouched] = useState(false);
  const [authorities, setAuthorities] = useState("");
  const [opposingCase, setOpposingCase] = useState("");
  const [result, setResult] = useState(null);
  const selectedMatter = matters.find((matter) => matter.id === matterId);
  const positionValue = positionTouched ? position : selectedMatter?.title || "";
  const factsValue = factsTouched
    ? facts
    : selectedMatter?.description || "";

  const handleMatterChange = (value) => {
    setMatterId(value);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const record = await mutation.mutateAsync({
        matterId,
        documentType,
        position: positionValue,
        objective,
        facts: factsValue,
        authorities: splitList(authorities),
        opposingCase,
      });
      setResult(record);
      toast.success("Argument outline generated.");
    } catch {
      toast.error("Argument outline could not be generated.");
    }
  };

  return (
    <div className="legal-intelligence-grid">
      <form className="legal-card" onSubmit={handleSubmit}>
        <div className="legal-card-header">
          <h2 className="legal-card-title">Build an argument</h2>
        </div>
        <div className="legal-card-body">
          <Disclaimer />
          <MatterSelect matters={matters} value={matterId} onChange={handleMatterChange} />
          <label className="legal-field">
            <span>Document type</span>
            <select value={documentType} onChange={(event) => setDocumentType(event.target.value)}>
              <option>written submission</option>
              <option>statement of claim</option>
              <option>motion</option>
              <option>appeal brief</option>
              <option>legal opinion</option>
              <option>client advice letter</option>
            </select>
          </label>
          <label className="legal-field">
            <span>Position to advance</span>
            <input
              value={positionValue}
              onChange={(event) => {
                setPositionTouched(true);
                setPosition(event.target.value);
              }}
              required
            />
          </label>
          <label className="legal-field">
            <span>Objective or relief sought</span>
            <input value={objective} onChange={(event) => setObjective(event.target.value)} />
          </label>
          <label className="legal-field">
            <span>Supporting facts</span>
            <textarea
              value={factsValue}
              onChange={(event) => {
                setFactsTouched(true);
                setFacts(event.target.value);
              }}
              rows={6}
            />
          </label>
          <label className="legal-field">
            <span>Authorities, one per line</span>
            <textarea value={authorities} onChange={(event) => setAuthorities(event.target.value)} rows={5} placeholder="Act 1036, 2020\nCase name and citation" />
          </label>
          <label className="legal-field">
            <span>Opposing case</span>
            <textarea value={opposingCase} onChange={(event) => setOpposingCase(event.target.value)} rows={4} />
          </label>
          <div className="legal-generate-actions">
            <button type="submit" className="legal-promo-button" disabled={mutation.isPending}>
              <BookOpen size={14} /> Generate outline
            </button>
          </div>
        </div>
      </form>

      <div className="legal-stack">
        <section className="legal-card">
          <div className="legal-card-header">
            <h2 className="legal-card-title">Argument outline</h2>
          </div>
          <div className="legal-card-body">
            {!result && <div className="legal-empty">Generate an outline to see headings, authority mapping and a filing checklist.</div>}
            {result && (
              <>
                <div className="legal-result-summary">
                  <ShieldCheck size={16} />
                  <p>{result.documentType} outline based on the position: {result.position}.</p>
                </div>
                {(result.outline || []).map((section, index) => (
                  <div className="legal-outline-section" key={`${section.heading}-${index}`}>
                    <h3>{section.heading}</h3>
                    <ul className="legal-result-list">
                      {(section.points || []).map((point, pointIndex) => (
                        <li key={`${section.heading}-${pointIndex}`}>
                          <span className="legal-highlight-dot blue" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <ResultList title="Authority matrix" items={(result.authorityMatrix || []).map((item) => `${item.authority} — ${item.use}`)} tone="green" />
                <ResultList title="Counterarguments to answer" items={result.counterarguments} tone="orange" />
                <ResultList title="Filing checklist" items={result.filingChecklist} tone="teal" />
              </>
            )}
          </div>
        </section>

        <section className="legal-card">
          <div className="legal-card-header">
            <h2 className="legal-card-title">Previous outlines</h2>
          </div>
          <div className="legal-card-body">
            {history.isLoading && <div className="legal-empty">Loading history…</div>}
            {history.isError && <div className="legal-demo-notice">Live history is unavailable. Confirm the API is running.</div>}
            <HistoryList records={history.data} onSelect={setResult} />
          </div>
        </section>
      </div>
    </div>
  );
};

const LegalIntelligencePage = ({ mode }) => (
  <div className="legal-module">
    <section className="legal-module-header">
      <div>
        <div className="legal-module-kicker">AI workflow</div>
        <h1 className="legal-module-title">
          {mode === "arguments" ? "Legal Argument Builder" : "Case Intelligence"}
        </h1>
        <p className="legal-module-description">
          {mode === "arguments"
            ? "Turn a position, facts and authorities into a structured argument outline for lawyer review."
            : "Map issues, evidence strengths, risks and next steps from the facts of a matter."}
        </p>
        <div className="legal-module-actions">
          <Link className="legal-action" to="/dashboard">
            Back to dashboard <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
    {mode === "arguments" ? <ArgumentBuilderPanel /> : <CaseIntelligencePanel />}
  </div>
);

export default LegalIntelligencePage;
