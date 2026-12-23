// Pass a listener for room, event, ended, error and disconnected notifications.
// A new instance is a new guest. Tickets live in memory, never in the URL.
export class Shelf {
  #ws;
  #resume;
  #notify;
  #canResume = false;

  constructor(notify) {
    this.#notify = notify;
  }
  createRoom(options = {}) {
    this.#connect({ ...options, op: 'create' });
  }
  matchmake(options = {}) {
    this.#connect({ ...options, op: 'match' });
  }
  joinRoom(code) {
    this.#connect({ op: 'join', code: code.trim().toUpperCase() });
  }
  rejoin() {
    if (!this.#resume) throw new Error('no_session');
    this.#connect({ op: 'rejoin', ...this.#resume });
  }
  cancelMatch() {
    this.#send({ op: 'cancel' });
  }
  leaveRoom() {
    if (this.#ws?.readyState === WebSocket.OPEN) this.#send({ op: 'leave' });
    else this.#finish({ type: 'ended', reason: 'left' });
  }
  send(data) {
    this.#send({ op: 'event', data });
  }

  #send(frame) {
    if (this.#ws?.readyState !== WebSocket.OPEN) throw new Error('offline');
    this.#ws.send(JSON.stringify(frame));
  }

  #finish(message) {
    const socket = this.#ws;
    this.#ws = this.#resume = null;
    socket?.close();
    this.#notify(message);
  }

  #connect(frame) {
    if (this.#ws) throw new Error('connection_active');
    if (frame.op !== 'rejoin') this.#resume = null;
    const url = new URL('/_shelf/v1', location.origin);
    const gamePath = /^\/play\/(orbit|comet|lights)\/$/.exec(location.pathname);
    if (gamePath) url.pathname += '/' + gamePath[1];
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = (this.#ws = new WebSocket(url));
    let joined = false;
    const timer = setTimeout(() => socket.close(), 10000);
    socket.onopen = () => {
      if (this.#ws === socket) this.#send(frame);
    };
    socket.onmessage = (e) => {
      if (this.#ws !== socket) return;
      clearTimeout(timer);
      const message = JSON.parse(e.data);
      if (message.type === 'ended' || (message.type === 'error' && !joined)) {
        return this.#finish(message);
      }
      if (message.type === 'room') {
        joined = true;
        if (message.ticket) this.#resume = { code: message.code, ticket: message.ticket };
        delete message.ticket;
        this.#canResume = message.started;
      }
      this.#notify(message);
    };
    socket.onclose = (e) => {
      clearTimeout(timer);
      if (this.#ws !== socket) return;
      this.#ws = null;
      if ([4001, 4008, 4009].includes(e.code) || !this.#canResume) this.#resume = null;
      this.#notify({ type: 'disconnected', code: e.code, resumable: !!this.#resume });
    };
  }
}
