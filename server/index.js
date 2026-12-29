import { createServer } from 'node:http';
import WebSocket, { WebSocketServer } from 'ws';

const hostname = 'localhost';
const port = 3001;

const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/health') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ status: 'ok' }));
  } else {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain');
    res.end('Not found');
  }
});

const wss = new WebSocketServer({ server, path: '/ws' });

const roomState = {
  videoId: ''
};

wss.on('connection', function connection(ws) {
  console.log('Client connected');
  ws.on('error', console.error);
  if (roomState.videoId !== '') {
    ws.send(JSON.stringify({ type: 'video-change', videoId: roomState.videoId }));
  };

  ws.on('message', function message(data) {
    console.log('received: %s', data);
    try {
      const message = JSON.parse(data.toString());
      if (message.type === 'video-change') {
        if (typeof message.videoId !== 'string' || message.videoId.trim() === '') throw new Error('Invalid videoId');
        roomState.videoId = message.videoId;
        console.log(`Video changed to: ${roomState.videoId}`);
      };
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(data.toString());
        }
      });
    } catch (error) {
      console.error('Error in sending message', error);
    };

  });

});

server.listen(port, hostname, () => {
  console.log(`Server running at http://${hostname}:${port}/`);
});