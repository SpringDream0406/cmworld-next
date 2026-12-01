import { create } from "zustand";

interface GuestbookStore {
  hasUnread: boolean;
  setHasUnread: (value: boolean) => void;
}

export const useGuestbookStore = create<GuestbookStore>((set) => ({
  hasUnread: false,
  setHasUnread: (value) => set({ hasUnread: value }),
}));
