/**
 * Real-time WebSocket protocol client for VaniCare backend.
 * Connects to ws://localhost:8000/ws/{session_id}
 */

export class VaniCareWebSocketClient {
  constructor(sessionId, options = {}) {
    this.sessionId = sessionId;
    const wsProtocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = typeof window !== 'undefined' ? window.location.host : 'localhost:5173';
    this.url = options.url || `${wsProtocol}//${wsHost}/ws/${sessionId}`;
    this.ws = null;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.isManualClose = false;
  }

  connect() {
    this.isManualClose = false;
    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        this.reconnectAttempts = 0;
        this.emit('open');
      };

      this.ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          this.emit('message', payload);
          if (payload.type) {
            this.emit(payload.type, payload.data || payload, payload);
          }
        } catch (e) {
          console.warn('Non-JSON WebSocket frame received:', event.data);
        }
      };

      this.ws.onerror = (err) => {
        this.emit('error', err);
      };

      this.ws.onclose = (event) => {
        this.emit('close', event);
        if (!this.isManualClose && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          const timeout = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
          setTimeout(() => this.connect(), timeout);
        }
      };
    } catch (err) {
      this.emit('error', err);
    }
  }

  send(type, data = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, data, timestamp: Date.now() }));
      return true;
    }
    return false;
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (!this.listeners.has(event)) return;
    const filtered = this.listeners.get(event).filter((cb) => cb !== callback);
    this.listeners.set(event, filtered);
  }

  emit(event, ...args) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((cb) => cb(...args));
    }
  }

  disconnect() {
    this.isManualClose = true;
    if (this.ws) {
      const ws = this.ws;
      this.ws = null;
      if (ws.readyState === WebSocket.CONNECTING) {
        ws.onopen = () => {
          try {
            ws.close();
          } catch {}
        };
        ws.onerror = null;
        ws.onmessage = null;
        ws.onclose = null;
      } else if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.close();
        } catch {}
      }
    }
  }
}
