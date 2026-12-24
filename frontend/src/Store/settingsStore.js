import { create } from "zustand";
import { api } from "../service/api";
import useAuthStore from "./AuthStore";

const CACHE_KEY = 'AILegal_settings_cache';
const CACHE_TIMESTAMP_KEY = 'AILegal_settings_cache_ts';
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours

function getTenantCacheKey() {
  try {
    const auth = useAuthStore.getState();
    const tenantId = auth?.activeTenantId || auth?.profile?.activeTenantId;
    if (tenantId) {
      return `${CACHE_KEY}:${tenantId}`;
    }
  } catch {
    // ignore
  }
  return CACHE_KEY;
}

function getTenantCacheTimestampKey() {
  try {
    const auth = useAuthStore.getState();
    const tenantId = auth?.activeTenantId || auth?.profile?.activeTenantId;
    if (tenantId) {
      return `${CACHE_TIMESTAMP_KEY}:${tenantId}`;
    }
  } catch {
    // ignore
  }
  return CACHE_TIMESTAMP_KEY;
}

function loadCachedSettings() {
  try {
    const cached = localStorage.getItem(getTenantCacheKey());
    const timestamp = localStorage.getItem(getTenantCacheTimestampKey());
    if (cached && timestamp) {
      const age = Date.now() - parseInt(timestamp, 10);
      if (age < CACHE_MAX_AGE) {
        return JSON.parse(cached);
      }
    }
  } catch (e) {
    console.warn('Failed to load cached settings:', e);
  }
  return null;
}

function saveSettingsToCache(data) {
  try {
    localStorage.setItem(getTenantCacheKey(), JSON.stringify(data));
    localStorage.setItem(getTenantCacheTimestampKey(), String(Date.now()));
  } catch (e) {
    console.warn('Failed to cache settings:', e);
  }
}

const cachedSettings = loadCachedSettings();

const useSettingsStore = create((set, get) => ({
  settings: cachedSettings,
  loading: cachedSettings === null,
  error: null,
  saving: false,

  fetchSettings: async () => {
    try {
      set({ loading: true, error: null });
      const data = await api.settings.get();
      saveSettingsToCache(data);
      set({ settings: data, error: null });
    } catch (err) {
      const cached = get().settings;
      if (cached) {
        set({ error: 'Offline â€” showing saved settings', loading: false });
      } else {
        set({ error: err.message, loading: false });
      }
      console.error("Failed to fetch settings:", err);
    } finally {
      set({ loading: false });
    }
  },

  updateSettings: async (patch) => {
    try {
      set({ saving: true });
      const updated = await api.settings.update(patch);
      saveSettingsToCache(updated);
      set({ settings: updated, saving: false });
      return updated;
    } catch (err) {
      set({ saving: false });
      console.error("Failed to update settings:", err);
      throw err;
    }
  },
}));

export default useSettingsStore;

