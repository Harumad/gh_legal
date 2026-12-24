import { cn } from "../../utils/cn";

export function PageHeader({ title, description, children, className }) {
 return (
  <div
   className={cn(
    "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
    className
   )}
  >
   <div>
    <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
    {description && <p className="text-sm text-muted-foreground">{description}</p>}
   </div>
   {children && <div className="flex items-center gap-2">{children}</div>}
  </div>
 );
}

export default PageHeader;
