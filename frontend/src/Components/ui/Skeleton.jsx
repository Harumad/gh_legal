const Skeleton = ({
 className = "",
 variant = "rect",
 width,
 height,
 ...props
}) => {
 const baseStyles = `
 animate-pulse rounded bg-surface-muted
 ${className}
 `;

 if (variant === "circle") {
 const size = width || height || "1rem";
 return (
 <div
 className={`${baseStyles} rounded-full`}
 style={{ width: size, height: size }}
 {...props}
 />
 );
 }

 if (variant === "text") {
 return (
 <div
 className={`${baseStyles} h-4 rounded`}
 style={{ width: width || "100%" }}
 {...props}
 />
 );
 }

 return (
 <div
 className={`${baseStyles}`}
 style={{
 width: width || "100%",
 height: height || "1rem",
 }}
 {...props}
 />
 );
};

Skeleton.displayName = "Skeleton";

export { Skeleton };

export function TableSkeleton({ rows = 6, cols = 6 }) {
 return (
  <div className="space-y-3">
   {Array.from({ length: rows }).map((_, i) => (
    <div key={i} className="flex items-center gap-4 border-b border-border pb-3 last:border-0 last:pb-0">
     {Array.from({ length: cols }).map((_, j) => (
      <Skeleton key={j} className="h-4 flex-1" />
     ))}
    </div>
   ))}
  </div>
 );
}

export function GridSkeleton({ items = 8, className = "" }) {
 return (
  <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${className}`}>
   {Array.from({ length: items }).map((_, i) => (
    <div key={i} className="rounded-xl border border-border bg-card p-4">
     <div className="flex items-start gap-3">
      <Skeleton className="h-14 w-14 shrink-0 rounded-lg" />
      <div className="flex-1 space-y-2">
       <Skeleton className="h-4 w-3/4" />
       <Skeleton className="h-4 w-1/2" />
      </div>
     </div>
     <Skeleton className="mt-4 h-4 w-full" />
     <Skeleton className="mt-3 h-8 w-full" />
    </div>
   ))}
  </div>
 );
}

export function ListSkeleton({ rows = 6 }) {
 return (
  <div className="space-y-2">
   {Array.from({ length: rows }).map((_, i) => (
    <div key={i} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
     <Skeleton className="h-9 w-9 rounded-full" />
     <div className="flex-1 space-y-1.5">
      <Skeleton className="h-3.5 w-1/3" />
      <Skeleton className="h-3 w-2/3" />
     </div>
     <Skeleton className="h-4 w-10" />
    </div>
   ))}
  </div>
 );
}
