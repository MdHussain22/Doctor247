import { Server } from 'socket.io';
import cookie from 'cookie';
import { cfg } from './config.js';
import { prisma, getAppointmentFor } from './db.js';
import { COOKIE, userFromToken } from './middleware/auth.js';
import { browserRequestAllowed } from './security.js';

const LIVE = ['CONFIRMED', 'IN_PROGRESS'];
const reply = (ack, value) => { if (typeof ack === 'function') ack(value); };
const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 100;

export function initSocket(server) {
  const io = new Server(server, {
    cors: { origin: cfg.origin, credentials: true },
    allowRequest: (req, cb) => cb(null, browserRequestAllowed(req.headers, cfg)),
    maxHttpBufferSize: 16 * 1024,
  });

  async function currentUser(socket) {
    const u = await userFromToken(socket.sessionToken);
    if (!u) socket.disconnect(true);
    return u;
  }

  io.use(async (socket, next) => {
    try {
      const c = cookie.parse(socket.handshake.headers.cookie || '');
      const u = await userFromToken(c[COOKIE]);
      if (!u) return next(new Error('unauthorized'));
      socket.sessionToken = c[COOKIE];
      next();
    } catch { next(new Error('unauthorized')); }
  });

  io.on('connection', (socket) => {
    let windowStart = Date.now(), events = 0;
    function allowed() {
      if (Date.now() - windowStart >= 60_000) { windowStart = Date.now(); events = 0; }
      return ++events <= 60;
    }

    socket.on('join', async (appointmentId, ack) => {
      try {
        if (!allowed() || !validId(appointmentId)) return reply(ack, { error: 'Invalid or excessive chat requests' });
        const u = await currentUser(socket);
        if (!u) return;
        const a = await getAppointmentFor(u, appointmentId);
        if (!a || !LIVE.includes(a.status)) return reply(ack, { error: 'Chat is not available' });
        for (const room of socket.rooms) if (room.startsWith('appt:')) await socket.leave(room);
        await socket.join('appt:' + a.id);
        reply(ack, { ok: true });
      } catch { reply(ack, { error: 'Chat is temporarily unavailable' }); }
    });

    socket.on('message', async (payload, ack) => {
      try {
        if (!allowed() || !payload || !validId(payload.appointmentId) || typeof payload.body !== 'string') return reply(ack, { error: 'Invalid or excessive chat requests' });
        const text = payload.body.trim().slice(0, 1000);
        if (!text) return reply(ack, { error: 'Enter a message' });
        const u = await currentUser(socket);
        if (!u) return;
        const a = await getAppointmentFor(u, payload.appointmentId);
        const room = 'appt:' + payload.appointmentId;
        if (!a || !LIVE.includes(a.status) || !socket.rooms.has(room)) return reply(ack, { error: 'Chat is not available' });
        const m = await prisma.message.create({ data: { appointmentId: a.id, senderId: u.id, body: text } });
        const message = { id: m.id, senderId: u.id, senderName: u.name, body: m.body, createdAt: m.createdAt };
        // Recheck recipients too: a revoked or expired session must not receive new medical messages.
        const peers = [...(io.sockets.adapter.rooms.get(room) || [])];
        for (const id of peers) {
          const peer = io.sockets.sockets.get(id);
          if (!peer) continue;
          const recipient = id === socket.id ? u : await currentUser(peer);
          if (recipient && (recipient.id === a.patientId || recipient.id === a.doctor.userId)) peer.emit('message', message);
          else if (peer.connected) await peer.leave(room);
        }
        reply(ack, { ok: true });
      } catch { reply(ack, { error: 'Chat is temporarily unavailable' }); }
    });
  });
}
