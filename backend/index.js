import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { RoomStore } from './rooms.js';

dotenv.config();

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN === '*' ? true : process.env.CLIENT_ORIGIN }));
app.use(express.json());
app.get('/', (_req, res) => res.json({ status: 'ok' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_ORIGIN === '*' ? true : process.env.CLIENT_ORIGIN }
});

const rooms = new RoomStore();
const mlURL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';
const threshold = parseFloat(process.env.TOXICITY_THRESHOLD || '0.6');
const userNames = new Map(); // socketId -> name
const userRoom = new Map(); // socketId -> pin

io.on('connection', (socket) => {
  console.log('Connected:', socket.id);

  socket.on('register', ({ name }, ack) => {
    if (!name || typeof name !== 'string' || !name.trim()) {
      return ack?.({ ok: false, error: 'Name is required' });
    }
    userNames.set(socket.id, name.trim());
    ack?.({ ok: true, name: userNames.get(socket.id) });
  });

  socket.on('createRoom', (_payload, ack) => {
    const name = userNames.get(socket.id);
    if (!name) return ack?.({ ok: false, error: 'Register your name first' });
    const pin = rooms.createRoom(socket.id);
    rooms.addUser(pin, socket.id, name);
    userRoom.set(socket.id, pin);
    socket.join(pin);
    ack?.({ ok: true, pin, users: rooms.getUsers(pin) });
    io.to(pin).emit('system', { text: `${name} created room ${pin}` });
  });

  socket.on('joinRoom', ({ pin }, ack) => {
    const name = userNames.get(socket.id);
    if (!name) return ack?.({ ok: false, error: 'Register your name first' });
    if (!pin || !rooms.has(pin)) return ack?.({ ok: false, error: 'Room not found' });
    rooms.addUser(pin, socket.id, name);
    userRoom.set(socket.id, pin);
    socket.join(pin);
    ack?.({ ok: true, pin, users: rooms.getUsers(pin) });
    io.to(pin).emit('system', { text: `${name} joined` });
  });

  socket.on('sendMessage', async ({ text }, ack) => {
    const pin = userRoom.get(socket.id);
    const name = userNames.get(socket.id);
    if (!pin || !name) {
      return ack?.({ ok: false, error: 'Join a room first' });
    }
    const content = (text ?? '').toString();
    if (!content.trim()) return ack?.({ ok: false, error: 'Empty message' });

    try {
      const resp = await axios.post(`${mlURL}/predict`, { text: content });
      const { toxic_prob } = resp.data;
      if (toxic_prob >= threshold) {
        // Kick this user from the room
        io.to(socket.id).emit('userKicked', { reason: 'Toxic message detected' });
        socket.leave(pin);
        rooms.removeUser(pin, socket.id);
        userRoom.delete(socket.id);
        io.to(pin).emit('system', { text: `${name} was removed for violating chat rules.` });
        return ack?.({ ok: false, error: 'Message rejected for toxicity' });
      }
    } catch (e) {
      console.error('ML service error:', e?.message || e);
      // If ML service fails, we default to allowing the message (or you can block if preferred)
    }

    const payload = { from: name, text: content, ts: Date.now() };
    io.to(pin).emit('message', payload);
    ack?.({ ok: true });
  });

  socket.on('disconnect', () => {
    const pin = userRoom.get(socket.id);
    const name = userNames.get(socket.id);
    if (pin && name) {
      rooms.removeUser(pin, socket.id);
      userRoom.delete(socket.id);
      io.to(pin).emit('system', { text: `${name} left` });
    }
    userNames.delete(socket.id);
    console.log('Disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Socket.IO server running on http://localhost:${PORT}`);
});
