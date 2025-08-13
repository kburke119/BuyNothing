import { create } from "zustand";

interface UIStore {
  showSpin: boolean;
  setShowSpin: (v: boolean) => void;
}

export const useUIStore = create<UIStore>((set) => ({
  showSpin: false,
  setShowSpin: (v) => set({ showSpin: v }),
}));