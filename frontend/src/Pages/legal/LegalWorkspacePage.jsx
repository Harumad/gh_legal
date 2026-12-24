import { useState } from "react";
import { Building2, ShieldCheck, Users } from "lucide-react";
import LegalCollectionPage from "./LegalCollectionPage";

const accessNotes = {
  Partner: "Full matter, client and billing access. Approve conflicts and filings.",
  Associate: "May edit assigned matters and drafts. Partner approval is required for filing.",
  "Legal Secretary": "Can manage calendars, filings and documents. No billing approval rights.",
  Admin: "Manages workspace records and settings. No access to privileged matter notes.",
};

const PermissionsSnapshot = () => {
  const [role, setRole] = useState("Partner");

  return (
    <section className="legal-card">
      <div className="legal-card-header">
        <h2 className="legal-card-title">Permissions snapshot</h2>
        <span className="legal-card-link">Review before rollout</span>
      </div>
      <div className="legal-card-body">
        <label className="legal-field">
          <span>Role</span>
          <select value={role} onChange={(event) => setRole(event.target.value)}>
            {Object.keys(accessNotes).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <div className="legal-template-grid">
          <div className="legal-template-card">
            <span className="legal-info-icon"><ShieldCheck size={18} /></span>
            <div>
              <h2>{role}</h2>
              <p>{accessNotes[role]}</p>
            </div>
          </div>
          <div className="legal-template-card">
            <span className="legal-info-icon"><Users size={18} /></span>
            <div>
              <h2>Access note</h2>
              <p>Link roles to authentication, approvals and the audit log before production use.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const FirmSnapshot = () => (
  <section className="legal-panel-grid">
    <div className="legal-info-panel">
      <span className="legal-info-icon"><Building2 size={18} /></span>
      <div>
        <h2>Acme Legal Chambers</h2>
        <p>Accra office · Ghana · demonstration firm workspace</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><Users size={18} /></span>
      <div>
        <h2>Team coordination</h2>
        <p>Assign lawyers and support staff by practice area and keep responsibility visible on every matter.</p>
      </div>
    </div>
    <div className="legal-info-panel">
      <span className="legal-info-icon"><ShieldCheck size={18} /></span>
      <div>
        <h2>Role-based access</h2>
        <p>Connect member roles to permissions, approvals and the audit log before production use.</p>
      </div>
    </div>
  </section>
);

const LegalWorkspacePage = () => (
  <LegalCollectionPage
    resource="workspace-members"
    kicker="Firm operations"
    title="Law Firm Workspace"
    description="Manage the people, roles and practice areas that make up the legal practice."
    icon={Building2}
    addLabel="Add member"
    searchPlaceholder="Search members, roles or practice areas…"
    notice="Member records are workspace administration data. Connect them to authentication and permissions before production use."
    fields={[
      { name: "name", label: "Name", required: true },
      {
        name: "role",
        label: "Role",
        type: "select",
        options: ["Managing Partner", "Partner", "Senior Associate", "Associate", "Legal Secretary", "Admin"],
      },
      { name: "email", label: "Email", type: "email" },
      { name: "practiceArea", label: "Practice area" },
      { name: "status", label: "Status", type: "select", options: ["active", "invited", "inactive"] },
    ]}
    columns={[
      { key: "name", label: "Member" },
      { key: "role", label: "Role" },
      { key: "email", label: "Email" },
      { key: "practiceArea", label: "Practice area" },
      { key: "status", label: "Status" },
    ]}
  >
    <PermissionsSnapshot />
    <FirmSnapshot />
  </LegalCollectionPage>
);

export default LegalWorkspacePage;
