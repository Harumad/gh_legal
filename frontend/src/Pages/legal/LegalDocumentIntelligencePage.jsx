import { useState } from "react";
import { Link } from "react-router-dom";
import { FileSearch, ScanText, ShieldCheck } from "lucide-react";
import LegalCollectionPage from "./LegalCollectionPage";

const reviewChecks = [
  { title: "Parties and capacity", detail: "Match names, status and capacity to the client's instructions." },
  { title: "Dates and limitation", detail: "Check limitation periods, filing deadlines and the document chronology." },
  { title: "Authorities cited", detail: "Confirm each section, case number and citation against current Ghanaian law." },
  { title: "Execution and service", detail: "Verify signature, stamping and service requirements before filing." },
];

const ReviewChecklist = () => {
  const [completed, setCompleted] = useState([]);

  const toggle = (title) => {
    setCompleted((current) =>
      current.includes(title) ? current.filter((item) => item !== title) : [...current, title]
    );
  };

  return (
    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Review checklist</h2>
        <span className="legal-card-link">{completed.length}/{reviewChecks.length} done</span>
      </div>
      <div className="legal-card-body">
        <div className="legal-template-grid">
          {reviewChecks.map((check) => {
            const done = completed.includes(check.title);
            return (
              <div className="legal-template-card" key={check.title}>
                <span className="legal-info-icon"><ShieldCheck size={18} /></span>
                <div>
                  <h2>{check.title}</h2>
                  <p>{check.detail}</p>
                </div>
                <button type="button" className="legal-action" onClick={() => toggle(check.title)}>
                  {done ? "Completed" : "Mark complete"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const ReviewWorkflow = () => (
  <section className="legal-panel-grid">
    <div className="legal-info-panel">
      <span className="legal-info-icon"><ScanText size={18} /></span>
      <div>
        <h2>Extract</h2>
        <p>Capture parties, dates, clauses, relief sought and cited authorities from court or client documents.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><ShieldCheck size={18} /></span>
      <div>
        <h2>Flag risk</h2>
        <p>Record ambiguous clauses, missing execution, limitation concerns and procedural gaps for lawyer review.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><FileSearch size={18} /></span>
      <div>
        <h2>Verify result</h2>
        <p>
          Use{" "}
          <Link className="legal-inline-link" to="/dashboard/assistant?command=%2Fanalyse">
            /analyse
          </Link>{" "}
          as a starting point, then check every extracted fact against the source document.
        </p>
      </div>
    </div>
  </section>
);

const LegalDocumentIntelligencePage = () => (
  <LegalCollectionPage
    resource="document-analysis"
    kicker="Review and risk"
    title="Document Intelligence"
    description="Store document reviews with extracted issues, risk flags and practical recommendations."
    icon={FileSearch}
    addLabel="Add review"
    searchPlaceholder="Search reviews, files or issues…"
    notice="Generated review notes are a starting point. Confirm all extracted facts and citations against the actual document."
    fields={[
      { name: "title", label: "Review title", required: true },
      { name: "fileName", label: "File name" },
      {
        name: "documentType",
        label: "Document type",
        type: "select",
        options: ["Agreement", "Pleading", "Affidavit", "Correspondence", "Judgment", "Other"],
      },
      { name: "status", label: "Status", type: "select", options: ["draft", "reviewed", "flagged", "verified"] },
      { name: "summary", label: "Summary", type: "textarea" },
      { name: "issues", label: "Issues flagged", type: "textarea" },
      { name: "recommendations", label: "Recommendations", type: "textarea" },
    ]}
    columns={[
      { key: "title", label: "Review" },
      { key: "fileName", label: "File" },
      { key: "documentType", label: "Type" },
      { key: "status", label: "Status" },
      { key: "issues", label: "Issues" },
    ]}
  >
    <ReviewChecklist />
    <ReviewWorkflow />
  </LegalCollectionPage>
);

export default LegalDocumentIntelligencePage;
