import { useCallback, useEffect, useState } from "react";

export function useTransientValue<T>(initialValue: T, durationMs: number) {
  const [value, setValue] = useState<T>(initialValue);

  useEffect(() => {
    if (Object.is(value, initialValue)) {
      return;
    }

    const timeoutId = window.setTimeout(() => setValue(initialValue), durationMs);
    return () => window.clearTimeout(timeoutId);
  }, [durationMs, initialValue, value]);

  const show = useCallback((nextValue: T) => setValue(nextValue), []);
  const clear = useCallback(() => setValue(initialValue), [initialValue]);

  return {
    clear,
    show,
    value,
  };
}
