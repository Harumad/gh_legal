import LegalDocument, { Clause } from "../../Components/legal/LegalDocument";
import { TERMS_VERSION, EFFECTIVE_DATE } from "../../Components/legal/legalMeta";

const SECTIONS = [
  { id: "agreement", heading: "1. Agreement to these Terms" },
  { id: "definitions", heading: "2. Definitions" },
  { id: "accounts", heading: "3. Accounts and eligibility" },
  { id: "workspaces", heading: "4. Chambers workspaces" },
  { id: "services", heading: "5. The services" },
  { id: "research", heading: "6. Legal research and source material" },
  { id: "ai", heading: "7. AI-assisted output and citations" },
  { id: "professional", heading: "8. Professional responsibility" },
  { id: "acceptable-use", heading: "9. Acceptable use" },
  { id: "content", heading: "10. Your content and intellectual property" },
  { id: "security", heading: "11. Security" },
  { id: "availability", heading: "12. Availability, support and changes" },
  { id: "fees", heading: "13. Fees and billing" },
  { id: "liability", heading: "14. Warranties and limitation of liability" },
  { id: "termination", heading: "15. Suspension and termination" },
  { id: "governing-law", heading: "16. Governing law and disputes" },
  { id: "contact", heading: "17. Contact" },
];

const Terms = () => (
  <LegalDocument
    title="Terms & Conditions"
    version={TERMS_VERSION}
    effectiveDate={EFFECTIVE_DATE}
    summary="These Terms govern your use of Counsel AI, a Ghana-focused legal research, matter management and drafting workspace for lawyers and chambers. By creating an account you accept these Terms on behalf of yourself and any chambers you represent."
    sections={SECTIONS}
  >
    <Clause id="agreement" heading="1. Agreement to these Terms">
      <p>
        These Terms & Conditions (the <strong>&ldquo;Terms&rdquo;</strong>) form a binding agreement between you,
        whether as an individual or as an authorised representative of a chambers, and{" "}
        <strong>Counsel AI</strong>.
      </p>
      <p>
        By creating an account, ticking the acceptance checkbox, or otherwise using the services, you agree to be
        bound by these Terms. If you do not agree, you must not create an account or use the services. If you accept
        on behalf of a chambers, you confirm that you have authority to bind that chambers.
      </p>
    </Clause>

    <Clause id="definitions" heading="2. Definitions">
      <p>
        <strong>&ldquo;Services&rdquo;</strong> means the Counsel AI application, including legal research,
        the law library, matter and client records, document drafting, document intelligence, argument building,
        audit logs, workspace administration and related features.
      </p>
      <p>
        <strong>&ldquo;Workspace&rdquo;</strong> means the isolated chambers environment made available to your
        account. <strong>&ldquo;Content&rdquo;</strong> means material you upload or create in the Services,
        including matter notes, client details, documents and research queries.
      </p>
    </Clause>

    <Clause id="accounts" heading="3. Accounts and eligibility">
      <p>
        You must provide accurate account information, keep your credentials secure, and promptly notify us of any
        suspected unauthorised access. You are responsible for activity carried out through your account and for
        ensuring that each user is authorised to access the workspace.
      </p>
      <p>
        The Services are intended for legal professionals and their authorised staff. You must not use the Services
        where doing so would breach applicable professional rules or law.
      </p>
    </Clause>

    <Clause id="workspaces" heading="4. Chambers workspaces">
      <p>
        Each chambers operates inside its own Workspace. Matter records, documents, research notes, audit logs and
        settings are separated by workspace. You are responsible for managing member access and for removing access
        when a person leaves your chambers.
      </p>
    </Clause>

    <Clause id="services" heading="5. The services">
      <p>
        Counsel AI provides software for legal research, knowledge management, matter administration and
        drafting. We may improve, change or withdraw features over time, provided that we do not materially reduce
        the core functionality you have paid for during a current subscription period without notice.
      </p>
    </Clause>

    <Clause id="research" heading="6. Legal research and source material">
      <p>
        The law library is built from primary and reference materials that may be incomplete, outdated or affected
        by ingestion or transcription errors. You must verify every source, provision, quotation and citation
        against an authoritative copy before relying on it or filing it.
      </p>
      <p>
        Where a source is not available in the library, the Services may say so or give clearly labelled general
        background. General background is not a substitute for verified primary law.
      </p>
    </Clause>

    <Clause id="ai" heading="7. AI-assisted output and citations">
      <p>
        AI-assisted answers, summaries, arguments and drafts are work product for review. They can be incomplete or
        wrong, and they must not be treated as legal advice. You remain responsible for checking all facts, law,
        citations and procedural steps before use, sending or filing.
      </p>
      <p>
        The Services are designed to prefer retrieved sources, but you must still confirm that every cited provision
        exists and says what the output claims it says.
      </p>
    </Clause>

    <Clause id="professional" heading="8. Professional responsibility">
      <p>
        You remain solely responsible for your professional obligations, including competence, confidentiality,
        conflicts of interest, client instructions, supervision of juniors and compliance with the rules of your
        professional body. The Services do not create a lawyer-client relationship between us and any person.
      </p>
    </Clause>

    <Clause id="acceptable-use" heading="9. Acceptable use">
      <p>You must not:</p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>use the Services to breach confidentiality, privacy, professional secrecy or applicable law;</li>
        <li>upload material you are not authorised to process or disclose;</li>
        <li>attempt to access another workspace, bypass access controls or probe the security of the Services;</li>
        <li>resell, sublicense or scrape the Services, or use them to build a competing product;</li>
        <li>use the Services to generate or rely on fabricated authorities, or to mislead a court or client.</li>
      </ul>
    </Clause>

    <Clause id="content" heading="10. Your content and intellectual property">
      <p>
        You retain ownership of the Content you upload. You grant us a limited licence to host, process, back up and
        display that Content solely to provide the Services. You are responsible for having the rights and consents
        needed to upload it.
      </p>
      <p>
        The Services, including the software, interface, wordmark and documentation, remain our property. These
        Terms do not transfer any ownership of the Services to you.
      </p>
    </Clause>

    <Clause id="security" heading="11. Security">
      <p>
        We use administrative, technical and organisational measures intended to protect the Services and your
        Content. No system is completely secure. You must use strong credentials, protect your devices and tell us
        promptly if you suspect unauthorised access.
      </p>
    </Clause>

    <Clause id="availability" heading="12. Availability, support and changes">
      <p>
        We aim to keep the Services available, but we do not guarantee uninterrupted access. Maintenance, updates,
        connectivity failures and events outside our reasonable control may affect availability. Support requests
        can be sent through the Help area of the app.
      </p>
    </Clause>

    <Clause id="fees" heading="13. Fees and billing">
      <p>
        Paid features are billed on the terms shown in the app or in your order. Unless stated otherwise, fees are
        exclusive of applicable taxes and are non-refundable except where required by law. We may change fees with
        reasonable notice before your next billing period.
      </p>
    </Clause>

    <Clause id="liability" heading="14. Warranties and limitation of liability">
      <p>
        The Services are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis to the extent
        permitted by law. We do not warrant that the Services or any research output will be complete, accurate or
        fit for a particular purpose.
      </p>
      <p>
        To the maximum extent permitted by law, we are not liable for indirect, incidental, special or consequential
        loss, or for loss of profits, goodwill, data or anticipated savings. Our total liability arising out of or
        in connection with the Services is limited to the fees you paid to us in the twelve months before the event
        giving rise to the claim.
      </p>
    </Clause>

    <Clause id="termination" heading="15. Suspension and termination">
      <p>
        You may stop using the Services at any time. We may suspend or terminate access where you breach these
        Terms, where payment remains outstanding, or where continued use creates a legal or security risk. Where
        practicable, we will give notice and an opportunity to remedy the breach.
      </p>
      <p>
        On termination you may export your Content for a limited period, after which your Workspace may be deleted
        in accordance with our retention practices. Clauses that by their nature should survive termination remain
        in force.
      </p>
    </Clause>

    <Clause id="governing-law" heading="16. Governing law and disputes">
      <p>
        These Terms are governed by the laws of the Republic of Ghana, and the courts of Ghana have exclusive
        jurisdiction over any dispute arising out of them. Before starting proceedings, the parties will first
        attempt to resolve the dispute in good faith through direct discussion.
      </p>
    </Clause>

    <Clause id="contact" heading="17. Contact">
      <p>
        Questions about these Terms can be sent to{" "}
        <a className="font-medium text-primary hover:underline" href="mailto:legal@ailegal.local">
          legal@ailegal.local
        </a>
        .
      </p>
    </Clause>
  </LegalDocument>
);

export default Terms;
