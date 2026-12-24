import lawyersChambersPhoto from "../../assets/lawyers-chambers-background.jpg";
import "./legal-auth.css";

const AuthLayout = ({ children, eyebrow, title, subtitle, footer }) => {
  const hasHeading = Boolean(title);

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#07060e] text-white">
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url(${lawyersChambersPhoto})`,
        }}
      />
      <div className="pointer-events-none fixed inset-0 bg-[#070a14]/55" />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 18% 15%, rgba(232,185,67,0.12), transparent 65%), radial-gradient(ellipse 65% 55% at 85% 90%, rgba(40,118,210,0.1), transparent 65%)",
        }}
      />
      <div className="pointer-events-none fixed inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#e8b943]/25 to-transparent" />

      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4 py-8 sm:py-10">
        <div className="w-full max-w-md shrink-0">
          {hasHeading ? (
            <div className="legal-auth-card animate-fade-in rounded-2xl border border-[#e8b943]/20 bg-[#0e1a2d]/95 p-6 shadow-2xl shadow-black/40 sm:p-7">
              <div className="mb-5">
                {eyebrow && (
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[#e8b943]">
                    {eyebrow}
                  </p>
                )}
                <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
                {subtitle && (
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{subtitle}</p>
                )}
              </div>

              {children}

              {footer}
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
