import { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../service/api';
import { useOnlineStatus } from './useOnlineStatus';
import { accountStorageKey } from '../utils/workspace';

const CACHE_KEY = 'AILegal_products_cache';
const CACHE_TIMESTAMP_KEY = 'AILegal_products_cache_ts';
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours

function loadCachedProducts() {
  try {
    const cached = localStorage.getItem(accountStorageKey(CACHE_KEY));
    const timestamp = localStorage.getItem(accountStorageKey(CACHE_TIMESTAMP_KEY));
    if (cached && timestamp) {
      const age = Date.now() - parseInt(timestamp, 10);
      if (age < CACHE_MAX_AGE) {
        return JSON.parse(cached);
      }
    }
  } catch (e) {
    console.warn('Failed to load cached products:', e);
  }
  return null;
}

function saveProductsToCache(data) {
  try {
    localStorage.setItem(accountStorageKey(CACHE_KEY), JSON.stringify(data));
    localStorage.setItem(accountStorageKey(CACHE_TIMESTAMP_KEY), String(Date.now()));
  } catch (e) {
    console.warn('Failed to cache products:', e);
  }
}

export function useProducts() {
  const { isOnline } = useOnlineStatus();
  const cachedProducts = useMemo(() => loadCachedProducts(), []);
  const [products, setProducts] = useState(() => cachedProducts || []);
  const [loading, setLoading] = useState(() => !cachedProducts);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await api.products.list();
      saveProductsToCache(data);
      setProducts(data);
      setError(null);
    } catch (err) {
      const isNetworkError = err.message?.includes('Failed to fetch') || 
                             err.message?.includes('NetworkError') || 
                             err.message?.includes('Network request failed') ||
                             !navigator.onLine;
      if (isNetworkError && products.length > 0) {
        setError('Offline â€” showing saved data');
      } else {
        setError(err.message);
      }
      console.error('Failed to fetch products:', err);
    } finally {
      setLoading(false);
    }
  }, [products.length, isOnline]);

  useEffect(() => {
    (async () => {
      await fetchProducts();
    })();
  }, [fetchProducts]);

  const createProduct = useCallback(async (productData) => {
    try {
      const newProduct = await api.products.create(productData);
      setProducts((current) => [...current, newProduct]);
      return newProduct;
    } catch (err) {
      console.error('Failed to create product:', err);
      throw err;
    }
  }, []);

  const updateProduct = useCallback(async (productId, updateData) => {
    try {
      const updated = await api.products.update(productId, updateData);
      setProducts((current) =>
        current.map((p) => (p.id === productId ? updated : p))
      );
      return updated;
    } catch (err) {
      console.error('Failed to update product:', err);
      throw err;
    }
  }, []);

  const deleteProduct = useCallback(async (productId) => {
    try {
      await api.products.delete(productId);
      setProducts((current) =>
        current.map((p) =>
          p.id === productId
            ? { ...p, archivedAt: Date.now(), isActive: false, status: 'Archived' }
            : p
        )
      );
    } catch (err) {
      console.error('Failed to archive product:', err);
      throw err;
    }
  }, []);

  const restoreProduct = useCallback(async (productId) => {
    try {
      const restored = await api.products.restore(productId);
      setProducts((current) =>
        current.map((p) => (p.id === productId ? restored : p))
      );
      return restored;
    } catch (err) {
      console.error('Failed to restore product:', err);
      throw err;
    }
  }, []);

  return {
    products,
    loading,
    error,
    refetch: fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    restoreProduct,
    setProducts,
    isOnline,
  };
}

