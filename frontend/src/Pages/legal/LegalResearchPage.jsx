import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Search, ShieldCheck } from "lucide-react";
import LegalCollectionPage from "./LegalCollectionPage";

const citationPatterns = [
  { label: "Act", example: "Act 29/1960", pattern: /^Act\s+\d{1,4}\/\d{4}$/i },
  { label: "NRCD", example: "NRCD 242", pattern: /^NRCD\s+\d{1,4}$/i },
  { label: "Supreme Court case", example: "SC/12/2020", pattern: /^SC[\s/]\d{1,4}\/\d{4}$/i },
];

const CitationChecker = () => {
  const [citation, setCitation] = useState("");
  const [result, setResult] = useState(null);

  const checkCitation = () => {
    const value = citation.trim();
    if (!value) {
      setResult({ valid: false, message: "Enter a citation to check." });
      return;
    }
    const match = citationPatterns.find((item) => item.pattern.test(value));
    setResult(
      match
        ? { valid: true, message: `${value} matches the ${match.label} format. Verify the source before filing.` }
        : { valid: false, message: "Invalid format. Use Act 29/1960, NRCD 242 or SC/12/2020." }
    );
  };

  return (
    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Citation check</h2>
        <span className="legal-card-link">Accepted formats</span>
      </div>
      <div className="legal-card-body">
        <label className="legal-field">
          <span>Citation</span>
          <input
            value={citation}
            onChange={(event) => setCitation(event.target.value)}
            placeholder="Act 29/1960"
          />
        </label>
        <div className="legal-module-actions">
          <button type="button" className="legal-promo-button" onClick={checkCitation}>
            Check citation
          </button>
          <button
            type="button"
            className="legal-action"
            onClick={() => {
              setCitation("");
              setResult(null);
            }}
          >
            Clear
          </button>
        </div>
        {result && (
          <div className={`legal-demo-notice ${result.valid ? "clear" : "warning"}`} aria-live="polite">
            {result.message}
          </div>
        )}
        <div className="legal-template-grid">
          {citationPatterns.map((item) => (
            <div className="legal-template-card" key={item.label}>
              <span className="legal-info-icon"><ShieldCheck size={18} /></span>
              <div>
                <h2>{item.label}</h2>
                <p>{item.example}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const ResearchChecklist = () => (
  <section className="legal-panel-grid">
    <div className="legal-info-panel">
      <span className="legal-info-icon"><BookOpen size={18} /></span>
      <div>
        <h2>Verify before filing</h2>
        <p>Confirm the statute, section, judgment citation and current status against authoritative Ghanaian sources.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><Search size={18} /></span>
      <div>
        <h2>Save useful authorities</h2>
        <p>Store statutes, cases and practice notes here with citations, topics and internal notes for the matter file.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><ArrowRight size={18} /></span>
      <div>
        <h2>Need a starting point?</h2>
        <p>
          <Link className="legal-inline-link" to="/dashboard/assistant?command=%2Fresearch">
            Ask Counsel AI
          </Link>{" "}
          for research prompts, then verify every result.
        </p>
      </div>
    </div>
  </section>
);

const LegalResearchPage = () => (
  <LegalCollectionPage
    resource="research"
    kicker="Legal knowledge"
    title="Ghana Legal Research"
    description="Save statutes, judgments and practice notes with citations and research status for each matter."
    icon={BookOpen}
    addLabel="Add authority"
    searchPlaceholder="Search authorities, topics or citations…"
    notice="Saved research records are work aids only. Verify all law and citations against authoritative Ghanaian sources before relying on them."
    fields={[
      { name: "title", label: "Title", required: true },
      {
        name: "sourceType",
        label: "Source type",
        type: "select",
        options: ["Statute", "Case", "Commentary", "Practice note"],
      },
      { name: "citation", label: "Citation" },
      { name: "topic", label: "Topic" },
      { name: "court", label: "Court" },
      { name: "url", label: "Source URL" },
      { name: "status", label: "Status", type: "select", options: ["saved", "reviewing", "verified", "archived"] },
      { name: "notes", label: "Research note", type: "textarea" },
    ]}
    columns={[
      { key: "title", label: "Authority" },
      { key: "sourceType", label: "Type" },
      { key: "citation", label: "Citation" },
      { key: "topic", label: "Topic" },
      { key: "status", label: "Status" },
    ]}
  >
    <CitationChecker />
    <ResearchChecklist />
  </LegalCollectionPage>
);

export default LegalResearchPage;
