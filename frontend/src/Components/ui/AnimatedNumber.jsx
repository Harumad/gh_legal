import { useEffect, useRef, useState } from "react";
import { cn } from "../../utils/cn";

export function AnimatedNumber({ value, format, className }) {
 const ref = useRef(null);
 const [display, setDisplay] = useState(0);
 const frameRef = useRef(null);
 const target = Number.isFinite(value) ? value : 0;

 useEffect(() => {
  if (!ref.current) return;
  let raf = 0;
  const start = performance.now();
  const duration = 900;
  function tick(now) {
   const t = Math.min((now - start) / duration, 1);
   const eased = 1 - Math.pow(1 - t, 3);
   setDisplay(Math.round(target * eased));
   if (t < 1) raf = requestAnimationFrame(tick);
  }
  frameRef.current = requestAnimationFrame(tick);
  return () => {
   if (frameRef.current) cancelAnimationFrame(frameRef.current);
   cancelAnimationFrame(raf);
  };
 }, [target]);

 let text;
 if (format) text = format(display);
 else if (typeof value === "number") text = Math.round(display).toLocaleString();
 else text = "—";

 return (
  <span ref={ref} className={cn("tabular-nums", className)}>
   {text}
  </span>
 );
}

export default AnimatedNumber;
