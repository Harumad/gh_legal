import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";

const Select = forwardRef(
 (
 {
 label,
 error,
 className = "",
 id,
 required,
 disabled = false,
 options = [],
 placeholder,
 ...props
 },
 ref
 ) => {
 const selectId = id || label?.toLowerCase().replace(/\s+/g, "-");

 return (
 <div className="w-full">
 {label && (
 <label
 htmlFor={selectId}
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
 <div className="relative">
 <select
 ref={ref}
 id={selectId}
 disabled={disabled}
 aria-invalid={error ? "true" : "false"}
 aria-describedby={error ? `${selectId}-error` : undefined}
 className={`
 flex h-10 w-full appearance-none rounded-lg border bg-background px-3 py-2 pr-9
 text-base text-foreground shadow-sm transition-colors
 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm
 ${error ? "border-destructive focus-visible:ring-destructive/30" : "border-input"}
 ${className}
 `}
 {...props}
 >
 {placeholder && (
 <option value="" disabled>
 {placeholder}
 </option>
 )}
 {options.map((option) => (
 <option key={option.value} value={option.value}>
 {option.label}
 </option>
 ))}
 </select>
 <ChevronDown
 aria-hidden="true"
 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
 />
 </div>
 {error && (
 <p
 id={`${selectId}-error`}
 className="mt-1.5 text-sm text-destructive"
 role="alert"
 >
 {error}
 </p>
 )}
 </div>
 );
 }
);

Select.displayName = "Select";

export { Select };
