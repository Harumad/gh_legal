import {
  LayoutDashboard,
  Bot,
  Search,
  FileText,
  FolderOpen,
  Users,
  ShieldCheck,
  Building2,
  CreditCard,
  Settings,
  CircleHelp,
  Scale,
  Gavel,
  Landmark,
  BookOpen,
  History,
  Star,
  Pin,
  MessageCircle,
  UserRound,
} from "lucide-react";

export const legalNavItems = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, end: true },
  { label: "Counsel AI", to: "/dashboard/assistant", icon: Bot },
  { label: "Legal Research", to: "/dashboard/research", icon: Search },
  { label: "Ghana Law Library", to: "/dashboard/library", icon: BookOpen },
  { label: "Document Studio", to: "/dashboard/documents", icon: FileText },
  { label: "Case Management", to: "/dashboard/cases", icon: FolderOpen },
  { label: "Client Management", to: "/dashboard/clients", icon: Users },
  { label: "Court Calendar", to: "/dashboard/calendar", icon: Gavel },
  { label: "Document Intelligence", to: "/dashboard/document-intelligence", icon: ShieldCheck },
  { label: "Case Intelligence", to: "/dashboard/case-intelligence", icon: Scale },
  { label: "Legal Argument Builder", to: "/dashboard/argument-builder", icon: BookOpen },
  { label: "Conflict Checks", to: "/dashboard/conflict-checks", icon: ShieldCheck },
  { label: "Audit Log", to: "/dashboard/audit-log", icon: History },
  { label: "Law Firm Workspace", to: "/dashboard/workspace", icon: Building2 },
  { label: "Billing & Subscription", to: "/dashboard/billing", icon: CreditCard },
  { label: "Settings", to: "/dashboard/settings", icon: Settings },
  { label: "Help & Support", to: "/dashboard/help", icon: CircleHelp },
];

export const featureCards = [
  {
    title: "Counsel\nAI",
    description: "Chat & Get Help",
    to: "/dashboard/assistant",
    icon: Bot,
    className: "legal-feature-ai",
  },
  {
    title: "Ghana Legal\nResearch",
    description: "Search Laws",
    to: "/dashboard/research",
    icon: Search,
    className: "legal-feature-research",
  },
  {
    title: "Document\nStudio",
    description: "Draft Documents",
    to: "/dashboard/documents",
    icon: FileText,
    className: "legal-feature-documents",
  },
  {
    title: "Case\nManagement",
    description: "Manage Cases",
    to: "/dashboard/cases",
    icon: FolderOpen,
    className: "legal-feature-cases",
  },
  {
    title: "Client\nManagement",
    description: "View Clients",
    to: "/dashboard/clients",
    icon: Users,
    className: "legal-feature-clients",
  },
  {
    title: "Document\nIntelligence",
    description: "Analyse Docs",
    to: "/dashboard/document-intelligence",
    icon: ShieldCheck,
    className: "legal-feature-intelligence",
  },
  {
    title: "Case\nIntelligence",
    description: "Map the issues",
    to: "/dashboard/case-intelligence",
    icon: Scale,
    className: "legal-feature-cases",
  },
  {
    title: "Argument\nBuilder",
    description: "Structure filings",
    to: "/dashboard/argument-builder",
    icon: BookOpen,
    className: "legal-feature-research",
  },
];

export const demoCases = [
  {
    id: "cs-0456-25",
    title: "Land Dispute - Accra",
    number: "CS/0456/25",
    status: "Active",
    date: "Nov 20, 2025",
    icon: Gavel,
    tone: "blue",
  },
  {
    id: "cc-0789-25",
    title: "Contract Breach - Tema",
    number: "CC/0789/25",
    status: "Hearing",
    date: "Nov 18, 2025",
    icon: FileText,
    tone: "green",
  },
  {
    id: "fl-0123-25",
    title: "Family Law - Accra",
    number: "FL/0123/25",
    status: "Pending",
    date: "Nov 25, 2025",
    icon: Users,
    tone: "orange",
  },
];

