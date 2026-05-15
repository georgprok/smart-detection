// WebSocket клиент с авто-реконнектом

export type WSMessageType =
  | "event_start"
  | "event_end"
  | "camera_status";

export interface WSMessage {
  type: WSMessageType;
  camera_id?: string;
  event_id?: number;
  classes?: string[];
  duration?: number;
  status?: "online" | "offline";
}

type Handler = (msg: WSMessage) => void;

const WS_URL =
  (import.meta.env.VITE_WS_URL as string | undefined) ?? "ws://localhost:8000/ws";

class WSClient {
  private socket: WebSocket | null = null;
  private handlers: Map<WSMessageType | "*", Handler[]> = new Map();
  private reconnectDelay = 1000;
  private maxDelay = 30_000;
  private shouldConnect = false;

  connect() {
    this.shouldConnect = true;
    this._open();
  }

  disconnect() {
    this.shouldConnect = false;
    this.socket?.close();
    this.socket = null;
  }

  on(type: WSMessageType | "*", handler: Handler) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type)!.push(handler);
    return () => this.off(type, handler);
  }

  off(type: WSMessageType | "*", handler: Handler) {
    const list = this.handlers.get(type);
    if (list) {
      const idx = list.indexOf(handler);
      if (idx !== -1) list.splice(idx, 1);
    }
  }

  private _open() {
    if (!this.shouldConnect) return;

    this.socket = new WebSocket(WS_URL);

    this.socket.onopen = () => {
      this.reconnectDelay = 1000; // сбрасываем backoff при успешном коннекте
    };

    this.socket.onmessage = (ev) => {
      let msg: WSMessage;
      try {
        msg = JSON.parse(ev.data as string) as WSMessage;
      } catch {
        return;
      }
      this._dispatch(msg);
    };

    this.socket.onclose = () => {
      if (!this.shouldConnect) return;
      // Exponential backoff
      setTimeout(() => this._open(), this.reconnectDelay);
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, this.maxDelay);
    };

    this.socket.onerror = () => {
      this.socket?.close();
    };
  }

  private _dispatch(msg: WSMessage) {
    this.handlers.get(msg.type)?.forEach((h) => h(msg));
    this.handlers.get("*")?.forEach((h) => h(msg));
  }
}

// Синглтон — одно WS-соединение на всё приложение
export const wsClient = new WSClient();
