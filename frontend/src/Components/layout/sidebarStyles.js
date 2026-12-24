/* Shared sidebar typography and item styles.

   The seller workspace sidebar and the platform admin sidebar must look the
   same, so both consume these tokens instead of duplicating Tailwind classes.
   Change a size here and both sidebars change together. */

export const SIDEBAR_SECTION_CLASS =
  "text-[10px] font-semibold uppercase leading-6 tracking-widest text-muted-foreground";

export const SIDEBAR_ITEM_CLASS =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150";

export const SIDEBAR_ITEM_ACTIVE_CLASS = "bg-primary/10 text-primary";

export const SIDEBAR_ITEM_IDLE_CLASS =
  "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

export const SIDEBAR_ICON_CLASS = "h-[18px] w-[18px] shrink-0 transition-colors";

export const SIDEBAR_ICON_ACTIVE_CLASS = "text-primary";

export const SIDEBAR_ICON_IDLE_CLASS = "text-sidebar-foreground/50";

export const SIDEBAR_LABEL_CLASS = "flex-1 truncate text-left";
