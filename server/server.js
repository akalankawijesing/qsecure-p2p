// Install ws first: npm install ws
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 3008 });

let clients = [];

wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.push(ws);

  ws.on('message', (message) => {
    // Broadcast to all other clients
    clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  });

  ws.on('close', () => {
    clients = clients.filter((c) => c !== ws);
    console.log('Client disconnected');
  });
});

console.log('Signaling server running on ws://localhost:3008');
