
import { Notification } from '../types';

let notifications: Notification[] = [];
const listeners = new Set<(notifications: Notification[]) => void>();

export const notificationService = {
  add(title: string, message: string, type: Notification['type'] = 'info', actionLabel?: string, action?: () => void) {
    const newNotif: Notification = {
      id: Math.random().toString(36).substr(2, 9),
      title,
      message,
      type,
      timestamp: Date.now(),
      actionLabel,
      action
    };
    
    notifications = [newNotif, ...notifications].slice(0, 50); // Keep last 50
    this.broadcast();
    
    // Auto dismiss after 5 seconds if no action
    if (!action) {
      setTimeout(() => {
        this.remove(newNotif.id);
      }, 6000);
    }
  },

  remove(id: string) {
    notifications = notifications.filter(n => n.id !== id);
    this.broadcast();
  },

  getNotifications() {
    return notifications;
  },

  subscribe(callback: (notifications: Notification[]) => void) {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  },

  broadcast() {
    listeners.forEach(l => l(notifications));
  }
};
