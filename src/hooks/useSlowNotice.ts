import { useEffect, useState } from "react";

/** true cuando una espera ya lleva varios segundos (para mostrar un aviso de espera). */
export function useSlowNotice(waiting: boolean, delayMs = 5000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), delayMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting, delayMs]);

  return slow;
}