export const courtEvents = [
  {
    id: "court-1",
    time: "9:00 AM",
    court: "High Court, Accra",
    reference: "CS/0456/25 - Land Dispute",
    tone: "blue",
  },
  {
    id: "court-2",
    time: "2:00 PM",
    court: "Circuit Court, Tema",
    reference: "CC/0789/25 - Contract Breach",
    tone: "gold",
  },
];

export const demoClients = [
  { id: "daniel-asare", name: "Daniel Asare", phone: "+233 24 123 4567", initials: "DA" },
  { id: "ama-darko", name: "Mrs. Ama Darko", phone: "+233 54 987 6543", initials: "AD" },
  { id: "kwame-bediako", name: "Kwame Bediako", phone: "+233 26 211 2222", initials: "KB" },
];

export const demoDocuments = [
  { id: "statement-of-claim", name: "Statement of Claim.pdf", date: "Today, 09:12 AM", type: "PDF" },
  { id: "tenancy-agreement", name: "Tenancy Agreement.docx", date: "Today, 08:47 AM", type: "DOCX" },
  { id: "affidavit", name: "Affidavit.docx", date: "Yesterday, 05:30 PM", type: "DOCX" },
];

export const demoMessages = [
  {
    id: "demo-user-1",
    role: "user",
    text: "Find the latest Supreme Court decision on land dispute in Ghana.",
    time: "09:24 AM",
    demo: true,
  },
  {
    id: "demo-assistant-1",
    role: "assistant",
    time: "09:25 AM",
    demo: true,
    findings: [
      "Case: Republic v. Yamoah (SC/123/2024)",
      "Key issue: Adverse possession of land",
      "Ruling: 12 March 2024",
      "Summary: The Court reaffirmed the principles of good faith and continuous possession…",
    ],
  },
];

export const demoNotifications = [
  {
    id: "notice-1",
    title: "Hearing reminder",
    body: "CS/0456/25 - High Court, Accra at 9:00 AM.",
    time: "12m ago",
    to: "/dashboard/calendar",
  },
  {
    id: "notice-2",
    title: "Document ready",
    body: "Statement of Claim.pdf finished processing.",
    time: "48m ago",
    to: "/dashboard/documents?doc=statement-of-claim",
  },
  {
    id: "notice-3",
    title: "New client note",
    body: "Mrs. Ama Darko added a tenancy matter note.",
    time: "2h ago",
    to: "/dashboard/clients?client=ama-darko",
  },
];

