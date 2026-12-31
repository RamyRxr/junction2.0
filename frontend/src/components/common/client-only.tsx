"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const noSubscription = () => () => {};

/** All data lives in the browser, so nothing below can render on the server. */
export function ClientOnly({ children }: { children: ReactNode }) {
  const isClient = useSyncExternalStore(noSubscription, () => true, () => false);
  return isClient ? children : null;
}
