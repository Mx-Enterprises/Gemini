
import { RemoteCursor } from '../types';

type CollabMessage = 
  | { type: 'content_change'; fileId: string; content: string; senderId: string }
  | { type: 'cursor_move'; cursor: RemoteCursor }
  | { type: 'join'; senderId: string; name: string; color: string }
  | { type: 'heartbeat'; senderId: string; name: string; color: string; fileId: string; line: number; ch: number };

const SESSION_ID = 'gsc-session-default';
const channel = new BroadcastChannel(SESSION_ID);
const myId = Math.random().toString(36).substr(2, 9);
const myName = `Dev_${Math.random().toString(36).substr(2, 3).toUpperCase()}`;
const myColor = `hsl(${Math.random() * 360}, 70%, 60%)`;

export const collaborationService = {
  myId,
  myName,
  myColor,
  sessionId: SESSION_ID,
  
  broadcastContent(fileId: string, content: string) {
    channel.postMessage({ type: 'content_change', fileId, content, senderId: myId });
  },

  broadcastCursor(fileId: string, line: number, ch: number) {
    channel.postMessage({ 
      type: 'cursor_move', 
      cursor: { id: myId, name: myName, color: myColor, fileId, line, ch } 
    });
  },

  sendHeartbeat(fileId: string, line: number, ch: number) {
    channel.postMessage({
      type: 'heartbeat',
      senderId: myId,
      name: myName,
      color: myColor,
      fileId,
      line,
      ch
    });
  },

  onMessage(callback: (msg: CollabMessage) => void) {
    const handler = (e: MessageEvent) => callback(e.data);
    channel.addEventListener('message', handler);
    return () => channel.removeEventListener('message', handler);
  }
};
