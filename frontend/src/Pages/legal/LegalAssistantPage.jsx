import { Link } from "react-router-dom";
import { BookOpen, FileText, ScanSearch, Scale, ShieldCheck, Sparkles } from "lucide-react";

const commands = [
  {
    command: "/research",
    label: "Research an issue",
    detail: "Find statutes, judgments and practice points. Verify every citation before use.",
    icon: BookOpen,
  },
  {
    command: "/draft",
    label: "Draft a document",
    detail: "Start a pleading, agreement, affidavit or client update for lawyer review.",
    icon: FileText,
  },
  {
    command: "/analyse",
    label: "Analyse material",
    detail: "Extract issues, parties, dates and risk flags from pasted or uploaded text.",
    icon: ScanSearch,
  },
  {
    command: "/summary",
    label: "Summarise a matter",
    detail: "Prepare a short chronology, issue list and next-step checklist.",
    icon: Scale,
  },
];

const LegalAssistantPage = () => (
  <div className="legal-module">
    <section className="legal-module-header">
      <div>
        <div className="legal-module-kicker">AI workflow</div>
        <h1 className="legal-module-title">Counsel AI</h1>
        <p className="legal-module-description">
          Choose a workflow below to open Counsel AI with a prepared prompt. You can also reopen the assistant anytime from the bottom-right chat button or Alt+J. Every answer is a starting point for lawyer verification.
        </p>
      </div>
      <span className="legal-module-icon"><Sparkles size={22} /></span>
    </section>

    <section className="legal-template-grid">
      {commands.map((item) => {
        const Icon = item.icon;
        return (
          <div className="legal-template-card" key={item.command}>
            <span className="legal-info-icon"><Icon size={18} /></span>
            <div>
              <h2>{item.label}</h2>
              <p>{item.detail}</p>
            </div>
            <Link className="legal-action" to={`/dashboard/assistant?command=${encodeURIComponent(item.command)}`}>
              {item.command} <ShieldCheck size={13} />
            </Link>
          </div>
        );
      })}
    </section>

    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Working standard</h2>
      </div>
      <div className="legal-card-body">
        <div className="legal-demo-notice">
          AI-generated material is not legal advice and does not create a lawyer-client relationship. Verify facts, law, procedure and citations against authoritative Ghanaian sources before reliance, filing or service.
        </div>
        <div className="legal-highlight-row">
          <span className="legal-highlight-dot green" />
          <span className="legal-row-main">
            <span className="legal-row-title">Ground your answer</span>
            <span className="legal-row-subtitle">Provide the matter type, court, facts, adverse parties and the exact question.</span>
          </span>
        </div>
        <div className="legal-highlight-row">
          <span className="legal-highlight-dot blue" />
          <span className="legal-row-main">
            <span className="legal-row-title">Review before use</span>
            <span className="legal-row-subtitle">Check authorities, dates, names and relief sought in the source documents.</span>
          </span>
        </div>
        <div className="legal-highlight-row">
          <span className="legal-highlight-dot amber" />
          <span className="legal-row-main">
            <span className="legal-row-title">Keep privileged material controlled</span>
            <span className="legal-row-subtitle">Only submit client information that your firm has authorised for AI-assisted work.</span>
          </span>
        </div>
      </div>
    </section>
  </div>
);

export default LegalAssistantPage;
