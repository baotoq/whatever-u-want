import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False until React runs on the page. A form sent before that is sent by the browser, with its fields in the address.
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
