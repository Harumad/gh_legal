import LegalDocument, { Clause } from "../../Components/legal/LegalDocument";
import { PRIVACY_VERSION, EFFECTIVE_DATE } from "../../Components/legal/legalMeta";

const SECTIONS = [
  { id: "scope", heading: "1. Who we are and what this covers" },
  { id: "roles", heading: "2. Controller and processor roles" },
  { id: "data-we-collect", heading: "3. Data we collect" },
  { id: "workspace-data", heading: "4. Workspace and matter data" },
  { id: "how-we-use", heading: "5. How we use data" },
  { id: "ai-processing", heading: "6. AI processing" },
  { id: "legal-bases", heading: "7. Legal bases" },
  { id: "sharing", heading: "8. Sharing and disclosure" },
  { id: "transfers", heading: "9. International transfers" },
  { id: "retention", heading: "10. Retention" },
  { id: "security", heading: "11. Security" },
  { id: "rights", heading: "12. Your rights" },
  { id: "cookies", heading: "13. Cookies and local storage" },
  { id: "children", heading: "14. Children" },
  { id: "changes", heading: "15. Changes to this policy" },
  { id: "contact", heading: "16. Contact and complaints" },
];

const Privacy = () => (
  <LegalDocument
    title="Privacy Policy"
    version={PRIVACY_VERSION}
    effectiveDate={EFFECTIVE_DATE}
    summary="This policy explains how Counsel AI handles personal data when you use the legal research and chambers workspace: what we collect, why, who we share it with, how long we keep it, and the rights you can exercise."
    sections={SECTIONS}
  >
    <Clause id="scope" heading="1. Who we are and what this covers">
      <p>
        <strong>Counsel AI</strong> provides the legal research and chambers workspace described in our
        Terms &amp; Conditions. This Privacy Policy covers personal data we process through the application, website
        and related support channels.
      </p>
    </Clause>

    <Clause id="roles" heading="2. Controller and processor roles">
      <p>
        For the matters, client records, documents and research notes you upload, your chambers acts as the
        controller and we act as a processor operating the software on your behalf. For account, billing and
        service-usage data about your own team, we act as the controller.
      </p>
      <p>
        If you process another person&rsquo;s personal data in the Services, you are responsible for having a lawful
        basis and for giving any required notices.
      </p>
    </Clause>

    <Clause id="data-we-collect" heading="3. Data we collect">
      <ul className="list-disc space-y-1.5 pl-5">
        <li>account details such as name, email address, chambers name and role;</li>
        <li>authentication data, including password hashes, session tokens and security logs;</li>
        <li>workspace activity such as research queries, matter updates and audit events;</li>
        <li>support communications and feedback you send to us;</li>
        <li>technical data such as IP address, browser type, device information and error logs.</li>
      </ul>
    </Clause>

    <Clause id="workspace-data" heading="4. Workspace and matter data">
      <p>
        Content you upload may contain personal data, including client names, contact details, facts and documents.
        That Content belongs to your chambers. We process it to provide the Services, including search, retrieval,
        drafting, document intelligence, audit logging and backups.
      </p>
    </Clause>

    <Clause id="how-we-use" heading="5. How we use data">
      <ul className="list-disc space-y-1.5 pl-5">
        <li>provide, secure, maintain and improve the Services;</li>
        <li>authenticate users and enforce workspace access controls;</li>
        <li>run legal research retrieval and generate AI-assisted work product;</li>
        <li>maintain audit logs, backups and service integrity;</li>
        <li>respond to support requests and meet legal or regulatory obligations.</li>
      </ul>
    </Clause>

    <Clause id="ai-processing" heading="6. AI processing">
      <p>
        When you submit a legal question or document for analysis, the Services may send the prompt, selected source
        excerpts and relevant context to a configured AI model provider to generate a response. We do not sell your
        Content or use it for third-party advertising.
      </p>
      <p>
        AI output is work product for review. You should avoid uploading material that you are not authorised to
        process and should verify every output before relying on it.
      </p>
    </Clause>

    <Clause id="legal-bases" heading="7. Legal bases">
      <p>
        We process personal data as necessary to perform our contract with you, to comply with legal obligations,
        for legitimate interests such as securing and improving the Services, and with consent where required. Where
        your chambers is the controller, your chambers is responsible for identifying its legal basis.
      </p>
    </Clause>

    <Clause id="sharing" heading="8. Sharing and disclosure">
      <p>
        We may share data with service providers that host infrastructure, deliver email, process payments or
        provide AI model inference, under appropriate confidentiality and data-protection terms. We may also
        disclose data where required by law, to protect rights and safety, or as part of a merger or sale of assets.
        We do not sell personal data.
      </p>
    </Clause>

    <Clause id="transfers" heading="9. International transfers">
      <p>
        Some service providers may process data outside Ghana. Where we transfer personal data internationally, we
        use appropriate safeguards required by applicable data-protection law.
      </p>
    </Clause>

    <Clause id="retention" heading="10. Retention">
      <p>
        We retain account and workspace data for as long as your account is active and for a reasonable period
        afterwards to meet legal, security and backup obligations. Retention periods may differ for audit logs,
        billing records and deleted workspace data.
      </p>
    </Clause>

    <Clause id="security" heading="11. Security">
      <p>
        We use administrative, technical and organisational measures intended to protect personal data, including
        access controls, encryption in transit, hashed credentials and audit logging. No system is completely
        secure, and you must protect your own credentials and devices.
      </p>
    </Clause>

    <Clause id="rights" heading="12. Your rights">
      <p>
        Subject to applicable law, you may request access to, correction of or deletion of your personal data,
        object to or restrict certain processing, or request portability. Requests about data held in a chambers
        workspace should go to that chambers first; requests about your Counsel AI account can be sent to{" "}
        <a className="font-medium text-primary hover:underline" href="mailto:privacy@ailegal.local">
          privacy@ailegal.local
        </a>
        .
      </p>
    </Clause>

    <Clause id="cookies" heading="13. Cookies and local storage">
      <p>
        We use strictly necessary cookies and browser storage to keep you signed in, remember preferences such as
        your workspace selection, and protect against forgery. We do not use third-party advertising cookies.
      </p>
    </Clause>

    <Clause id="children" heading="14. Children">
      <p>
        The Services are directed at legal professionals and their authorised staff and are not intended for
        children under 16. We do not knowingly collect personal data from children.
      </p>
    </Clause>

    <Clause id="changes" heading="15. Changes to this policy">
      <p>
        We may update this policy from time to time. The version and effective date at the top of this page change
        when we do; for material changes we will notify account owners in the app or by email.
      </p>
    </Clause>

    <Clause id="contact" heading="16. Contact and complaints">
      <p>
        Contact{" "}
        <a className="font-medium text-primary hover:underline" href="mailto:privacy@ailegal.local">
          privacy@ailegal.local
        </a>{" "}
        for data-protection questions or rights requests, and{" "}
        <a className="font-medium text-primary hover:underline" href="mailto:security@ailegal.local">
          security@ailegal.local
        </a>{" "}
        to report a vulnerability. You also have the right to complain to your local data-protection authority.
      </p>
    </Clause>
  </LegalDocument>
);

export default Privacy;
