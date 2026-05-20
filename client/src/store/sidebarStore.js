import { create } from 'zustand';

export const useSidebarStore = create((set) => ({
  open: true,
  toggle: () => set((s) => ({ open: !s.open })),
  setOpen: (val) => set({ open: val }),
}));
