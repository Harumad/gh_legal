import { forwardRef } from "react";
import { Loader2 } from "lucide-react";

const Button = forwardRef(
 (
  {
   children,
   variant = "primary",
   size = "md",
   disabled = false,
   loading = false,
   className = "",
   type = "button",
   onClick,
   ...props
  },
  ref
 ) => {
  const baseStyles =
   "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none";

  const variantStyles = {
   primary:
    "bg-primary text-primary-foreground hover:bg-primary/90 border border-transparent shadow-sm",
   secondary:
    "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-transparent",
   outline:
    "bg-background text-foreground hover:bg-accent hover:text-accent-foreground border border-input",
   ghost:
    "bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground border border-transparent",
   destructive:
    "bg-destructive text-destructive-foreground hover:bg-destructive/90 border border-transparent shadow-sm",
  };

  const sizeStyles = {
   sm: "h-8 px-3 text-sm gap-1.5 rounded-md",
   md: "h-10 px-4 text-sm gap-2 rounded-lg",
   lg: "h-11 px-6 text-base gap-2 rounded-lg",
   icon: "h-10 w-10 p-0 rounded-lg",
  };

  const isLoading = loading || disabled;

  return (
   <button
    ref={ref}
    type={type}
    disabled={isLoading}
    onClick={onClick}
    className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    {...props}
   >
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {!loading && children}
   </button>
  );
 }
);

Button.displayName = "Button";

export { Button };
