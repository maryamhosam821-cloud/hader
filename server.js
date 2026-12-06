'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cookieSession = require('cookie-session');

const pagesRouter = require('./routes/pages');
const eventsRouter = require('./routes/events');
const adminRouter = require('./routes/admin');
const Event = require('./models/Event');
const Registration = require('./models/Registration');

const app = express();
const publicDir = path.join(__dirname, 'public');

const MONGODB_URI = process.env.MONGODB_URI;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;
const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (!MONGODB_URI) {
  console.error('MONGODB_URI is required');
  process.exit(1);
}
if (!ADMIN_PASSWORD) {
  console.error('ADMIN_PASSWORD is required');
  process.exit(1);
}
if (!SESSION_SECRET) {
  console.error('SESSION_SECRET is required');
  process.exit(1);
}

// Railway terminates TLS at its reverse proxy.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.set('json escape', true);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

app.use(
  cookieSession({
    name: 'hader.sid',
    keys: [SESSION_SECRET],
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PRODUCTION,
    maxAge: 12 * 60 * 60 * 1000,
  })
);

app.use('/api/events', eventsRouter);
app.use('/api/admin', adminRouter);
app.use('/', pagesRouter);
app.use(express.static(publicDir));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'المسار غير موجود', code: 'NOT_FOUND' });
  }
  return res.status(404).type('text/plain; charset=utf-8').send('الصفحة غير موجودة');
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err && err.message ? err.message : err);
  if (req.path.startsWith('/api/')) {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'صيغة الطلب غير صالحة', code: 'INVALID_JSON' });
    }
    return res.status(500).json({ error: 'حدث خطأ في الخادم، حاول لاحقًا', code: 'SERVER_ERROR' });
  }
  return res.status(500).type('text/plain; charset=utf-8').send('حدث خطأ في الخادم');
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI);
    // Ensure the unique indexes are in place before accepting traffic.
    await Promise.all([Event.init(), Registration.init()]);
    console.log('database connected');

    const server = app.listen(PORT, () => {
      console.log(`server running on port ${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received, shutting down`);
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (err) {
    console.error('database connection failed:', err && err.message ? err.message : err);
    process.exit(1);
  }
}

start();
