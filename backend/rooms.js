// Simple in-memory room store with 4-digit PINs
export class RoomStore {
  constructor() {
    this.rooms = new Map(); // pin -> { users: Map<socketId, {name}>, ownerId: string }
  }

  _generatePin() {
    let pin;
    do {
      pin = Math.floor(1000 + Math.random() * 9000).toString();
    } while (this.rooms.has(pin));
    return pin;
  }

  createRoom(ownerId) {
    const pin = this._generatePin();
    this.rooms.set(pin, { users: new Map(), ownerId });
    return pin;
  }

  has(pin) { return this.rooms.has(pin); }

  addUser(pin, socketId, name) {
    const room = this.rooms.get(pin);
    if (!room) return false;
    room.users.set(socketId, { name });
    return true;
  }

  removeUser(pin, socketId) {
    const room = this.rooms.get(pin);
    if (!room) return;
    room.users.delete(socketId);
    if (room.users.size === 0) {
      this.rooms.delete(pin);
    }
  }

  getUsers(pin) {
    const room = this.rooms.get(pin);
    if (!room) return [];
    return Array.from(room.users.entries()).map(([id, u]) => ({ id, name: u.name }));
  }

  getUser(pin, socketId) {
    const room = this.rooms.get(pin);
    if (!room) return null;
    return room.users.get(socketId) || null;
  }
}
