import { Minus, Package, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { resolveMediaUrl } from "../../service/api";

const money = (value, currency = "GHS") =>
  `${currency} ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function CartDrawer({
  open,
  onClose,
  items,
  updateQuantity,
  removeItem,
  lineKey,
  subtotal,
  currency = "GHS",
  onCheckout,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} className="text-gray-700" />
            <h2 className="text-base font-semibold text-gray-900">Your cart</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Package className="h-10 w-10 text-gray-300" />
              <p className="mt-3 text-sm font-medium text-gray-900">Your cart is empty</p>
              <p className="mt-1 text-sm text-gray-500">Add something you like to get started.</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Keep shopping
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const key = lineKey(item);
                return (
                  <div key={key} className="flex gap-3">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                      {item.image ? (
                        <img
                          src={resolveMediaUrl(item.image)}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Package className="h-7 w-7 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-900">{item.name}</p>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {[item.size, item.color].filter(Boolean).join(" / ") || "Standard"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(key)}
                          className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-gray-300">
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            className="p-1.5 text-gray-600 disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="min-w-7 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, item.quantity + 1)}
                            disabled={item.stock != null && item.quantity >= item.stock}
                            className="p-1.5 text-gray-600 disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {money(item.price * item.quantity, item.currency || currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-gray-200 px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="text-base font-semibold text-gray-900">
                {money(subtotal, currency)}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Delivery is confirmed by the seller or added at checkout.
            </p>
            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
