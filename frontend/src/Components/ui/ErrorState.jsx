import { AlertTriangle, RefreshCw } from "lucide-react";
import { cn } from "../../utils/cn";

export function ErrorState({ title = "Something went wrong", description, onRetry, className }) {
 return (
  <div
   className={cn(
    "flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/[0.03] p-10 text-center",
    className
   )}
  >
   <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
    <AlertTriangle className="h-6 w-6" />
   </div>
   <div>
    <h3 className="font-semibold text-foreground">{title}</h3>
    {description && (
     <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
    )}
   </div>
   {onRetry && (
    <button
     type="button"
     onClick={onRetry}
     className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
    >
     <RefreshCw className="h-4 w-4" /> Try again
    </button>
   )}
  </div>
 );
}

export default ErrorState;
