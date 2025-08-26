
// npm i ws
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 3008 });

/**
 * Simple rooms: { roomId -> Set<WebSocket> }
 */
const rooms = new Map();

function joinRoom(roomId, ws) {
  if (!rooms.has(roomId)) rooms.set(roomId, new Set());
  rooms.get(roomId).add(ws);
  ws._roomId = roomId;
  console.log(`Client joined room "${roomId}" (${rooms.get(roomId).size} clients)`);
}

function leaveRoom(ws) {
  const roomId = ws._roomId;
  if (!roomId) return;
  const set = rooms.get(roomId);
  if (!set) return;
  set.delete(ws);
  if (set.size === 0) rooms.delete(roomId);
  console.log(`Client left room "${roomId}" (${set?.size || 0} clients remain)`);
}

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    // Force text -> JSON; ignore binary to prevent Blob issues downstream
    let txt = typeof raw === 'string' ? raw : raw.toString('utf8');
    let msg;
    try { msg = JSON.parse(txt); } catch {
      console.warn('Dropped non-JSON message');
      return;
    }

    // Expect shape: { type: 'join'|'signal', room: string, payload: any }
    if (msg.type === 'join' && typeof msg.room === 'string') {
      joinRoom(msg.room, ws);
      // (optional) notify others someone joined
      const set = rooms.get(msg.room);
      for (const peer of set) {
        if (peer !== ws && peer.readyState === WebSocket.OPEN) {
          peer.send(JSON.stringify({ type: 'peer-joined' }));
        }
      }
      return;
    }

    if (msg.type === 'signal' && typeof msg.room === 'string') {
      const set = rooms.get(msg.room);
      if (!set) return;
      // Relay signaling JSON ONLY to others in the same room
      for (const peer of set) {
        if (peer !== ws && peer.readyState === WebSocket.OPEN) {
          peer.send(JSON.stringify({ type: 'signal', payload: msg.payload }));
        }
      }
      return;
    }
  });

  ws.on('close', () => leaveRoom(ws));
});

console.log('Signaling server running at ws://localhost:3008');
