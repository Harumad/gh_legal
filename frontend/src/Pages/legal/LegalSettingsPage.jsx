import { useState } from "react";
import { Globe2, Settings, ShieldCheck } from "lucide-react";
import LegalCollectionPage from "./LegalCollectionPage";

const securityChecks = [
  "Use unique logins and remove access for former staff.",
  "Enable two-factor authentication for partner and billing accounts.",
  "Restrict client documents to matter roles and review access logs.",
  "Keep AI verification notices on work product shared with clients.",
];

const SecurityChecklist = () => {
  const [reviewed, setReviewed] = useState([]);

  const toggle = (check) => {
    setReviewed((current) =>
      current.includes(check) ? current.filter((item) => item !== check) : [...current, check]
    );
  };

  return (
    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Security checklist</h2>
        <span className="legal-card-link">{reviewed.length}/{securityChecks.length} done</span>
      </div>
      <div className="legal-card-body">
        <div className="legal-template-grid">
          {securityChecks.map((check, index) => {
            const done = reviewed.includes(check);
            return (
              <div className="legal-template-card" key={check}>
                <span className="legal-info-icon"><ShieldCheck size={18} /></span>
                <div>
                  <h2>{index + 1}. {check}</h2>
                  <p>{done ? "Marked as reviewed." : "Review before production use."}</p>
                </div>
                <button type="button" className="legal-action" onClick={() => toggle(check)}>
                  {done ? "Reviewed" : "Mark reviewed"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const PreferenceSummary = () => (
  <section className="legal-panel-grid">
    <div className="legal-info-panel">
      <span className="legal-info-icon"><Globe2 size={18} /></span>
      <div>
        <h2>Ghana workspace defaults</h2>
        <p>English - Africa/Accra - Ghana cedis (GHS)</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><ShieldCheck size={18} /></span>
      <div>
        <h2>Verification notices</h2>
        <p>Keep AI verification and data-handling notices visible in every work product.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><Settings size={18} /></span>
      <div>
        <h2>Firm profile</h2>
        <p>Set the firm name, country and local preferences used across documents and invoices.</p>
      </div>
    </div>
  </section>
);

const LegalSettingsPage = () => (
  <LegalCollectionPage
    resource="settings"
    kicker="Preferences"
    title="Settings"
    description="Manage firm profile, regional defaults and workspace safety preferences."
    icon={Settings}
    addLabel="Add settings record"
    searchPlaceholder="Search settings..."
    notice="These preferences control the workspace. Connect them to account settings before production rollout."
    fields={[
      { name: "title", label: "Title", required: true },
      { name: "firmName", label: "Firm name" },
      { name: "country", label: "Country", type: "select", options: ["Ghana", "Other"] },
      { name: "timezone", label: "Timezone", type: "select", options: ["Africa/Accra", "UTC"] },
      { name: "currency", label: "Currency", type: "select", options: ["GHS", "USD"] },
      { name: "language", label: "Language", type: "select", options: ["English", "Twi", "Ga", "Ewe"] },
      { name: "verificationNotice", label: "Show AI verification notice", type: "checkbox" },
      { name: "demoDataNotice", label: "Show data notice", type: "checkbox" },
    ]}
    columns={[
      { key: "title", label: "Record" },
      { key: "firmName", label: "Firm" },
      { key: "country", label: "Country" },
      { key: "timezone", label: "Timezone" },
      { key: "currency", label: "Currency" },
      { key: "language", label: "Language" },
    ]}
  >
    <SecurityChecklist />
    <PreferenceSummary />
  </LegalCollectionPage>
);

export default LegalSettingsPage;
