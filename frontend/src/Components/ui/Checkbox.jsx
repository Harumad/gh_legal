import { forwardRef } from "react";

const Checkbox = forwardRef(
 (
  {
   label,
   id,
   error,
   disabled = false,
   children,
   ...props
  },
  ref
 ) => {
  const checkboxId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
   <div className="w-full">
    <label
     htmlFor={checkboxId}
     className={`flex cursor-pointer items-start gap-2.5 select-none ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
     <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
      <input
       ref={ref}
       id={checkboxId}
       type="checkbox"
       disabled={disabled}
       className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-input bg-background transition-colors checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed"
       {...props}
      />
      <svg
       viewBox="0 0 16 16"
       fill="none"
       stroke="currentColor"
       strokeWidth="2.5"
       strokeLinecap="round"
       strokeLinejoin="round"
       aria-hidden="true"
       className="pointer-events-none absolute h-2.5 w-2.5 text-primary-foreground opacity-0 peer-checked:opacity-100"
      >
       <path d="M3.5 8.5l3 3 6-6.5" />
      </svg>
     </span>
     <span className="text-sm leading-5 text-foreground">{label || children}</span>
    </label>
    {error && <p className="mt-1.5 pl-[26px] text-xs text-destructive">{error}</p>}
   </div>
  );
 }
);

Checkbox.displayName = "Checkbox";

export { Checkbox };
