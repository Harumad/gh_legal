/* Who is signed in, and what they are allowed to see.
 *
 * AILegal has three kinds of account:
 *
 *   showcase - the demo and the local developer account. They carry the
 *              showcase content (sample orders, riders, campaigns) so the
 *              product can be demonstrated.
 *   seller   - a real business that registered. Their workspace starts
 *              completely empty; no sample data is ever shown to them.
 *   admin    - the platform operator.
 *
 * The account role comes from the server on sign-in and is kept on the
 * profile, so it survives a page reload.
 */

import useAuthStore from "../Store/AuthStore";
import { clearShowcaseCollections } from "./storage";

export { clearShowcaseCollections };

export const SHOWCASE_ROLES = ["demo", "local"];
export const ADMIN_ROLES = ["admin"];

export function currentAccount() {
  const state = useAuthStore.getState();
  const profile = state.profile || {};
  const user = state.user || {};
  return {
    uid: profile.uid || user.uid || "",
    role: profile.accountRole || "seller",
    name: profile.name || user.displayName || "",
    businessName: profile.businessName || "",
    email: profile.email || user.email || "",
  };
}

export function isShowcaseAccount() {
  return SHOWCASE_ROLES.includes(currentAccount().role);
}

export function isAdminAccount() {
  return ADMIN_ROLES.includes(currentAccount().role);
}

/* Seed content belongs to the showcase accounts only. Every other account
   gets an empty list, so a new seller's workspace is genuinely blank. */
export function showcaseSeed(seedFn) {
  if (!isShowcaseAccount()) return [];
  if (typeof seedFn === "function") return seedFn();
  return seedFn ?? [];
}

/* localStorage keys are namespaced per account, so one seller's local data
   can never show up in another seller's browser session. The showcase
   accounts keep their original keys so the demo data is preserved. */
export function storageKey(key) {
  const { uid, role } = currentAccount();
  if (SHOWCASE_ROLES.includes(role)) return `fashion.demo.${key}`;
  return `fashion.${uid || "account"}.${key}`;
}

/* The showcase collections are wiped when a showcase account signs out, so
   the next demo run starts from the seeded state. */

/* Offline caches are namespaced per account as well, so one seller's saved
   catalogue is never replayed into another seller's session. The showcase
   accounts keep the original key so their cached demo data survives. */
export function accountStorageKey(key) {
  const { uid, role } = currentAccount();
  if (SHOWCASE_ROLES.includes(role)) return key;
  return `${key}_${uid || "account"}`;
}

