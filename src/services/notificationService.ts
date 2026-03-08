import { Notification } from '../types';

type Listener = (notifications: Notification[]) => void;

class NotificationService {
  private notifications: Notification[] = [];
  private listeners: Listener[] = [];

  add(title: string, message: string, type: Notification['type'] = 'info', actionLabel?: string, action?: () => void) {
    const id = Math.random().toString(36).substr(2, 9);
    const notification: Notification = { id, title, message, type, actionLabel, action };
    this.notifications.push(notification);
    this.notify();

    // Auto remove after 5s
    setTimeout(() => {
      this.remove(id);
    }, 5000);
  }

  remove(id: string) {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.notify();
  }

  subscribe(listener: Listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(l => l(this.notifications));
  }
}

export const notificationService = new NotificationService();
