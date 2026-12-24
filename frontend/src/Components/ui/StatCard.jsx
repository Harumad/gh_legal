import { cn } from "../../utils/cn";
import { Card } from "./Card";

export function StatCard({
 label,
 value,
 icon: Icon,
 sub,
 trend,
 positive,
 ai = false,
 delay = 0,
}) {
 return (
  <div className="animate-fade-in-up" style={{ animationDelay: `${delay * 60}ms` }}>
   <Card className="group h-full p-5">
    <div className="flex items-start justify-between gap-3">
     <div className="min-w-0 space-y-2">
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
      <div className="flex items-center gap-2 text-xs">
       {trend && (
        <span
         className={cn(
          "inline-flex items-center rounded-full px-1.5 py-0.5 font-semibold",
          ai
           ? "bg-ai-soft text-ai"
           : positive
             ? "bg-success/10 text-success"
             : "bg-destructive/10 text-destructive"
         )}
        >
         {trend}
        </span>
       )}
       {sub && <span className="truncate text-muted-foreground">{sub}</span>}
      </div>
     </div>
     {Icon && (
      <div
       className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
        ai ? "bg-ai-soft text-ai" : "bg-primary/10 text-primary"
       )}
      >
       <Icon className="h-5 w-5" />
      </div>
     )}
    </div>
   </Card>
  </div>
 );
}

export default StatCard;
