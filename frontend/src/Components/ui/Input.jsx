import { forwardRef } from "react";

const Input = forwardRef(
 (
  { label, error, className = "", id, required, disabled = false, ...props },
  ref
 ) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
   <div className="w-full">
    {label && (
     <label
      htmlFor={inputId}
      className="block text-sm font-medium text-foreground mb-1.5"
     >
      {label}
      {required && (
       <span className="text-destructive ml-1" aria-hidden="true">
        *
       </span>
      )}
     </label>
    )}
    <input
     ref={ref}
     id={inputId}
     disabled={disabled}
     aria-invalid={error ? "true" : "false"}
     aria-describedby={error ? `${inputId}-error` : undefined}
     className={`flex h-10 w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed ${
      error ? "border-destructive focus-visible:ring-destructive/30" : "border-input"
     } ${className}`}
     {...props}
    />
    {error && (
     <p id={`${inputId}-error`} className="mt-1.5 text-sm text-destructive" role="alert">
      {error}
     </p>
    )}
   </div>
  );
 }
);

Input.displayName = "Input";

export { Input };
