const cn = (...classes) => classes.filter(Boolean).join(" ");

export function Logo({ className, tone = "brand" }) {
  const framed = tone === "brand";
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[10px] shadow-sm",
        framed ? "bg-primary text-primary-foreground" : "text-current",
        className
      )}
    >
      <img
        src="/AILegal-logo.jpg"
        alt=""
        aria-hidden="true"
        className="h-full w-full rounded-[inherit] object-cover"
      />
    </div>
  );
}

export function Wordmark({ className }) {
  return (
    <span className={cn("inline-flex items-baseline gap-0.5 whitespace-nowrap", className)}>
      <span className="font-bold tracking-tight">AILegal</span>
      <span className="font-bold tracking-tight text-ai">AI</span>
    </span>
  );
}

export function Brand({ size = "md", showTagline = false, className }) {
  const logo = { sm: "h-7 w-7", md: "h-8 w-8", lg: "h-10 w-10" }[size];
  const word = { sm: "text-[15px]", md: "text-[17px]", lg: "text-lg" }[size];
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Logo className={logo} />
      <div className="min-w-0 leading-tight">
        <Wordmark className={word} />
        {showTagline && (
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            Turn conversations into customers.
          </p>
        )}
      </div>
    </div>
  );
}

