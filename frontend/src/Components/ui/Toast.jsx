import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";
import { cn } from "../../utils/cn";
import { subscribeToast } from "./toastStore";

const ICONS = {
 success: CheckCircle2,
 error: XCircle,
 info: Info,
 warning: AlertTriangle,
};

const STYLES = {
 success: "text-emerald-500",
 error: "text-destructive",
 info: "text-primary",
 warning: "text-amber-500",
};

export function Toaster({ duration = 4000 }) {
 const [toasts, setToasts] = useState([]);

 useEffect(() => {
  const remove = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
  return subscribeToast((entry) => {
   setToasts((prev) => [...prev, entry]);
   setTimeout(() => remove(entry.id), entry.duration ?? duration);
  });
 }, [duration]);

 if (!toasts.length) return null;

 return (
  <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
   {toasts.map((item) => {
    const Icon = ICONS[item.type] ?? Info;
    return (
     <div
      key={item.id}
      role="status"
      className="animate-fadeIn pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-card p-3 text-foreground shadow-lg"
     >
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", STYLES[item.type])} />
      <div className="min-w-0 flex-1">
       {item.title && <p className="text-sm font-medium">{item.title}</p>}
       {item.description ? (
        <p className="text-sm text-muted-foreground">{item.description}</p>
       ) : (
        <p className="text-sm text-foreground">{item.message}</p>
       )}
      </div>
      <button
       type="button"
       aria-label="Dismiss"
       onClick={() => setToasts((prev) => prev.filter((t) => t.id !== item.id))}
       className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
      >
       <X className="h-3.5 w-3.5" />
      </button>
     </div>
    );
   })}
  </div>
 );
}

export default Toaster;
