import { create } from "zustand";

export interface Notification {
  id: string;
  camera_id: string;
  camera_name?: string;
  event_id: number;
  classes: string[];
  timestamp: Date;
}

export interface NotificationStore {
  notifications: Notification[];
  add: (n: Omit<Notification, "id" | "timestamp">) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export const useNotifications = create<NotificationStore>(
  (set: (fn: (s: NotificationStore) => Partial<NotificationStore>) => void) => ({
    notifications: [],

    add: (n: Omit<Notification, "id" | "timestamp">) =>
      set((state: NotificationStore) => ({
        notifications: [
          { ...n, id: crypto.randomUUID(), timestamp: new Date() },
          ...state.notifications.slice(0, 49),
        ],
      })),

    remove: (id: string) =>
      set((state: NotificationStore) => ({
        notifications: state.notifications.filter((n: Notification) => n.id !== id),
      })),

    clear: () => set((_: NotificationStore) => ({ notifications: [] })),
  })
);
