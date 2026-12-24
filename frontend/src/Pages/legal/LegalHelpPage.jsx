import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CircleHelp, LifeBuoy, MessageSquareText } from "lucide-react";
import LegalCollectionPage from "./LegalCollectionPage";

const onboardingSteps = [
  { title: "Set the firm profile", detail: "Add the firm name, GHS currency and Africa/Accra timezone in Settings." },
  { title: "Add the team", detail: "Enter lawyers and support staff with roles in the workspace." },
  { title: "Save key authorities", detail: "Store one statute, case and practice note with citations in Research." },
  { title: "Verify AI output", detail: "Run /research in the assistant and check the citation before filing." },
];

const OnboardingChecklist = () => {
  const [completed, setCompleted] = useState([]);

  const toggle = (title) => {
    setCompleted((current) =>
      current.includes(title) ? current.filter((item) => item !== title) : [...current, title]
    );
  };

  return (
    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Onboarding checklist</h2>
        <span className="legal-card-link">{completed.length}/{onboardingSteps.length} done</span>
      </div>
      <div className="legal-card-body">
        <div className="legal-template-grid">
          {onboardingSteps.map((step, index) => {
            const done = completed.includes(step.title);
            return (
              <div className="legal-template-card" key={step.title}>
                <span className="legal-info-icon"><CircleHelp size={18} /></span>
                <div>
                  <h2>{index + 1}. {step.title}</h2>
                  <p>{step.detail}</p>
                </div>
                <button type="button" className="legal-action" onClick={() => toggle(step.title)}>
                  {done ? "Done" : "Mark done"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const SupportGuides = () => (
  <section className="legal-panel-grid">
    <div className="legal-info-panel">
      <span className="legal-info-icon"><CircleHelp size={18} /></span>
      <div>
        <h2>Getting started</h2>
        <p>Search authorities, save matters, manage clients and draft documents from one workspace.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><LifeBuoy size={18} /></span>
      <div>
        <h2>Verify AI work</h2>
        <p>Check every fact, citation and procedural step against authoritative Ghanaian sources before use.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><MessageSquareText size={18} /></span>
      <div>
        <h2>Ask for help</h2>
        <p>
          <Link className="legal-inline-link" to="/dashboard/assistant">
            Open Counsel AI
          </Link>{" "}
          or log a support ticket below. <ArrowRight size={12} />
        </p>
      </div>
    </div>
  </section>
);

const LegalHelpPage = () => (
  <LegalCollectionPage
    resource="support-tickets"
    kicker="Support"
    title="Help & Support"
    description="Find usage guidance and log support requests for the legal workspace."
    icon={CircleHelp}
    addLabel="Log support ticket"
    searchPlaceholder="Search guides or tickets..."
    notice="Support records are stored in the workspace until a help desk channel is connected."
    fields={[
      { name: "title", label: "Subject", required: true },
      {
        name: "category",
        label: "Category",
        type: "select",
        options: ["Guide", "Bug", "Question", "Billing", "Feature request"],
      },
      { name: "priority", label: "Priority", type: "select", options: ["low", "normal", "high", "urgent"] },
      { name: "status", label: "Status", type: "select", options: ["open", "pending", "resolved", "closed"] },
      { name: "description", label: "Details", type: "textarea" },
    ]}
    columns={[
      { key: "title", label: "Subject" },
      { key: "category", label: "Category" },
      { key: "priority", label: "Priority" },
      { key: "status", label: "Status" },
      { key: "description", label: "Details" },
    ]}
  >
    <OnboardingChecklist />
    <SupportGuides />
  </LegalCollectionPage>
);

export default LegalHelpPage;