export const legalModules = {
  assistant: {
    kicker: "AI workflow",
    title: "Counsel AI",
    description: "Ask legal questions, draft documents and analyse case materials in one secure workspace.",
    icon: Bot,
    actions: [
      { label: "Start a research prompt", to: "/dashboard/assistant?command=%2Fresearch" },
      { label: "Draft a document", to: "/dashboard/documents" },
    ],
    rows: [
      { title: "/research", detail: "Find statutes, cases and authoritative commentary.", tone: "blue" },
      { title: "/draft", detail: "Prepare pleadings, agreements and correspondence.", tone: "purple" },
      { title: "/analyse", detail: "Extract issues from uploaded or pasted material.", tone: "green" },
    ],
  },
  research: {
    kicker: "Legal knowledge",
    title: "Ghana Legal Research",
    description: "Search statutes, reported judgments and legal commentary. Always verify final citations before filing.",
    icon: Search,
    actions: [{ label: "Ask the assistant", to: "/dashboard/assistant?command=%2Fresearch" }],
    rows: [
      { title: " Lands Act, 2020 (Act 1036)", detail: "Statute - land tenure and interests.", tone: "green" },
      { title: "Evidence Act, 1975 (NRCD 323)", detail: "Statute - burden and standard of proof.", tone: "green" },
      { title: "Supreme Court review queue", detail: "Verify against authoritative sources before use.", tone: "amber" },
    ],
  },
  documents: {
    kicker: "Drafting workspace",
    title: "Document Studio",
    description: "Create, revise and organise legal documents with version-aware drafting support.",
    icon: FileText,
    actions: [{ label: "Open recent documents", to: "/dashboard?focus=documents" }],
    rows: demoDocuments.map((doc) => ({
      title: doc.name,
      detail: `${doc.date} - ${doc.type} - document record`,
      tone: "blue",
    })),
  },
  cases: {
    kicker: "Practice management",
    title: "Case Management",
    description: "Track active files, hearing dates, deadlines and responsible lawyers across the firm.",
    icon: FolderOpen,
    actions: [{ label: "View court calendar", to: "/dashboard/calendar" }],
    rows: demoCases.map((item) => ({
      title: `${item.title} - ${item.number}`,
      detail: `${item.status} - ${item.date} - case record`,
      tone: item.tone,
    })),
  },
  clients: {
    kicker: "Client relations",
    title: "Client Management",
    description: "Keep client contact details, matters and communication history in one place.",
    icon: Users,
    actions: [{ label: "Ask the assistant to draft a client update", to: "/dashboard/assistant?command=%2Fdraft" }],
    rows: demoClients.map((client) => ({
      title: client.name,
      detail: `${client.phone} - client record`,
      tone: "teal",
    })),
  },
  "document-intelligence": {
    kicker: "Review and risk",
    title: "Document Intelligence",
    description: "Review contracts and court documents for clauses, dates, parties and potential risks.",
    icon: ShieldCheck,
    actions: [{ label: "Analyse with assistant", to: "/dashboard/assistant?command=%2Fanalyse" }],
    rows: [
      { title: "Tenancy Agreement.docx", detail: "Sample review - 3 clauses flagged.", tone: "green" },
      { title: "Statement of Claim.pdf", detail: "Sample review - parties extracted.", tone: "green" },
      { title: "Affidavit.docx", detail: "Sample review - date check complete.", tone: "green" },
    ],
  },
  workspace: {
    kicker: "Firm operations",
    title: "Law Firm Workspace",
    description: "Coordinate lawyers, secretaries and support staff across matters and offices.",
    icon: Building2,
    actions: [{ label: "Open Settings", to: "/dashboard/settings" }],
    rows: [
      { title: "Acme Legal Chambers", detail: "Accra office - firm", tone: "blue" },
      { title: "Litigation team", detail: "4 lawyers - roster", tone: "teal" },
      { title: "Shared matter templates", detail: "12 templates - library", tone: "purple" },
    ],
  },
  billing: {
    kicker: "Plan and usage",
    title: "Billing & Subscription",
    description: "Review your plan, monthly quota and billing details for the legal practice workspace.",
    icon: CreditCard,
    actions: [{ label: "Return to dashboard", to: "/dashboard" }],
    rows: [
      { title: "Pro Plan", detail: "75% of monthly quota left - billing view", tone: "gold" },
      { title: "Upgrade Plan", detail: "Connect to the existing billing workflow before purchase", tone: "blue" },
    ],
  },
  settings: {
    kicker: "Preferences",
    title: "Settings",
    description: "Manage profile, workspace and regional preferences for Counsel AI.",
    icon: Settings,
    actions: [{ label: "Open account settings", to: "/dashboard/profile" }],
    rows: [
      { title: "Language", detail: "English - Ghana", tone: "blue" },
      { title: "Timezone", detail: "Africa/Accra", tone: "teal" },
      { title: "Legal disclaimers", detail: "Show verification notice on AI research answers", tone: "green" },
    ],
  },
  help: {
    kicker: "Support",
    title: "Help & Support",
    description: "Guidance for using the legal workspace and understanding versus verified data.",
    icon: CircleHelp,
    actions: [{ label: "Send feedback", to: "/dashboard/feedback" }],
    rows: [
      { title: "Getting started", detail: "Search, draft and manage matters from one dashboard.", tone: "blue" },
      { title: "Data accuracy", detail: "Demo records are labelled and are not verified legal sources.", tone: "amber" },
      { title: "Contact support", detail: "Support workflow can be connected to your existing channel.", tone: "teal" },
    ],
  },
  calendar: {
    kicker: "Court diary",
    title: "Court Calendar",
    description: "Upcoming court events for the practice. Connect a calendar backend to replace entries.",
    icon: Landmark,
    actions: [{ label: "View cases", to: "/dashboard/cases" }],
    rows: courtEvents.map((event) => ({
      title: `${event.time} - ${event.court}`,
      detail: `${event.reference} - event`,
      tone: event.tone,
    })),
  },
  activity: {
    kicker: "Recent activity",
    title: "History & Activity",
    description: "Review recent workspace activity and assistant interactions.",
    icon: History,
    actions: [{ label: "Open dashboard", to: "/dashboard" }],
    rows: [
      { title: "AI Assistant", detail: "Research conversation viewed.", tone: "blue" },
      { title: "Document Studio", detail: "Statement of Claim.pdf opened today.", tone: "purple" },
      { title: "Case Management", detail: "CS/0456/25 updated yesterday.", tone: "green" },
    ],
  },
  favourites: {
    kicker: "Saved items",
    title: "Favourites",
    description: "Quick access to matters, clients and documents your team uses often.",
    icon: Star,
    actions: [{ label: "Browse cases", to: "/dashboard/cases" }],
    rows: [
      { title: "CS/0456/25 - Land Dispute", detail: "Pinned case", tone: "blue" },
      { title: "Daniel Asare", detail: "Frequently contacted client", tone: "teal" },
      { title: "Statement of Claim.pdf", detail: "Recently viewed document", tone: "purple" },
    ],
  },
  pinned: {
    kicker: "Pinned",
    title: "Pinned Items",
    description: "Items pinned to the top of your legal workspace.",
    icon: Pin,
    actions: [{ label: "Open court calendar", to: "/dashboard/calendar" }],
    rows: [
      { title: "High Court, Accra - 9:00 AM", detail: "CS/0456/25 - hearing", tone: "blue" },
      { title: "Circuit Court, Tema - 2:00 PM", detail: "CC/0789/25 - hearing", tone: "gold" },
    ],
  },
  feedback: {
    kicker: "Your input",
    title: "Feedback",
    description: "Tell us what you need from your AI legal practice workspace.",
    icon: MessageCircle,
    actions: [{ label: "Open Help & Support", to: "/dashboard/help" }],
    rows: [
      { title: "Research accuracy", detail: "Suggestions about citations and source quality.", tone: "green" },
      { title: "Drafting workflow", detail: "Templates and document types used in Ghanaian practice.", tone: "purple" },
      { title: "Practice management", detail: "Matter, client and court diary improvements.", tone: "blue" },
    ],
  },
  profile: {
    kicker: "Account",
    title: "My Profile",
    description: "Professional details used across the legal workspace.",
    icon: UserRound,
    actions: [{ label: "Open Settings", to: "/dashboard/settings" }],
    rows: [
      { title: "Haruna Mohammed", detail: "Managing Partner - profile", tone: "blue" },
      { title: "Acme Legal Chambers", detail: "Ghanaian law firm - profile", tone: "gold" },
    ],
  },
  search: {
    kicker: "Workspace search",
    title: "Search Results",
    description: "Search cases, clients, documents and legal research from one place.",
    icon: Search,
    actions: [{ label: "Ask the assistant", to: "/dashboard/assistant" }],
    rows: [],
  },
};

