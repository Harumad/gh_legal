import { cn } from "../../utils/cn";

export function Switch({ checked, onChange, onCheckedChange, className, ...rest }) {
  const toggle = onChange ?? onCheckedChange;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={rest.disabled}
      onClick={() => toggle?.(!checked)}
      {...rest}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50",
        checked ? "bg-primary" : "bg-muted",
        rest.disabled && "cursor-not-allowed",
        className
      )}
    >
      <span
        className={cn(
          "pointer-events-none block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export default Switch;
