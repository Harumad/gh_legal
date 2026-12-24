import { useState } from "react";

export function useConfirm() {
 const [item, setItem] = useState(null);

 const confirmNow = () => {
  const current = item;
  if (!current) return;
  setItem(null);
  current.onConfirm?.();
 };

 return {
  ask: setItem,
  close: () => setItem(null),
  confirmNow,
  props: {
   open: Boolean(item),
   onClose: () => setItem(null),
   onConfirm: confirmNow,
   title: item?.title,
   description: item?.description,
   confirmLabel: item?.confirmLabel,
   cancelLabel: item?.cancelLabel,
   variant: item?.variant ?? "danger",
  },
 };
}

export default useConfirm;
