import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, List, Scale, X } from "lucide-react";
import { EFFECTIVE_DATE } from "./legalMeta";

const cn = (...classes) => classes.filter(Boolean).join(" ");

function useActiveSection(ids) {
  const [activeId, setActiveId] = useState(ids[0] || "");

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!elements.length || typeof IntersectionObserver === "undefined") return undefined;

    const visible = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        });
        let best = "";
        let bestRatio = 0;
        visible.forEach((ratio, id) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = id;
          }
        });
        if (best) setActiveId(best);
      },
      { rootMargin: "-88px 0px -55% 0px", threshold: [0, 0.25, 0.5, 1] }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [ids]);

  return activeId;
}

const LegalDocument = ({ title, version, effectiveDate, summary, sections, children }) => {
  const ids = useMemo(() => sections.map((section) => section.id), [sections]);
  const activeId = useActiveSection(ids);
  const [tocOpen, setTocOpen] = useState(false);

  useEffect(() => {
    document.title = `${title} — Counsel AI`;
    return () => {
      document.title = "Counsel AI";
    };
  }, [title]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#document"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to document
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link
            to="/login"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Back to sign in"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link to="/login" className="flex shrink-0 items-center gap-2 text-foreground">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e8b943]/40 bg-[#e8b943]/10 text-[#b8861b]">
              <Scale className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-tight">Counsel AI</span>
          </Link>
          <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">{title}</span>
          <button
            type="button"
            onClick={() => setTocOpen((open) => !open)}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted lg:hidden"
            aria-expanded={tocOpen}
          >
            {tocOpen ? <X className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
            Contents
          </button>
          <Link
            to="/signup"
            className="ml-auto hidden h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:inline-flex"
          >
            Create a chambers account
          </Link>
        </div>
        {tocOpen && (
          <nav className="border-t border-border bg-card px-4 py-3 lg:hidden" aria-label="Document contents">
            <ol className="space-y-1">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    onClick={() => setTocOpen(false)}
                    className={cn(
                      "block rounded-lg px-2.5 py-1.5 text-sm transition-colors hover:bg-muted",
                      activeId === section.id ? "font-semibold text-primary" : "text-muted-foreground"
                    )}
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </header>

      <div className="mx-auto flex w-full max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto pr-2">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Contents</p>
            <ol className="space-y-0.5 border-l border-border">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className={cn(
                      "-ml-px block border-l-2 py-1.5 pl-3 text-[13px] leading-snug transition-colors",
                      activeId === section.id
                        ? "border-primary font-semibold text-primary"
                        : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                    )}
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </aside>

        <main id="document" className="min-w-0 flex-1">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Legal</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{title}</h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{summary}</p>
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
              <div className="flex gap-1.5">
                <dt>Effective:</dt>
                <dd className="font-medium text-foreground">{effectiveDate || EFFECTIVE_DATE}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt>Version:</dt>
                <dd className="font-medium text-foreground">{version}</dd>
              </div>
            </dl>
          </div>

          <article className="mt-10 max-w-2xl space-y-10">{children}</article>

          <footer className="mt-14 max-w-2xl border-t border-border pt-6 text-xs text-muted-foreground">
            <p>
              Questions about this document? Email{" "}
              <a className="font-medium text-primary hover:underline" href="mailto:legal@ailegal.local">
                legal@ailegal.local
              </a>
              .
            </p>
            <p className="mt-3">
              © {new Date().getFullYear()} Counsel AI. All rights reserved.
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
};

export function Clause({ id, heading, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-lg font-semibold tracking-tight text-foreground">{heading}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-foreground/80">{children}</div>
    </section>
  );
}

export default LegalDocument;
