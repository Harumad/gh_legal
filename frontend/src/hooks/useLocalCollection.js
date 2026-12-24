import { useCallback, useEffect, useState } from "react";
import { showcaseSeed, storageKey } from "../utils/workspace";

// localStorage-backed collection used by the showcase workspace and by the few
// remaining local-only sections. Campaigns and riders use the server for real
// tenants; their local copy keeps the demo interactive without fake API calls.
// Mirrors the shape of the API hooks (items + add/update/remove).
//
// The key is namespaced per account and the seed content is only handed to the
// showcase accounts, so a real seller always starts with an empty collection.

function read(key, seedFn) {
  try {
    const raw = window.localStorage.getItem(storageKey(key));
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn(`Failed to read collection "${key}":`, err);
  }
  const seed = showcaseSeed(seedFn);
  try {
    window.localStorage.setItem(storageKey(key), JSON.stringify(seed));
  } catch (err) {
    console.warn(`Failed to seed collection "${key}":`, err);
  }
  return seed;
}

export function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

export function useLocalCollection(key, seedFn) {
  const [items, setItems] = useState(() => read(key, seedFn));

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(key), JSON.stringify(items));
    } catch (err) {
      console.warn(`Failed to persist collection "${key}":`, err);
    }
  }, [key, items]);

  const add = useCallback((item) => {
    const record = { id: makeId(), createdAt: Date.now(), ...item };
    setItems((current) => [record, ...current]);
    return record;
  }, []);

  const update = useCallback((id, patch) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const remove = useCallback((id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const reset = useCallback(() => {
    setItems(showcaseSeed(seedFn));
  }, [seedFn]);

  return { items, add, update, remove, reset, setItems };
}

// Single persisted value (object/string), for cases that are not a list - e.g.
// the billing subscription. Same storage namespace as the collections.
export function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(key));
      if (raw != null) return JSON.parse(raw);
    } catch (err) {
      console.warn(`Failed to read state "${key}":`, err);
    }
    return typeof initial === "function" ? initial() : initial;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey(key), JSON.stringify(value));
    } catch (err) {
      console.warn(`Failed to persist state "${key}":`, err);
    }
  }, [key, value]);

  return [value, setValue];
}

export default useLocalCollection;
