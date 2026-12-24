import { useState, useEffect, useMemo } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../Components/layout/Sidebar";
import TopBar from "../Components/layout/TopBar";
import { Logo } from "../Components/layout/Logo";
import { Toaster } from "../Components/ui/Toast";
import useAuthStore from "../Store/AuthStore";
import { useConversations } from "../hooks/useConversations";
import { useAnalytics } from "../hooks/useAnalytics";

const DashboardLayout = () => {
 const [sidebarOpen, setSidebarOpen] = useState(true);
 const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
 const { conversations, loading } = useConversations();
 const { data: analytics } = useAnalytics("Today");
 const location = useLocation();
 const accountRole = useAuthStore((state) => state.profile?.accountRole);
 const workspaceLabel = accountRole === "demo" ? "demo workspace" : "seller workspace";

 // The inbox is a fixed-viewport workspace that owns its own scrolling and
 // must be edge-to-edge, so the layout drops page padding for this route.
 const isInbox = location.pathname === "/" || location.pathname === "/inbox";

 // Sidebar badge shows only unread (new) conversations, not the total
 const conversationCount = loading
  ? 0
  : conversations.filter((conversation) => Number(conversation.unread || 0) > 0).length;

 // Topbar KPIs â€” mirrors the fullapp "AI Social Commerce Desk" header
 const stats = useMemo(() => {
  const newMessages = loading
   ? undefined
   : conversations.reduce((sum, c) => sum + Number(c.unread || 0), 0);
  const openChats = loading
   ? undefined
   : conversations.filter((c) => c.conversationStatus !== "resolved").length;

  let revenueToday;
  let responseRate;
  if (analytics) {
   revenueToday = analytics.revenue ?? 0;
   responseRate =
    analytics.conversations > 0
     ? Math.round((analytics.aiResolved / analytics.conversations) * 1000) / 10
     : 0;
  }

  return { newMessages, openChats, revenueToday, responseRate };
 }, [conversations, loading, analytics]);

  // Close mobile menu on route change
  useEffect(() => {
    (async () => {
      await Promise.resolve();
      setMobileMenuOpen(false);
    })();
  }, [location.pathname]);

 // Close mobile menu on Escape key
 useEffect(() => {
  const handleKeyDown = (e) => {
   if (e.key === "Escape" && mobileMenuOpen) {
    setMobileMenuOpen(false);
   }
  };
  window.addEventListener("keydown", handleKeyDown);
  return () => window.removeEventListener("keydown", handleKeyDown);
 }, [mobileMenuOpen]);

 return (
  <div className="flex h-screen w-full flex-col overflow-hidden bg-background">
   {/* Full-width top bar */}
   <TopBar
    sidebarOpen={sidebarOpen}
    setSidebarOpen={setSidebarOpen}
    onMobileMenuOpen={() => setMobileMenuOpen(true)}
    stats={stats}
   />

   {/* Sidebar + main content */}
   <div className="flex min-h-0 min-w-0 flex-1">
    <Sidebar
     sidebarOpen={sidebarOpen}
     setSidebarOpen={setSidebarOpen}
     mobileMenuOpen={mobileMenuOpen}
     setMobileMenuOpen={setMobileMenuOpen}
     onCloseMobile={() => setMobileMenuOpen(false)}
     inboxCount={conversationCount}
    />

    <main
     id="main"
     className={`min-w-0 flex-1 ${isInbox ? "overflow-hidden" : "overflow-auto"}`}
    >
     {isInbox ? (
      <Outlet />
     ) : (
      <div className="mx-auto w-full max-w-7xl p-4 lg:p-6">
       <Outlet />
      </div>
     )}
    </main>
   </div>

   <footer className="shrink-0 border-t border-border px-6 py-3 text-xs text-muted-foreground">
    <span className="flex items-center gap-1.5">
     <Logo className="h-3.5 w-3.5" /> AILegal AI â€” {workspaceLabel}. Authorized access only.
    </span>
   </footer>

   <Toaster />
  </div>
 );
};

export default DashboardLayout;

