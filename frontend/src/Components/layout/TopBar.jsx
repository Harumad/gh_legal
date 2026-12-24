import { useState, useRef, useEffect, useCallback } from "react";
import {
 Bell,
 Menu,
 Wifi,
 WifiOff,
 MessageSquare,
 MessagesSquare,
 Banknote,
 Timer,
 CheckCheck,
 ChevronDown,
 LogOut,
 Settings,
 Trash2,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Avatar, AnimatedNumber } from "../ui";
import { Logo, Wordmark } from "./Logo";
import useAuthStore from "../../Store/AuthStore";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { useNotifications } from "../../hooks/useNotifications";

const cn = (...classes) => classes.filter(Boolean).join(" ");

const formatMoney = (n) => `GHS ${Number(n ?? 0).toFixed(2)}`;
const formatPercent = (n) => `${Number(n ?? 0).toFixed(1)}%`;

const TopBar = ({ onMobileMenuOpen, stats }) => {
 const { user, logout } = useAuthStore();
 const { isOnline, showReconnected } = useOnlineStatus();
 const navigate = useNavigate();
 const {
  events: notifications,
  loading,
  unreadCount,
  markAllRead,
  clearAll,
  handleNotificationClick,
 } = useNotifications(navigate);
 const [notificationsOpen, setNotificationsOpen] = useState(false);
 const [userMenuOpen, setUserMenuOpen] = useState(false);
 const notificationsRef = useRef(null);
 const userMenuRef = useRef(null);

 const formatTime = useCallback((ts) => {
  const now = Date.now();
  const ms =
   typeof ts === "object" && ts?.toDate
    ? ts.toDate().getTime()
    : typeof ts === "object" && typeof ts.seconds === "number"
      ? ts.seconds * 1000 + Math.floor((ts.nanoseconds || 0) / 1e6)
      : typeof ts === "number"
        ? ts
        : now;
  const date = new Date(ms);
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
 }, []);

  const activeTenant = useAuthStore((state) => state.activeTenant);
  const userName = user?.displayName || user?.email?.split("@")[0] || "User";
  const workspaceName = activeTenant?.name || "";

 useEffect(() => {
  const handleClickOutside = (event) => {
   if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
    setNotificationsOpen(false);
   }
   if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
    setUserMenuOpen(false);
   }
  };
  document.addEventListener("mousedown", handleClickOutside);
  return () => document.removeEventListener("mousedown", handleClickOutside);
 }, []);

 const statItems = [
  { label: "New Messages", to: "/", icon: MessageSquare, value: stats?.newMessages },
  { label: "Open Chats", to: "/", icon: MessagesSquare, value: stats?.openChats },
  {
   label: "Revenue Today",
   to: "/analytics",
   icon: Banknote,
   value: stats?.revenueToday,
   format: typeof stats?.revenueToday === "number" ? formatMoney : undefined,
  },
  {
   label: "AI Resolution",
   to: "/analytics",
   icon: Timer,
   value: stats?.responseRate,
   format: typeof stats?.responseRate === "number" ? formatPercent : undefined,
  },
 ];

 return (
  <header className="sticky top-0 z-30 flex min-h-14 items-center gap-3 border-b border-border bg-card/85 px-4 backdrop-blur-xl lg:px-6">
   {/* Mobile menu button */}
   <button
    type="button"
    onClick={onMobileMenuOpen}
    aria-label="Open navigation"
    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted lg:hidden"
   >
    <Menu className="h-5 w-5" />
   </button>

    {/* Brand */}
    <div className="flex shrink-0 items-center gap-2 py-1.5">
     <Logo className="h-8 w-8" />
     <div className="hidden text-left leading-tight lg:block">
      <Wordmark className="text-sm" />
      <p className="text-[10px] text-muted-foreground">{workspaceName} • AI Social Commerce Desk</p>
     </div>
    </div>

   {/* KPI stats (middle) */}
   <div className="hidden min-w-0 flex-1 items-center justify-center gap-4 md:flex">
    {statItems.map(({ label, to, icon: Icon, value, format }) => (
     <Link
      key={label}
      to={to}
      className="flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-muted"
      title={label}
     >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
       <Icon className="h-4 w-4" />
      </span>
      <div className="leading-tight">
       <p className="text-sm font-semibold tabular-nums">
        <AnimatedNumber value={value} format={format} />
       </p>
       <p className="text-[10px] text-muted-foreground">{label}</p>
      </div>
     </Link>
    ))}
   </div>

   {/* Right cluster */}
   <div className="ml-auto flex shrink-0 items-center gap-1">
    {/* Connection status */}
    <div className="hidden items-center gap-1.5 lg:flex">
     {!isOnline && (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
       <WifiOff className="h-3 w-3" />
       Offline
      </span>
     )}
     {showReconnected && (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
       <Wifi className="h-3 w-3" />
       Back online
      </span>
     )}
    </div>

    {/* Notifications */}
    <div className="relative" ref={notificationsRef}>
     <button
      type="button"
      onClick={() => setNotificationsOpen((v) => !v)}
      aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
      aria-expanded={notificationsOpen}
      className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted"
     >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
       <span className="absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-white">
        {unreadCount > 99 ? "99+" : unreadCount}
       </span>
      )}
     </button>

     {notificationsOpen && (
      <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-2 shadow-popover">
       <div className="flex items-center justify-between px-2 py-1.5">
        <p className="text-xs font-semibold text-muted-foreground">Notifications</p>
        <div className="flex items-center gap-1">
         <button
          type="button"
          onClick={() => markAllRead()}
          disabled={loading}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
         >
          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
         </button>
         <button
          type="button"
          onClick={() => clearAll()}
          disabled={loading}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
         >
          <Trash2 className="h-3.5 w-3.5" /> Clear
         </button>
        </div>
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto">
        {loading ? (
         <p className="px-2 py-6 text-center text-sm text-muted-foreground">Loading...</p>
        ) : notifications.length === 0 ? (
         <p className="px-2 py-6 text-center text-sm text-muted-foreground">
          No notifications yet
         </p>
        ) : (
         notifications.map((notification) => {
          const isUnread = !notification.read;
          const title =
           typeof notification.title === "string"
            ? notification.title
            : notification.title?.toString?.() ?? "Notification";
          return (
           <button
            key={notification.id}
            type="button"
            onClick={() => {
             setNotificationsOpen(false);
             handleNotificationClick(notification);
            }}
            className={cn(
             "block w-full rounded-xl px-2 py-2 text-left transition-colors hover:bg-muted",
             isUnread && "bg-primary/5"
            )}
           >
            <p className="text-sm font-medium text-foreground">{title}</p>
            {notification.message && (
             <p className="line-clamp-2 text-xs text-muted-foreground">
              {notification.message}
             </p>
            )}
            <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
             <span>{formatTime(notification.createdAt)}</span>
             {isUnread && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
            </div>
           </button>
          );
         })
        )}
       </div>
      </div>
     )}
    </div>

    {/* User menu */}
    <div className="relative" ref={userMenuRef}>
     <button
      type="button"
      onClick={() => setUserMenuOpen((v) => !v)}
      aria-label="Account menu"
      aria-expanded={userMenuOpen}
      className="flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-muted"
     >
      <Avatar
       name={userName}
       size="sm"
       className="[&>div]:h-7! [&>div]:w-7! [&>div]:text-[10px]!"
      />
      <div className="hidden text-left leading-tight lg:block">
       <p className="text-sm font-semibold text-foreground">{userName}</p>
       <p className="flex items-center gap-1 text-[10px] text-success">
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        online
       </p>
      </div>
      <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground lg:block" />
     </button>

     {userMenuOpen && (
      <div className="absolute right-0 top-12 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-1.5 shadow-lg">
       <div className="border-b border-border px-3 py-2">
        <p className="text-sm font-semibold text-foreground">{userName}</p>
        <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
       </div>
       <div className="p-1.5">
        <NavLink
         to="/settings"
         onClick={() => setUserMenuOpen(false)}
         className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-muted"
        >
         <Settings className="h-4 w-4" /> Settings
        </NavLink>
        <button
         type="button"
         onClick={async () => {
          setUserMenuOpen(false);
          await logout();
         }}
         className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-destructive transition-colors hover:bg-destructive/10"
        >
         <LogOut className="h-4 w-4" /> Sign out
        </button>
       </div>
      </div>
     )}
    </div>
   </div>
  </header>
 );
};

export default TopBar;
