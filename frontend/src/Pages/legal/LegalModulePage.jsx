import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { api } from "../../service/api";
import { legalModules, searchRecords } from "./legalData";

const LegalModulePage = ({ moduleKey }) => {
  const [searchParams] = useSearchParams();
  const [connected, setConnected] = useState(null);
  const module = legalModules[moduleKey] || legalModules.help;
  const Icon = module.icon;
  const query =
    searchParams.get("q") ||
    searchParams.get("case") ||
    searchParams.get("doc") ||
    searchParams.get("client") ||
    "";

  const rows = useMemo(() => {
    if (moduleKey !== "search") return module.rows;
    if (!query) return searchRecords;
    const needle = query.toLowerCase();
    return searchRecords.filter((record) =>
      `${record.title} ${record.detail} ${record.kind}`.toLowerCase().includes(needle)
    );
  }, [module.rows, moduleKey, query]);

  useEffect(() => {
    let active = true;
    if (moduleKey !== "search" || !query) {
      Promise.resolve().then(() => {
        if (active) setConnected(null);
      });
      return () => {
        active = false;
      };
    }
    api.search
      .global(query, 8)
      .then((data) => {
        if (active) setConnected(data);
      })
      .catch(() => {
        if (active) setConnected({ error: true });
      });
    return () => {
      active = false;
    };
  }, [moduleKey, query]);

  return (
    <div className="legal-module">
      <section className="legal-module-header">
        <div>
          <div className="legal-module-kicker">{module.kicker}</div>
          <h1 className="legal-module-title">{module.title}</h1>
          <p className="legal-module-description">{module.description}</p>
          <div className="legal-module-actions">
            {module.actions.map((action) => (
              <Link className="legal-action" key={action.to} to={action.to}>
                {action.label} <ArrowRight size={13} />
              </Link>
            ))}
          </div>
        </div>
        <span className="legal-module-icon">
          <Icon size={22} />
        </span>
      </section>

      <section className="legal-card">
        <div className="legal-card-header">
          <h2 className="legal-card-title">
            {moduleKey === "search" ? (query ? `Results for “${query}”` : "All workspace records") : "Workspace overview"}
          </h2>
          {moduleKey === "search" && (
            <span className="legal-card-link">
              <Search size={12} /> Workspace records
            </span>
          )}
        </div>
        <div className="legal-card-body">
          <div className="legal-demo-notice">
            Verify statutes, judgments and citations against authoritative sources before use.
          </div>
          {moduleKey === "search" && query && (
            <div className="legal-demo-notice">
              {connected === null
                ? "Searching the connected workspace…"
                : connected?.error
                  ? "Connected workspace search is unavailable. Local workspace records are shown below."
                  : `Connected workspace search returned  result(s). Local workspace records are shown below.`}
            </div>
          )}
          {rows.length === 0 ? (
            <div className="legal-empty">
              No demonstration records matched. Try “land”, “Accra”, “contract” or “affidavit”.
            </div>
          ) : (
            rows.map((row) => (
              <div className="legal-highlight-row" key={`${row.title}-${row.detail}`}>
                <span className={`legal-highlight-dot ${row.tone || "blue"}`} />
                <span className="legal-row-main">
                  {row.to ? (
                    <Link className="legal-row-title" to={row.to}>
                      {row.title}
                    </Link>
                  ) : (
                    <span className="legal-row-title">{row.title}</span>
                  )}
                  <span className="legal-row-subtitle">{row.detail}</span>
                </span>
                {row.kind && <span className="legal-file-badge docx">{row.kind}</span>}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export default LegalModulePage;
