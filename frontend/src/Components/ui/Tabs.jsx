import { cn } from "../../utils/cn";

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      className={cn(
        "scrollbar-thin flex items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1 sm:overflow-x-visible",
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-all",
              "sm:flex-1 sm:shrink",
              active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
