import { create } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import {
  createCameraSlice,
  createGenerationSlice,
  createNavigationSlice,
  createSelectionSlice,
  createUiSlice,
  createWorldSlice,
} from "./slices";
import type { RealityStoreState } from "./types";

function composeSlices(...args: Parameters<typeof createWorldSlice>): RealityStoreState {
  return {
    ...createWorldSlice(...args),
    ...createSelectionSlice(...args),
    ...createCameraSlice(...args),
    ...createNavigationSlice(...args),
    ...createGenerationSlice(...args),
    ...createUiSlice(...args),
  };
}

/**
 * Isolated vanilla store factory for unit testing without cross-test state leakage.
 */
export function createRealityStore(): StoreApi<RealityStoreState> {
  return createStore<RealityStoreState>()(composeSlices);
}

/**
 * Global React hook bound to the REALITY ENGINE exploration store.
 */
export const useRealityStore = create<RealityStoreState>()(composeSlices);
