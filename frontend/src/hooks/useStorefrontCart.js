import { useCallback, useEffect, useMemo, useState } from "react";

const lineKey = (item) =>
  `${item.productId}::${item.size || ""}::${item.color || ""}`;

const storageKey = (sellerId) => `storefront_cart:${sellerId}`;

const readCart = (sellerId) => {
  try {
    const raw = localStorage.getItem(storageKey(sellerId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export function useStorefrontCart(sellerId) {
  const [cart, setCart] = useState(() => ({
    sellerId,
    items: sellerId ? readCart(sellerId) : [],
  }));
  const items = useMemo(
    () =>
      cart.sellerId === sellerId
        ? cart.items
        : sellerId
          ? readCart(sellerId)
          : [],
    [cart, sellerId]
  );
  const setItems = useCallback(
    (updater) => {
      setCart((current) => {
        const base =
          current.sellerId === sellerId
            ? current.items
            : sellerId
              ? readCart(sellerId)
              : [];
        const next = typeof updater === "function" ? updater(base) : updater;
        return { sellerId, items: next };
      });
    },
    [sellerId]
  );

  useEffect(() => {
    if (!sellerId) return;
    try {
      localStorage.setItem(storageKey(sellerId), JSON.stringify(items));
    } catch {
      // Storage can be unavailable in private browsing; the cart still works
      // for this tab.
    }
  }, [items, sellerId]);

  const addItem = useCallback((product, options = {}) => {
    if (!product?.id) return;
    const quantity = Math.max(1, Math.min(99, Number(options.quantity) || 1));
    const stock = Number(product.stock);
    const next = {
      productId: String(product.id),
      name: product.name || "Item",
      price: Number(product.price) || 0,
      currency: product.currency || "GHS",
      image: product.imageUrl || product.image || null,
      size: options.size || "",
      color: options.color || "",
      stock: Number.isFinite(stock) ? stock : null,
      quantity,
    };
    setItems((current) => {
      const key = lineKey(next);
      const existing = current.find((item) => lineKey(item) === key);
      if (!existing) return [...current, next];
      return current.map((item) => {
        if (lineKey(item) !== key) return item;
        const cap = item.stock != null ? Math.max(1, item.stock) : 99;
        return {
          ...item,
          quantity: Math.min(cap, 99, item.quantity + quantity),
        };
      });
    });
  }, [setItems]);

  const updateQuantity = useCallback((key, quantity) => {
    const qty = Math.max(1, Math.min(99, Number(quantity) || 1));
    setItems((current) =>
      current.map((item) => {
        if (lineKey(item) !== key) return item;
        const cap = item.stock != null ? Math.max(1, item.stock) : 99;
        return { ...item, quantity: Math.min(cap, qty) };
      })
    );
  }, [setItems]);

  const removeItem = useCallback((key) => {
    setItems((current) => current.filter((item) => lineKey(item) !== key));
  }, [setItems]);

  const clear = useCallback(() => setItems([]), [setItems]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [items]
  );
  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
        0
      ),
    [items]
  );

  return { items, addItem, updateQuantity, removeItem, clear, itemCount, subtotal, lineKey };
}
