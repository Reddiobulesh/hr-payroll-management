const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const routes = require('./routes');
const { ensureCollections, ensureDefaultEnvAccounts, ensureDefaultHolidays } = require('./seed');
const { setIO } = require('./utils/realtime');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

setIO(io);

io.on('connection', (socket) => {
  io.emit('presence:count', { online: io.engine.clientsCount });

  socket.on('disconnect', () => {
    io.emit('presence:count', { online: io.engine.clientsCount });
  });
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => {
  res.json({
    name: 'HR & Payroll Management REST API',
    database: 'hr_payroll_db',
    rbac: 'enabled',
    realtime: 'socket.io',
    status: 'running',
  });
});

let dbReady = false;
let dbInitError = null;

const dbInitPromise = connectDB()
  .then(async () => {
    await ensureCollections();
    await ensureDefaultEnvAccounts();
    await ensureDefaultHolidays();
    dbReady = true;
  })
  .catch((err) => {
    dbInitError = err;
    console.error('Database initialization error:', err.message);
  });

app.use('/api', async (req, res, next) => {
  if (dbReady) return next();
  if (dbInitError) {
    return res.status(503).json({
      message: 'Database connection is unavailable. Please retry in a moment.',
    });
  }
  await dbInitPromise;
  if (!dbReady) {
    return res.status(503).json({
      message: 'Server is still initializing database connection. Please retry.',
    });
  }
  return next();
});

app.use('/api', routes);

// Bind HTTP port immediately so Vite proxy never receives ECONNREFUSED during DB init/restarts
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the existing server or change PORT in server/.env.`);
    process.exit(1);
  }
  throw err;
});
server.on('clientError', (err, socket) => {
  if (err.code === 'ECONNRESET' || !socket.writable) return;
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

server.listen(PORT, () => {
  console.log(`HR Payroll REST + Socket.IO API listening on http://localhost:${PORT}`);
});

const gracefulShutdown = () => {
  io.close(() => {
    server.close(() => process.exit(0));
  });
  setTimeout(() => process.exit(0), 1500).unref();
};

process.once('SIGTERM', gracefulShutdown);
process.once('SIGINT', gracefulShutdown);
