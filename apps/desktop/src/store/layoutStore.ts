import { create } from "zustand";
import { useAuthorizationStore } from "./AuthorizationStore";

type LayoutState = {
  sidebarOpen: boolean;
  mobileMenuOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  toggleMobileMenu: () => void;
};

function initialHasAuth(): boolean {
  const { token, ssdk, uudid } = useAuthorizationStore.getState();
  return Boolean(token && ssdk && uudid);
}

export const useLayoutStore = create<LayoutState>((set) => ({
  sidebarOpen: !initialHasAuth(),
  mobileMenuOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  toggleMobileMenu: () =>
    set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen })),
}));
