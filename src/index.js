import { DurableObject } from "cloudflare:workers";

const SOCKET_PATH = "/__socket";
const MAX_ROOM_CODE_LENGTH = 32;
const MAX_CLIENT_ID_LENGTH = 120;
const MAX_MESSAGE_BYTES = 256 * 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === SOCKET_PATH) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("Expected WebSocket", { status: 426 });
      }

      const roomCode = normalizeRoomCode(url.searchParams.get("roomCode"));
      if (!roomCode) {
        return new Response("Invalid room code", { status: 400 });
      }

      const id = env.GUESS_THE_YEAR_ROOMS.idFromName(roomCode);
      const room = env.GUESS_THE_YEAR_ROOMS.get(id);
      return room.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};

export class GuessTheYearRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx = ctx;
    this.env = env;

    // Keep WebSocket heartbeats cheap while this room is hibernated.
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("PING", "PONG"),
    );
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role: "unknown", roomCode: null, clientId: null });

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  async webSocketMessage(ws, rawMessage) {
    const messageText = typeof rawMessage === "string" ? rawMessage : await rawMessage.text();
    if (new TextEncoder().encode(messageText).byteLength > MAX_MESSAGE_BYTES) {
      this.sendError(ws, "Message too large.");
      return;
    }

    let message;
    try {
      message = JSON.parse(messageText);
    } catch {
      this.sendError(ws, "Invalid JSON message.");
      return;
    }

    const action = String(message?.action || "");

    if (action === "PING") {
      this.safeSend(ws, { type: "PONG", ts: Date.now() });
      return;
    }

    if (action === "HELLO") {
      this.handleHello(ws, message);
      return;
    }

    const state = this.getState(ws);
    if (state.role === "phone") {
      await this.handlePhoneMessage(ws, state, message);
      return;
    }

    if (state.role === "host") {
      await this.handleHostMessage(ws, state, message);
      return;
    }

    this.sendError(ws, "Send HELLO before other messages.");
  }

  async handleHello(ws, message) {
    const roomCode = normalizeRoomCode(message?.roomCode);
    if (!roomCode) {
      this.sendError(ws, "Room code is required.");
      return;
    }

    const role = message?.role === "host" ? "host" : message?.role === "phone" ? "phone" : null;
    if (!role) {
      this.sendError(ws, "Unknown role.");
      return;
    }

    if (role === "host") {
      const previousHost = this.findHost(ws);
      if (previousHost) {
        try { previousHost.close(4001, "Another host connected"); } catch {}
      }

      ws.serializeAttachment({ role: "host", roomCode, clientId: null });

      const clients = this.getPhones().map((phone) => getState(phone).clientId).filter(Boolean);
      this.safeSend(ws, { type: "HOST_READY", clients });

      for (const phone of this.getPhones()) {
        this.safeSend(phone, { type: "HOST_AVAILABLE" });
        const phoneState = getState(phone);
        if (phoneState.clientId) {
          this.safeSend(ws, { type: "CLIENT_CONNECTED", clientId: phoneState.clientId });
        }
      }
      return;
    }

    const clientId = String(message?.clientId || "").trim();
    if (!clientId || clientId.length > MAX_CLIENT_ID_LENGTH) {
      this.sendError(ws, "A stable clientId is required.");
      return;
    }

    const previousPhone = this.getPhones().find((phone) => getState(phone).clientId === clientId);
    if (previousPhone && previousPhone !== ws) {
      try { previousPhone.close(4002, "Controller reconnected"); } catch {}
    }

    ws.serializeAttachment({ role: "phone", roomCode, clientId });
    this.safeSend(ws, {
      type: "PHONE_READY",
      hostAvailable: !!this.findHost(ws),
    });

    const host = this.findHost(ws);
    if (host) {
      this.safeSend(host, { type: "CLIENT_CONNECTED", clientId });
    }
  }

  async handlePhoneMessage(ws, state, message) {
    const host = this.findHost(ws);
    if (!host) {
      this.safeSend(ws, { type: "HOST_UNAVAILABLE" });
      return;
    }

    if (message.action === "TO_HOST") {
      this.safeSend(host, {
        type: "CLIENT_MESSAGE",
        clientId: state.clientId,
        payload: message.payload,
      });
      return;
    }

    this.sendError(ws, `Unknown phone action: ${String(message.action || "")}`);
  }

  async handleHostMessage(ws, state, message) {
    if (message.action === "TO_CLIENT") {
      const clientId = String(message.clientId || "");
      const phone = this.getPhones().find((candidate) => getState(candidate).clientId === clientId);
      if (phone) {
        this.safeSend(phone, { type: "SERVER_MESSAGE", payload: message.payload });
      }
      return;
    }

    if (message.action === "DISCONNECT_CLIENT") {
      const clientId = String(message.clientId || "");
      const phone = this.getPhones().find((candidate) => getState(candidate).clientId === clientId);
      if (phone) {
        try { phone.close(4003, "Disconnected by host"); } catch {}
      }
      return;
    }

    this.sendError(ws, `Unknown host action: ${String(message.action || "")}`);
  }

  async webSocketClose(ws) {
    const state = this.getState(ws);
    if (state.role === "phone") {
      const host = this.findHost(ws);
      if (host && state.clientId) {
        this.safeSend(host, { type: "CLIENT_DISCONNECTED", clientId: state.clientId });
      }
    }

    if (state.role === "host") {
      for (const phone of this.getPhones()) {
        this.safeSend(phone, { type: "HOST_UNAVAILABLE" });
      }
    }
  }

  webSocketError(ws) {
    try { ws.close(1011, "WebSocket error"); } catch {}
  }

  getState(ws) {
    return ws.deserializeAttachment() || { role: "unknown", roomCode: null, clientId: null };
  }

  findHost(exclude = null) {
    return this.ctx.getWebSockets().find((ws) => ws !== exclude && getState(ws).role === "host") || null;
  }

  getPhones() {
    return this.ctx.getWebSockets().filter((ws) => getState(ws).role === "phone");
  }

  safeSend(ws, message) {
    try {
      const state = getState(ws);
      ws.send(JSON.stringify(message));
    } catch {
      try { ws.close(1011, "Send failed"); } catch {}
    }
  }

  sendError(ws, message) {
    this.safeSend(ws, { type: "SERVER_ERROR", message });
  }
}

function getState(ws) {
  return ws.deserializeAttachment() || { role: "unknown", roomCode: null, clientId: null };
}

function normalizeRoomCode(value) {
  const code = String(value || "").trim();
  if (!code || code.length > MAX_ROOM_CODE_LENGTH) return null;
  return /^[0-9]+$/.test(code) ? code : null;
}
