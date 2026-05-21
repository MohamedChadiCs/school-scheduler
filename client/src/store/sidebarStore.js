import { create } from 'zustand';

const getSavedMode = () => {
  return localStorage.getItem('sidebarMode') || 'full';
};

export const useSidebarStore = create((set) => ({
  mode: getSavedMode() === 'hidden' ? 'full' : getSavedMode(),
  open: getSavedMode() !== 'hidden',

  setMode: (mode) => {
    if (mode === 'hidden') {
      localStorage.setItem('sidebarMode', 'hidden');
      set({ open: false });
    } else {
      localStorage.setItem('sidebarMode', mode);
      set({ mode, open: true });
    }
  },

  setOpen: (isOpen) => set((state) => {
    if (isOpen) {
      localStorage.setItem('sidebarMode', state.mode);
      return { open: true };
    } else {
      localStorage.setItem('sidebarMode', 'hidden');
      return { open: false };
    }
  }),
}));
