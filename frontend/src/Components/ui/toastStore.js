let listeners = [];
let counter = 0;

function emit(entry) {
 const id = ++counter;
 const record = { id, ...entry };
 listeners.forEach((listener) => listener(record));
 return id;
}

export const toast = {
 success: (message, options) => emit({ type: "success", message, ...options }),
 error: (message, options) => emit({ type: "error", message, ...options }),
 info: (message, options) => emit({ type: "info", message, ...options }),
 warning: (message, options) => emit({ type: "warning", message, ...options }),
};

export function subscribeToast(listener) {
 listeners.push(listener);
 return () => {
  listeners = listeners.filter((l) => l !== listener);
 };
}
