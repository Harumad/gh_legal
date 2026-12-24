import { useState } from "react";
import {
  Inbox,
  ShoppingBag,
  Package,
  Users,
  Bot,
  BarChart3,
  Megaphone,
  Settings,
  Share2,
  Ticket,
  Bike,
  UserCog,
  CreditCard,
  PanelLeftClose,
  PanelLeft,
  ChevronDown,
  X,
  ArrowLeftRight,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { Badge } from "../ui";
import { Brand } from "./Logo";
import useAuthStore from "../../Store/AuthStore";
import {
  SIDEBAR_ICON_ACTIVE_CLASS,
  SIDEBAR_ICON_CLASS,
  SIDEBAR_ITEM_ACTIVE_CLASS,
  SIDEBAR_ITEM_CLASS,
  SIDEBAR_ITEM_IDLE_CLASS,
  SIDEBAR_LABEL_CLASS,
  SIDEBAR_SECTION_CLASS,
} from "./sidebarStyles.js";

const cn = (...classes) => classes.filter(Boolean).join(" ");

const SideBar = ({
  sidebarOpen,
  setSidebarOpen,
  mobileMenuOpen,
  onCloseMobile,
  inboxCount = 0,
}) => {
  // On mobile the drawer is always fully expanded; on desktop it follows sidebarOpen.
  const expanded = sidebarOpen || mobileMenuOpen;
  const [workspaceOpen, setWorkspaceOpen] = useState(true);
  const { tenants, activeTenantId, activeTenant, switchTenant } = useAuthStore();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const navItems = [
    { to: "/", label: "Inbox", icon: Inbox, badge: inboxCount, end: true },
    { to: "/orders", label: "Orders", icon: ShoppingBag },
    { to: "/products", label: "Products", icon: Package },
    { to: "/customers", label: "Customers", icon: Users },
    { to: "/ai-agent", label: "AI Agent", icon: Bot },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/campaigns", label: "Campaigns", icon: Megaphone },
    { to: "/integrations", label: "Integrations", icon: Share2 },
    { to: "/tickets", label: "Tickets", icon: Ticket },
    { to: "/riders", label: "Riders", icon: Bike },
    { to: "/team", label: "Team", icon: UserCog },
    { to: "/billing", label: "Billing", icon: CreditCard },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

 const renderItem = (item) => {
  const Icon = item.icon;
  return (
   <NavLink
    key={item.to}
    to={item.to}
    end={item.end}
    title={!expanded ? item.label : undefined}
    className={({ isActive }) =>
     cn(
      "group relative",
      SIDEBAR_ITEM_CLASS,
      !expanded && "justify-center px-0",
      isActive ? SIDEBAR_ITEM_ACTIVE_CLASS : SIDEBAR_ITEM_IDLE_CLASS
     )
    }
   >
    {({ isActive }) => (
     <>
      <span className="relative shrink-0">
       <Icon
        className={cn(
         SIDEBAR_ICON_CLASS,
         isActive
          ? SIDEBAR_ICON_ACTIVE_CLASS
          : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground"
        )}
       />
       {item.badge > 0 && !expanded && (
        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
         {item.badge > 9 ? "9+" : item.badge}
        </span>
       )}
      </span>
      {expanded && <span className={SIDEBAR_LABEL_CLASS}>{item.label}</span>}
      {expanded && item.capHint && (
       <span className="shrink-0 text-[10px] tabular-nums text-sidebar-foreground/40">
        {item.capHint}
       </span>
      )}
      {expanded && item.badge > 0 && (
       <Badge variant="default" className="ml-auto">
        {item.badge > 99 ? "99+" : item.badge}
       </Badge>
      )}
      {expanded && !item.badge && !item.capHint && isActive && (
       <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
      )}
     </>
    )}
   </NavLink>
  );
 };

 return (
  <>
   {/* Mobile backdrop */}
   {mobileMenuOpen && (
    <div
     className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity duration-300 lg:hidden"
     onClick={() => onCloseMobile?.()}
     aria-hidden="true"
    />
   )}

   <aside
    className={cn(
     "fixed inset-y-0 left-0 z-50 flex h-full w-60 max-w-[85vw] flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl transition-[width,transform] duration-300 ease-in-out",
     mobileMenuOpen ? "translate-x-0" : "-translate-x-full",
     "lg:relative lg:inset-auto lg:z-40 lg:h-full lg:translate-x-0 lg:shadow-none",
     sidebarOpen ? "lg:w-60" : "lg:w-[68px]"
    )}
    aria-label="Main navigation"
   >
    {/* Mobile-only header with brand + close */}
    <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4 lg:hidden">
     <Brand size="sm" />
     <button
      type="button"
      onClick={() => onCloseMobile?.()}
      className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      aria-label="Close sidebar"
     >
      <X size={18} />
     </button>
    </div>

    {/* Navigation */}
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-4">
     {expanded && tenants.length > 1 && (
       <div className="mb-2 relative">
        <button
         type="button"
         onClick={() => setSwitcherOpen((v) => !v)}
         className="mb-1 flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
         <ArrowLeftRight className="h-3.5 w-3.5" />
         <span className="flex-1 text-left truncate">{activeTenant?.name || ""}</span>
         <ChevronDown
          className={cn(
           "h-3.5 w-3.5 transition-transform duration-200",
           !switcherOpen && "-rotate-90"
          )}
         />
        </button>
        {switcherOpen && tenants && tenants.length > 1 && (
         <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-sidebar-border bg-sidebar-accent shadow-lg">
          {tenants.map((t) => (
           <button
            key={t.id}
            onClick={() => {
             if (t.id !== activeTenantId) {
               switchTenant(t.id);
             }
             setSwitcherOpen(false);
            }}
            className={cn(
             "w-full px-3 py-2 text-left text-sm hover:bg-sidebar-border",
             t.id === activeTenantId && "font-semibold"
            )}
           >
            {t.name}
           </button>
          ))}
         </div>
        )}
       </div>
      )}
     {expanded && (
       <button
         type="button"
         onClick={() => setWorkspaceOpen((value) => !value)}
         className={cn(
          "mb-2 flex w-full items-center gap-2.5 rounded-lg px-2",
          SIDEBAR_SECTION_CLASS,
          "transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
         )}
        >
         <span className="flex-1 text-left">Workspace</span>
         <ChevronDown
          className={cn(
           "h-3.5 w-3.5 transition-transform duration-200",
           !workspaceOpen && "-rotate-90"
          )}
         />
       </button>
      )}

      {workspaceOpen && (
       <nav aria-label="Workspace" className="space-y-0.5">
        {navItems.map(renderItem)}
       </nav>
      )}
     </div>

     {/* Collapse toggle (desktop only) */}
      <div className="shrink-0 border-t border-sidebar-border p-2">
       <button
        type="button"
        onClick={() => setSidebarOpen((current) => !current)}
        title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
        className={cn(
         "hidden w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:flex",
         !expanded && "justify-center px-0"
        )}
       >
        {sidebarOpen ? (
         <PanelLeftClose className="h-4 w-4" />
        ) : (
         <PanelLeft className="h-4 w-4" />
        )}
       </button>
      </div>
   </aside>
  </>
 );
};

export default SideBar;