/* Browser storage helpers.
 *
 * Kept free of any store import so the auth store can use them without a
 * circular dependency.
 */

/* The showcase sample data lives under this prefix. It is wiped when a
   showcase account signs out so the next demo run starts from the seed. */
const SHOWCASE_PREFIX = "fashion.demo.";

export function clearShowcaseCollections() {
  if (typeof window === "undefined") return;
  try {
    const keys = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (key && key.startsWith(SHOWCASE_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch (err) {
    console.warn("Failed to clear the showcase collections:", err);
  }
}

/* Remove every cached list that belongs to one account, so nothing of that
   account is left in the browser after it signs out. */
export function clearAccountCaches(uid) {
  if (typeof window === "undefined" || !uid) return;
  try {
    const suffix = `_${uid}`;
    const keys = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key) continue;
      if (key.startsWith(`fashion.${uid}.`)) keys.push(key);
      if (key.startsWith("AILegal_") && key.endsWith(suffix)) keys.push(key);
      if (key === `AILegal_profile_${uid}`) keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch (err) {
    console.warn("Failed to clear the account caches:", err);
  }
}

