import { create } from "zustand";
import useSettingsStore from "./settingsStore";
import { api } from "../service/api";
import { clearAccountCaches, clearShowcaseCollections } from "../utils/storage";

const LOCAL_UID = "local-dev-seller";
const DEMO_UID = "demo-user";
const ADMIN_UID = "admin-user";

/* Each account keeps its own profile under its own key, so signing in as a
   different account can never inherit the previous account's business name,
   workspace or plan. The pointer records who is currently signed in. */
const PROFILE_PREFIX = "AILegal_profile_";
const CURRENT_UID_KEY = "AILegal_current_uid";

const defaultTenant = {
  id: "workspace-local",
  name: "",
  slug: "AILegal-workspace",
  role: "Owner",
  plan: "Free",
  country: "GH",
  timezone: "Africa/Accra",
};

const demoTenant = {
  id: "workspace-demo",
  name: "Demo Workspace",
  slug: "demo-workspace",
  role: "Owner",
  plan: "Free",
  country: "GH",
  timezone: "Africa/Accra",
};

const adminTenant = {
  id: "workspace-platform",
  name: "Platform Admin",
  slug: "platform-admin",
  role: "Admin",
  plan: "Pro",
  country: "GH",
  timezone: "Africa/Accra",
};

/* A brand new account starts blank. There is no demo business name and no
   demo owner here: the seller's own name comes from the server. */
const defaultProfile = {
  uid: "",
  businessName: "",
  name: "",
  email: "",
  accountRole: "seller",
  mfaEnabled: false,
  adminMfaRequired: true,
  permissions: [],
  requiresPasswordChange: false,
  createdAt: 0,
  tenants: [],
  activeTenantId: "",
  role: "Owner",
};

const profileKey = (uid) => `${PROFILE_PREFIX}${uid || "anonymous"}`;

