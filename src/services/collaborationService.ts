import { RemoteCursor } from '../types';

type CollaborationMessage = 
  | { type: 'content_change'; fileId: string; content: string; senderId: string }
  | { type: 'cursor_move'; cursor: RemoteCursor; senderId: string }
  | { type: 'heartbeat'; fileId: string; line: number; ch: number; senderId: string; name?: string; color?: string };

type Listener = (msg: CollaborationMessage) => void;

class CollaborationService {
  private listeners: Listener[] = [];
  public myId = Math.random().toString(36).substr(2, 9);

  onMessage(callback: Listener) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  broadcastContent(fileId: string, content: string) {
    this.notify({ type: 'content_change', fileId, content, senderId: this.myId });
  }

  sendHeartbeat(fileId: string, line: number, ch: number) {
    this.notify({ type: 'heartbeat', fileId, line, ch, senderId: this.myId });
  }

  private notify(msg: CollaborationMessage) {
    this.listeners.forEach(l => l(msg));
  }
}

export const collaborationService = new CollaborationService();
