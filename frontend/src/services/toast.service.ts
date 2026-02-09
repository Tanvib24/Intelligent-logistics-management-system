import { ToastData, ToastType } from '../components/ui/Toast';

type ToastListener = (toasts: ToastData[]) => void;

class ToastService {
  private toasts: ToastData[] = [];
  private listeners: ToastListener[] = [];

  subscribe(listener: ToastListener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener([...this.toasts]));
  }

  private addToast(message: string, type: ToastType) {
    const id = Math.random().toString(36).substring(7);
    this.toasts.push({ id, message, type });
    this.notify();
  }

  success(message: string) {
    this.addToast(message, 'success');
  }

  error(message: string) {
    this.addToast(message, 'error');
  }

  info(message: string) {
    this.addToast(message, 'info');
  }

  dismiss(id: string) {
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
    this.notify();
  }
}

export const toastService = new ToastService();