export const searchRecords = [
  { title: "Land Dispute - Accra", detail: "Case - CS/0456/25 - demonstration", kind: "Cases", to: "/dashboard/cases?case=cs-0456-25" },
  { title: "Contract Breach - Tema", detail: "Case - CC/0789/25 - demonstration", kind: "Cases", to: "/dashboard/cases?case=cc-0789-25" },
  { title: "Daniel Asare", detail: "+233 24 123 4567 - client record", kind: "Clients", to: "/dashboard/clients?client=daniel-asare" },
  { title: "Mrs. Ama Darko", detail: "+233 54 987 6543 - client record", kind: "Clients", to: "/dashboard/clients?client=ama-darko" },
  { title: "Statement of Claim.pdf", detail: "Today, 09:12 AM - document record", kind: "Documents", to: "/dashboard/documents?doc=statement-of-claim" },
  { title: "Lands Act, 2020 (Act 1036)", detail: "Ghanaian statute - verify before relying on it", kind: "Research", to: "/dashboard/research" },
  { title: "Evidence Act, 1975 (NRCD 323)", detail: "Ghanaian statute - verify before relying on it", kind: "Research", to: "/dashboard/research" },
  { title: "Adverse possession in Ghana", detail: "Research topic - only", kind: "Research", to: "/dashboard/research" },
];

export const scalesIcon = Scale;
export const bookIcon = BookOpen;
