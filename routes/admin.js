'use strict';

const crypto = require('crypto');
const express = require('express');
const mongoose = require('mongoose');

const Event = require('../models/Event');
const Registration = require('../models/Registration');
const requireAdmin = require('../middleware/requireAdmin');
const asyncHandler = require('../utils/asyncHandler');
const { validateEventInput } = require('../utils/validation');
const { presentEvent, presentEvents } = require('../utils/eventView');

const router = express.Router();

function safePasswordMatch(candidate) {
  const expected = process.env.ADMIN_PASSWORD || '';
  const candidateDigest = crypto.createHash('sha256').update(String(candidate)).digest();
  const expectedDigest = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(candidateDigest, expectedDigest);
}

function notFound(res) {
  return res.status(404).json({ error: 'الفعالية غير موجودة', code: 'EVENT_NOT_FOUND' });
}

// Public: the only admin route that does not require an existing session.
router.post('/login', (req, res) => {
  const password = req.body && typeof req.body.password === 'string' ? req.body.password : '';
  if (!safePasswordMatch(password)) {
    return res.status(401).json({
      error: 'كلمة المرور غير صحيحة',
      code: 'INVALID_PASSWORD',
    });
  }
  req.session.admin = true;
  return res.json({ ok: true });
});

// Everything below this line requires a valid admin session.
router.use(requireAdmin);

router.post('/logout', (req, res) => {
  req.session = null;
  res.json({ ok: true });
});

router.get(
  '/events',
  asyncHandler(async (req, res) => {
    const events = await Event.find({}).sort({ date: 1 }).lean();
    res.json(await presentEvents(events, true));
  })
);

router.post(
  '/events',
  asyncHandler(async (req, res) => {
    const validation = validateEventInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors[0].message,
        code: 'VALIDATION_ERROR',
        details: validation.errors,
      });
    }

    const event = await Event.create(validation.value);
    return res.status(201).json(presentEvent(event, 0, true));
  })
);

router.put(
  '/events/:id',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

    const validation = validateEventInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors[0].message,
        code: 'VALIDATION_ERROR',
        details: validation.errors,
      });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);

    event.title = validation.value.title;
    event.description = validation.value.description;
    event.date = validation.value.date;
    event.location = validation.value.location;
    event.capacity = validation.value.capacity;
    await event.save();

    const seatsTaken = await Registration.countDocuments({ eventId: event._id });
    return res.json(presentEvent(event, seatsTaken, true));
  })
);

router.delete(
  '/events/:id',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

    const event = await Event.findById(req.params.id);
    if (!event) return notFound(res);

    const result = await Registration.deleteMany({ eventId: event._id });
    await event.deleteOne();

    return res.json({ ok: true, deletedRegistrations: result.deletedCount || 0 });
  })
);

// Registrant data is only ever returned behind requireAdmin.
router.get(
  '/events/:id/registrations',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

    const event = await Event.findById(req.params.id).lean();
    if (!event) return notFound(res);

    const registrations = await Registration.find({ eventId: event._id })
      .sort({ createdAt: 1 })
      .lean();

    return res.json(
      registrations.map((registration) => ({
        id: registration._id.toString(),
        name: registration.name,
        email: registration.email,
        phone: registration.phone,
        code: registration.code,
        createdAt: registration.createdAt
          ? new Date(registration.createdAt).toISOString()
          : undefined,
      }))
    );
  })
);

module.exports = router;
