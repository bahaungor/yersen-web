import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// EXAMPLE store (delete or rename): UI state that several parts of the app share.
// Server data never goes here (that's TanStack Query); state one component needs stays in useState.
type UiState = {
  sidebarOpen: boolean;
  recentVehicles: string[]; // body numbers, newest first
  // actions live in the store, next to the data they change
  toggleSidebar: () => void;
  addRecentVehicle: (bodyNo: string) => void;
  clearRecentVehicles: () => void;
};

// create<UiState>()(…): the extra () is how Zustand gets full types in TypeScript
export const useUiStore = create<UiState>()(
  // persist = saved in localStorage, back after a reload. Blocked storage: it just isn't saved
  persist(
    (set) => ({
      sidebarOpen: false,
      recentVehicles: [],
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })), // set merges: other fields stay
      addRecentVehicle: (bodyNo) =>
        set((state) => ({ recentVehicles: [bodyNo, ...state.recentVehicles.filter((b) => b !== bodyNo)].slice(0, 5) })),
      clearRecentVehicles: () => set({ recentVehicles: [] }),
    }),
    {
      name: 'ui', // the localStorage key
      // save ONLY device preferences. Never user data: localStorage survives logout and the
      // reload after a 401 (lib/auth.ts), so the next user on this browser would see it
      partialize: (state) => ({ sidebarOpen: state.sidebarOpen }),
    },
  ),
);