import { CreditCard, ReceiptText, Wallet } from "lucide-react";
import LegalCollectionPage from "./LegalCollectionPage";

const UsageSnapshot = () => (
  <section className="legal-card">
    <div className="legal-card-header">
      <h2 className="legal-card-title">Usage snapshot</h2>
      <span className="legal-card-link">Current month</span>
    </div>
    <div className="legal-card-body">
      <div className="legal-template-grid">
        <div className="legal-template-card">
          <span className="legal-info-icon"><CreditCard size={18} /></span>
          <div>
            <h2>Plan</h2>
            <p>Pro Plan - GHS 450 per month.</p>
          </div>
        </div>
        <div className="legal-template-card">
          <span className="legal-info-icon"><Wallet size={18} /></span>
          <div>
            <h2>Quota</h2>
            <p>75% of monthly research and drafting quota remains.</p>
          </div>
        </div>
        <div className="legal-template-card">
          <span className="legal-info-icon"><ReceiptText size={18} /></span>
          <div>
            <h2>Payment note</h2>
            <p>Connect mobile money, card or bank transfer before issuing client invoices.</p>
          </div>
        </div>
      </div>
      <div className="legal-demo-notice warning">
        Billing figures are workspace records only and are not tax invoices.
      </div>
    </div>
  </section>
);

const PlanSummary = () => (
  <section className="legal-plan-grid">
    <div className="legal-plan-card active">
      <span><CreditCard size={18} /></span>
      <div>
        <h2>Pro Plan</h2>
        <p>GHS 450 / month</p>
      </div>
    </div>
    <div className="legal-plan-card">
      <span><Wallet size={18} /></span>
      <div>
        <h2>Usage balance</h2>
        <p>75% of monthly quota left</p>
      </div>
    </div>
    <div className="legal-plan-card">
      <span><ReceiptText size={18} /></span>
      <div>
        <h2>Payment methods</h2>
        <p>Mobile money, card or bank transfer can be connected to the existing billing workflow.</p>
      </div>
    </div>
  </section>
);

const LegalBillingPage = () => (
  <LegalCollectionPage
    resource="billing"
    kicker="Plan and usage"
    title="Billing & Subscription"
    description="Track the legal workspace plan, usage charges and billing records in Ghana cedis."
    icon={CreditCard}
    addLabel="Add billing record"
    searchPlaceholder="Search invoices, charges or periods..."
    notice="Billing records are workspace records only until a payment provider is connected. Do not use these records as tax invoices."
    fields={[
      { name: "title", label: "Title", required: true },
      {
        name: "category",
        label: "Category",
        type: "select",
        options: ["subscription", "usage", "invoice", "credit", "refund"],
      },
      { name: "amount", label: "Amount", type: "number" },
      { name: "currency", label: "Currency", type: "select", options: ["GHS", "USD"] },
      { name: "period", label: "Period" },
      { name: "status", label: "Status", type: "select", options: ["active", "paid", "pending", "overdue", "cancelled"] },
      { name: "description", label: "Description", type: "textarea" },
    ]}
    columns={[
      { key: "title", label: "Record" },
      { key: "category", label: "Category" },
      { key: "amount", label: "Amount", render: (record) => `${record.currency || "GHS"} ${Number(record.amount || 0).toFixed(2)}` },
      { key: "period", label: "Period" },
      { key: "status", label: "Status" },
    ]}
  >
    <UsageSnapshot />
    <PlanSummary />
  </LegalCollectionPage>
);

export default LegalBillingPage;
