const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { registerHandlers } = require('./socketHandlers');

const requiredEnvVars = ['RECEPTIONIST_KEY', 'OBSERVER_KEY', 'SAFETY_KEY'];
const missingVars = requiredEnvVars.filter(v => !process.env[v]);

if (missingVars.length > 0) {
  console.error('ERROR: Missing required environment variables:');
  missingVars.forEach(v => console.error(`  - ${v}`));
  console.error('\nUsage:');
  console.error('  export RECEPTIONIST_KEY=yourkey');
  console.error('  export OBSERVER_KEY=yourkey');
  console.error('  export SAFETY_KEY=yourkey');
  console.error('  npm start');
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, '../public')));

app.get('/front-desk', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/front-desk.html'));
});
app.get('/race-control', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/race-control.html'));
});
app.get('/lap-line-tracker', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/lap-line-tracker.html'));
});
app.get('/leader-board', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/leader-board.html'));
});
app.get('/next-race', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/next-race.html'));
});
app.get('/race-countdown', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/race-countdown.html'));
});
app.get('/race-flags', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/race-flags.html'));
});

registerHandlers(io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('\nAvailable routes:');
  console.log(`  /front-desk`);
  console.log(`  /race-control`);
  console.log(`  /lap-line-tracker`);
  console.log(`  /leader-board`);
  console.log(`  /next-race`);
  console.log(`  /race-countdown`);
  console.log(`  /race-flags`);
});