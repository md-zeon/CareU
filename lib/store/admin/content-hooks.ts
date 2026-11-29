"use client";

/** Typed hooks for the browser only content prototype store. */

import { useStore } from "zustand";
import { useContentStoreContext } from "./content-provider";
import type { ContentStore } from "./content-types.ts";

export function useContentStoreApi() {
	return useContentStoreContext().store;
}

export function useContentReady(): boolean {
	return useContentStoreContext().ready;
}

export function useContentStoreState(): ContentStore {
	const store = useContentStoreApi();
	return useStore(store, (state) => state);
}