const readProfile = (uid) => {
  try {
    const target = uid || window.localStorage.getItem(CURRENT_UID_KEY) || "";
    if (!target) return null;
    const raw = window.localStorage.getItem(profileKey(target));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeProfile = (profile) => {
  try {
    if (!profile?.uid) return;
    window.localStorage.setItem(profileKey(profile.uid), JSON.stringify(profile));
    window.localStorage.setItem(CURRENT_UID_KEY, profile.uid);
  } catch {
    // ignore storage failures
  }
};

const clearProfile = (uid) => {
  try {
    if (uid) window.localStorage.removeItem(profileKey(uid));
    const current = window.localStorage.getItem(CURRENT_UID_KEY);
    if (!uid || current === uid) window.localStorage.removeItem(CURRENT_UID_KEY);
  } catch {
    // ignore storage failures
  }
};

const ensureTenantShape = (profile) => {
  if (!profile) return { ...defaultProfile };
  const tenants = Array.isArray(profile.tenants) && profile.tenants.length > 0 ? profile.tenants : [];
  // The placeholder labels duplicated the sidebar header, so they stay empty.
  // A real business name is always kept.
  const cleaned = tenants.map((tenant) => {
    const name = tenant.name || "";
    const isPlaceholder = name === "AILegal Workspace" || name === "Demo Workspace" || name === "Platform Admin";
    return isPlaceholder ? { ...tenant, name: "" } : tenant;
  });
  const activeTenantId = profile.activeTenantId && cleaned.some((t) => t.id === profile.activeTenantId)
    ? profile.activeTenantId
    : cleaned[0]?.id || "";
  return {
    ...defaultProfile,
    ...profile,
    tenants: cleaned,
    activeTenantId,
  };
};

const tenantForAccount = (uid, role) => {
  if (role === "admin" || uid === ADMIN_UID) return adminTenant;
  if (role === "demo" || uid === DEMO_UID) return demoTenant;
  return null;
};

/* Local Flask build: open the workspace with the same default profile the
   Legal shell already falls back to, so no repo auth backend is required. */
const localWorkspaceProfile = () => {
  const tenant = {
    ...defaultTenant,
    id: `workspace-${LOCAL_UID}`,
    name: "Acme Legal Chambers",
    plan: "Pro",
  };
  return {
    ...defaultProfile,
    uid: LOCAL_UID,
    businessName: tenant.name,
    name: "Haruna Mohammed",
    email: "",
    accountRole: "seller",
    tenants: [tenant],
    activeTenantId: tenant.id,
    role: "Managing Partner",
  };
};

const useAuthStore = create((set, get) => ({
  user: null,
  profile: null,
  loading: true,
  tenants: [],
  activeTenantId: null,
  activeTenant: null,

  register: async ({ businessName, name, email, country, timezone, password }) => {
    // Create the account on the server. It issues the access token that
    // authorises every later request.
    const result = await api.auth.register({
      email: (email || "").trim().toLowerCase(),
      password,
      name: name || "",
      business_name: businessName || "",
    });

    const authUser = result?.user || {};
    const uid = authUser.uid || "";
    const accountRole = authUser.role || "seller";
    const tenant = {
      ...defaultTenant,
      id: `workspace-${uid}`,
      name: businessName || "",
      country: country || "GH",
      timezone: timezone || "Africa/Accra",
    };

    // The profile is built from the server's answer only. Nothing is carried
    // over from a previously signed-in account.
    const profileData = {
      uid,
      businessName: authUser.business_name || businessName || "",
      name: authUser.name || name || "",
      email: authUser.email || (email || "").trim().toLowerCase(),
      accountRole,
      mfaEnabled: authUser.mfaEnabled === true,
      adminMfaRequired: authUser.adminMfaRequired !== false,
      permissions: Array.isArray(authUser.permissions) ? authUser.permissions : [],
      requiresPasswordChange: false,
      createdAt: Date.now(),
      tenants: [tenant],
      activeTenantId: tenant.id,
      role: "Owner",
    };
    writeProfile(profileData);
    const ensured = ensureTenantShape(profileData);
    set({
      user: { uid: ensured.uid, email: ensured.email, displayName: ensured.name },
      profile: ensured,
      tenants: ensured.tenants,
      activeTenantId: ensured.activeTenantId,
      activeTenant: ensured.tenants.find((t) => t.id === ensured.activeTenantId) || ensured.tenants[0],
      loading: false,
    });
    useSettingsStore.setState({ settings: null, loading: true, error: null });
    try {
      if (!result?.session_id) await api.sessions.create();
    } catch (e) {
      console.warn("Session creation failed:", e);
    }
  },

  // Login; shared login for demo, admin, and tenant users
  login: async ({ email, password, mfaToken, code }) => {
    const trimmedEmail = (email || "").trim().toLowerCase();
    const completingMfa = Boolean(mfaToken && code);
    if (!completingMfa && (!trimmedEmail || !password)) {
      throw new Error("Email and password are required");
    }

    // The server verifies the credentials and issues an access token, or an
    // MFA challenge that the login screen completes with a 6-digit code.
    const result = completingMfa
      ? await api.auth.verifyMfa(mfaToken, code)
      : await api.auth.login(trimmedEmail, password);
    if (result?.mfa_required) {
      return { mfaRequired: true, mfaToken: result.mfa_token };
    }
    const authUser = result?.user || {};
    const uid = authUser.uid || LOCAL_UID;
    const accountRole = authUser.role || "seller";

    const preset = tenantForAccount(uid, accountRole);
    const tenant = preset
      ? { ...preset, name: authUser.business_name || preset.name }
      : {
          ...defaultTenant,
          id: `workspace-${uid}`,
          name: authUser.business_name || "",
          country: "GH",
          timezone: "Africa/Accra",
        };

    // The profile is built from the server's answer only. A previous
    // account's business name, plan or workspace is never carried over.
    const profileData = {
      uid,
      businessName: authUser.business_name || "",
      name: authUser.name || "",
      email: authUser.email || trimmedEmail,
      accountRole,
      mfaEnabled: authUser.mfaEnabled === true,
      adminMfaRequired: authUser.adminMfaRequired !== false,
      permissions: Array.isArray(authUser.permissions) ? authUser.permissions : [],
      requiresPasswordChange: result?.requires_password_change === true,
      createdAt: Date.now(),
      tenants: [tenant],
      activeTenantId: tenant.id,
      role: preset?.role || "Owner",
    };
    writeProfile(profileData);
    const ensured = ensureTenantShape(profileData);
    set({
      user: { uid: ensured.uid, email: ensured.email, displayName: ensured.name },
      profile: ensured,
      tenants: ensured.tenants,
      activeTenantId: ensured.activeTenantId,
      activeTenant: ensured.tenants.find((t) => t.id === ensured.activeTenantId) || ensured.tenants[0],
      loading: false,
    });
    useSettingsStore.setState({ settings: null, loading: true, error: null });
    try {
      if (!result?.session_id) await api.sessions.create();
    } catch (e) {
      console.warn("Session creation failed:", e);
    }
    return { mfaRequired: false };
  },

  // Logout; revokes the server session and clears local state.
  logout: async () => {
    const { profile } = get();
    const role = profile?.accountRole || "";
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timeoutId;
    try {
      await Promise.race([
        api.sessions.logoutAll(controller ? { signal: controller.signal } : {}),
        new Promise((_, reject) => {
          timeoutId = setTimeout(() => {
            controller?.abort();
            reject(new Error("Session revocation timed out"));
          }, 1500);
        }),
      ]);
    } catch (e) {
      console.warn("Session revocation failed:", e);
    } finally {
      clearTimeout(timeoutId);
    }
    api.sessions.clearLocal();
    api.auth.clearLocal();
    // The showcase accounts reset their sample data so the next demo run
    // starts from the seeded state.
    if (role === "demo" || role === "local") clearShowcaseCollections();
    // Nothing of this account is left behind in the browser.
    clearAccountCaches(profile?.uid);
    clearProfile(profile?.uid);
    set({ user: null, profile: null, tenants: [], activeTenantId: null, activeTenant: null, loading: false });
    useSettingsStore.setState({ settings: null, loading: true, error: null });
  },

  listenToAuth: () => {
    let stored = readProfile();
    if (!stored) {
      stored = localWorkspaceProfile();
      writeProfile(stored);
    }
    const ensured = ensureTenantShape(stored);
    set({
      user: { uid: ensured.uid || LOCAL_UID, email: ensured.email, displayName: ensured.name },
      profile: ensured,
      tenants: ensured.tenants,
      activeTenantId: ensured.activeTenantId,
      activeTenant: ensured.tenants.find((t) => t.id === ensured.activeTenantId) || ensured.tenants[0],
      loading: false,
    });
  },

  getMe: async () => {
    try {
      const res = await api.get("/me").catch(() => null);
      if (res) {
        const base = ensureTenantShape(readProfile());
        const uid = res.uid || base.uid;
        const accountRole = res.role || base.accountRole || "seller";
        const tenant = tenantForAccount(uid, accountRole)
          ? { ...tenantForAccount(uid, accountRole), name: res.businessName || "" }
          : {
              ...(base.tenants?.[0] || defaultTenant),
              id: `workspace-${uid}`,
              name: res.businessName || "",
            };
        const profileData = {
          ...base,
          uid,
          businessName: res.businessName ?? base.businessName,
          name: res.name ?? base.name,
          email: res.email ?? base.email,
          accountRole,
          mfaEnabled: res.mfaEnabled === true,
          adminMfaRequired: res.adminMfaRequired !== undefined
            ? res.adminMfaRequired === true
            : base.adminMfaRequired !== false,
          permissions: Array.isArray(res.permissions) ? res.permissions : (base.permissions || []),
          requiresPasswordChange: res.requiresPasswordChange === true,
          createdAt: base.createdAt || Date.now(),
          tenants: [tenant],
          activeTenantId: tenant.id,
        };
        writeProfile(profileData);
        const ensured = ensureTenantShape(profileData);
        set({
          user: { uid: ensured.uid, email: ensured.email, displayName: ensured.name },
          profile: ensured,
          tenants: ensured.tenants,
          activeTenantId: ensured.activeTenantId,
          activeTenant: ensured.tenants.find((t) => t.id === ensured.activeTenantId) || ensured.tenants[0],
          loading: false,
        });
        return ensured;
      }
    } catch (e) {
      console.warn("getMe failed:", e);
    }
    return get().profile;
  },

  // Re-read the account after a change the client cannot infer, such as
  // enrolling in two-factor authentication.
  refresh: async () => get().getMe(),

  switchTenant: (tenantId) => {
    const { tenants, profile } = get();
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    const updated = ensureTenantShape({ ...profile, activeTenantId: tenant.id });
    writeProfile(updated);
    set({
      profile: updated,
      tenants: updated.tenants,
      activeTenantId: updated.activeTenantId,
      activeTenant: updated.tenants.find((t) => t.id === updated.activeTenantId) || updated.tenants[0],
    });
    useSettingsStore.setState({ settings: null, loading: true, error: null });
  },
}));

export default useAuthStore;

