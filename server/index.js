import './env.js';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  subscribe, getState, reset, handleEvent, reply,
  updateAutomation, updateSettings, completeTask
} from './engine.js';

const app = express();
app.use(express.json());

// Runs an engine call and turns thrown errors into a clear 400 message for the UI.
const run = (fn) => (req, res) => {
  try {
    fn(req);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Live updates: the React app listens here and redraws whenever anything changes.
app.get('/api/stream', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  const send = (snap) => res.write(`data: ${JSON.stringify(snap)}\n\n`);
  send(getState());
  const off = subscribe(send);
  const ping = setInterval(() => res.write(': ping\n\n'), 20000);
  req.on('close', () => { off(); clearInterval(ping); });
});

app.get('/api/state', (req, res) => res.json(getState()));
app.post('/api/events', run((req) => handleEvent(req.body.customerId, req.body.type, req.body.payload)));
app.post('/api/reply', run((req) => reply(req.body.messageId, req.body.index)));
app.patch('/api/automations/:id', run((req) => updateAutomation(req.params.id, req.body)));
app.patch('/api/settings', run((req) => updateSettings(req.body)));
app.post('/api/tasks/:id/done', run((req) => completeTask(req.params.id)));
app.post('/api/reset', run(() => reset()));

// After "npm run build", the server also serves the React app on the same port.
const dist = path.resolve('dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

reset();
const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`Automation server running on http://localhost:${port}`);
  if (fs.existsSync(dist)) console.log(`Open the demo at http://localhost:${port}`);
});
