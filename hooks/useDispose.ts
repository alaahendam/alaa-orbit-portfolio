"use client";

import { useEffect } from "react";

interface Disposable {
  dispose: () => void;
}

/**
 * R3F disposes what it creates declaratively, but geometries we build by hand
 * in useMemo and pass as props are ours to free. Call with those objects.
 */
export function useDispose(...objects: (Disposable | Disposable[] | null | undefined)[]): void {
  useEffect(
    () => () => {
      for (const o of objects) {
        if (!o) continue;
        if (Array.isArray(o)) o.forEach((x) => x.dispose());
        else o.dispose();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- objects are memoised by the caller
    objects,
  );
}
