import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  History,
  LogOut,
  Menu,
  Pin,
  Scale,
  Search,
  Settings,
  Smile,
  Star,
  UserRound,
} from "lucide-react";
import useAuthStore from "../../Store/AuthStore";
import { Toaster } from "../../Components/ui";
import { demoNotifications, legalNavItems } from "./legalData";
import { AILegalAssistant } from "./LegalDashboard";
import JarvisDock from "./JarvisDock";
import "./legal.css";
import "./legal-chatgpt.css";

const initialsFor = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "AL";

const greetingForHour = (hour) => {
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const LegalFooter = () => (
  <footer className="legal-footer">
    <span>Fiat Justitia — Let justice be done</span>
    <span>© {new Date().getFullYear()} Counsel AI</span>
  </footer>
);

const LegalShell = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname === "/dashboard";
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const activeTenant = useAuthStore((state) => state.activeTenant);
  const logout = useAuthStore((state) => state.logout);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("legal.sidebar.collapsed") === "1";
    } catch {
      return false;
    }
  });
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [readIds, setReadIds] = useState(() => new Set());
  const [searchValue, setSearchValue] = useState("");

  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const displayName =
    profile?.name || user?.displayName || user?.email?.split("@")[0] || "Haruna Mohammed";
  const professionalRole =
    profile?.role && profile.role !== "Owner" ? profile.role : "Managing Partner";
  const firmName = profile?.businessName || activeTenant?.name || "Acme Legal Chambers";
  const accountEmail = profile?.email || user?.email || "";
  const greeting = useMemo(() => greetingForHour(new Date().getHours()), []);
  const unreadCount = demoNotifications.filter((item) => !readIds.has(item.id)).length;

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setMobileOpen(false);
      setNotificationsOpen(false);
      setProfileOpen(false);
    });
    return () => {
      active = false;
    };
  }, [location.pathname, location.search]);

  useEffect(() => {
    try {
      window.localStorage.setItem("legal.sidebar.collapsed", sidebarCollapsed ? "1" : "0");
    } catch {
      // Storage can be unavailable in private or restricted browser modes.
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";

      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === "Escape") {
        setMobileOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchValue.trim();
    if (!query) {
      searchRef.current?.focus();
      return;
    }
    if (query.startsWith("/")) {
      navigate(`/dashboard/assistant?command=${encodeURIComponent(query)}`);
      return;
    }
    navigate(`/dashboard/search?q=${encodeURIComponent(query)}`);
  };

  const handleNotification = (notification) => {
    setReadIds((current) => new Set(current).add(notification.id));
    navigate(notification.to);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setProfileOpen(false);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      className={`legal-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}${isDashboard ? " dashboard-shell" : ""}`}
    >
      <aside className={`legal-sidebar ${mobileOpen ? "open" : ""} ${sidebarCollapsed ? "collapsed" : ""}`} aria-label="Legal workspace navigation">
        <div className="legal-brand">
          <div className="legal-brand-mark">
            <Scale size={24} strokeWidth={1.8} />
          </div>
          <div className="legal-brand-copy">
            <div className="legal-brand-name">Counsel AI</div>
            <div className="legal-brand-country">Ghana</div>
          </div>
          <button
            type="button"
            className="legal-sidebar-toggle"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={sidebarCollapsed}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => {
              setProfileOpen(false);
              setSidebarCollapsed((value) => !value);
            }}
          >
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <div className="legal-sidebar-scroll">
          <div className="legal-nav-section-label">Workspace</div>
          <nav className="legal-nav" aria-label="Workspace">
            {legalNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `legal-nav-link ${isActive ? "active" : ""}`}
                >
                  <span className="legal-nav-icon">
                    <Icon size={17} strokeWidth={1.8} />
                  </span>
                  <span className="legal-nav-label">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="legal-profile-wrap" ref={profileRef}>
          <button
            type="button"
            className="legal-profile"
            aria-expanded={profileOpen}
            aria-label="Account menu"
            title={`${displayName}${firmName ? ` · ${firmName}` : ""}`}
            onClick={() => setProfileOpen((value) => !value)}
          >
            <span className="legal-profile-avatar">{initialsFor(displayName)}</span>
            <span className="legal-profile-copy">
              <span className="legal-profile-name">{displayName}</span>
              <span className="legal-profile-role">{professionalRole}</span>
            </span>
            <ChevronDown size={15} className="legal-profile-chevron" />
          </button>
          {profileOpen && (
            <div className="legal-dropdown" role="menu" aria-label="Account menu">
              <div className="legal-dropdown-title">
                <span className="legal-dropdown-eyebrow">Signed in as</span>
                <span className="legal-dropdown-name">{displayName}</span>
                {accountEmail && <span className="legal-dropdown-email">{accountEmail}</span>}
                {firmName && <span className="legal-dropdown-email">{firmName}</span>}
              </div>
              <button type="button" className="legal-dropdown-item" role="menuitem" onClick={() => navigate("/dashboard/profile")}>
                <UserRound size={14} /> My Profile
              </button>
              <button type="button" className="legal-dropdown-item" role="menuitem" onClick={() => navigate("/dashboard/settings")}>
                <Settings size={14} /> Account Settings
              </button>
              <button type="button" className="legal-dropdown-item" role="menuitem" onClick={() => navigate("/dashboard/billing")}>
                <Crown size={14} /> Subscription
              </button>
              <div className="legal-dropdown-separator" role="separator" />
              <button
                type="button"
                className="legal-dropdown-item danger"
                role="menuitem"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <LogOut size={14} /> {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          )}
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="legal-mobile-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="legal-main">
        <header className="legal-header">
          <button
            type="button"
            className="legal-menu-button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={18} />
          </button>

          <div className="legal-mobile-brand">
            <span className="legal-mobile-brand-mark">
              <Scale size={17} />
            </span>
            <span className="legal-mobile-brand-name">Counsel AI</span>
          </div>

          <form className="legal-search-wrap" onSubmit={handleSearch} role="search">
            <Search className="legal-search-icon" size={16} />
            <input
              ref={searchRef}
              className="legal-search-input"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search cases, clients, laws or ask a question…"
              aria-label="Search cases, clients, laws or ask a question"
            />
            <span className="legal-shortcut">
              <kbd>/</kbd> Press / to focus
            </span>
          </form>

          <div className="legal-header-actions">
            <button
              type="button"
              className="legal-header-icon optional"
              aria-label="Quick search"
              onClick={() => searchRef.current?.focus()}
            >
              <Search size={17} />
            </button>

            <div className="legal-dropdown-wrap" ref={notificationRef}>
              <button
                type="button"
                className="legal-header-icon"
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((value) => !value)}
              >
                <Bell size={17} />
                {unreadCount > 0 && <span className="legal-badge">{unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <div className="legal-dropdown">
                  <div className="legal-dropdown-title">
                    <button
                      type="button"
                      className="legal-dropdown-item"
                      onClick={() => setReadIds(new Set(demoNotifications.map((item) => item.id)))}
                    >
                      <CheckCheck size={14} /> Mark all read
                    </button>
                  </div>
                  {demoNotifications.map((notification) => (
                    <button
                      type="button"
                      className="legal-notification"
                      key={notification.id}
                      onClick={() => handleNotification(notification)}
                    >
                      {!readIds.has(notification.id) && <span className="legal-notification-dot" />}
                      <span>
                        <span className="legal-notification-title">{notification.title}</span>
                        <span className="legal-notification-body">{notification.body}</span>
                        <span className="legal-notification-time">{notification.time}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="legal-header-icon optional"
              aria-label="History and activity"
              onClick={() => navigate("/dashboard/activity")}
            >
              <History size={17} />
            </button>
            <button
              type="button"
              className="legal-header-icon optional"
              aria-label="Favourites"
              onClick={() => navigate("/dashboard/favourites")}
            >
              <Star size={17} />
            </button>
            <button
              type="button"
              className="legal-header-icon optional"
              aria-label="Pinned items"
              onClick={() => navigate("/dashboard/pinned")}
            >
              <Pin size={17} />
            </button>
            <button
              type="button"
              className="legal-header-icon optional"
              aria-label="Send feedback"
              onClick={() => navigate("/dashboard/feedback")}
            >
              <Smile size={17} />
            </button>

          </div>
        </header>

        <div className={`legal-scroll-area ${isDashboard ? "dashboard-view" : ""}`}>
          <div className={`legal-workspace ${isDashboard ? "chat-only" : "solo"}`}>
            {isDashboard ? (
              <aside
                className="legal-chat-panel"
                aria-label="Counsel AI"
              >
                <AILegalAssistant
                  userInitials={initialsFor(displayName)}
                  displayName={displayName}
                  accountEmail={accountEmail}
                  greeting={greeting}
                  onSignOut={handleSignOut}
                  signingOut={signingOut}
                />
              </aside>
            ) : (
              <main id="main" className="legal-content">
                <Outlet />
              </main>
            )}
          </div>
        </div>

        <LegalFooter />
      </div>

      {!isDashboard && <JarvisDock />}
      <Toaster />
    </div>
  );
};

export default LegalShell;

