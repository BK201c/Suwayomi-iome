import { create } from 'zustand';

export type ToastLevel = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  level: ToastLevel;
  onClick?: () => void;
}

interface ToastStore {
  items: ToastItem[];
  push: (item: Omit<ToastItem, 'id'> & { id?: string }) => void;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  items: [],
  push: (item) => {
    const id = item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      items: [...state.items.filter((i) => i.id !== id).slice(-2), { ...item, id }],
    }));
    setTimeout(() => {
      set((state) => ({
        items: state.items.filter((i) => i.id !== id),
      }));
    }, 3200);
  },
  dismiss: (id) =>
    set((state) => ({
      items: state.items.filter((i) => i.id !== id),
    })),
}));

export class Notifications {
  static info(
    title: string,
    description?: string,
    options?: { id?: string; onClick?: () => void },
  ): void {
    useToastStore.getState().push({
      id: options?.id,
      title,
      description,
      level: 'info',
      onClick: options?.onClick,
    });
  }

  static success(title: string, description?: string): void {
    useToastStore.getState().push({ title, description, level: 'success' });
  }

  static warning(title: string, description?: string): void {
    useToastStore.getState().push({ title, description, level: 'warning' });
  }

  static error(title: string, description?: string): void {
    useToastStore.getState().push({ title, description, level: 'error' });
  }
}

export const makeToast = (
  message: string,
  options?: { variant?: ToastLevel; description?: string },
): void => {
  useToastStore.getState().push({
    title: message,
    description: options?.description,
    level: options?.variant ?? 'info',
  });
};
