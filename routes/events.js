'use strict';

const express = require('express');
const mongoose = require('mongoose');

const Event = require('../models/Event');
const Registration = require('../models/Registration');
const asyncHandler = require('../utils/asyncHandler');
const { validateRegistrationInput } = require('../utils/validation');
const { presentEvent, presentEvents } = require('../utils/eventView');
const { generateRegistrationCode } = require('../utils/registrationCode');

const router = express.Router();

function notFound(res) {
  return res.status(404).json({ error: 'الفعالية غير موجودة', code: 'EVENT_NOT_FOUND' });
}

// Home data: upcoming events only.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const events = await Event.find({ date: { $gt: new Date() } })
      .sort({ date: 1 })
      .lean();
    res.json(await presentEvents(events));
  })
);

// Public event details. Past events remain readable but cannot be registered in.
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const event = await Event.findById(req.params.id).lean();
    if (!event) return notFound(res);
    const seatsTaken = await Registration.countDocuments({ eventId: event._id });
    return res.json(presentEvent(event, seatsTaken));
  })
);

// Public registration: enforces all five business rules on the server.
router.post(
  '/:id/registrations',
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

    const validation = validateRegistrationInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        error: validation.errors[0].message,
        code: 'VALIDATION_ERROR',
        details: validation.errors,
      });
    }

    const event = await Event.findById(req.params.id).lean();
    if (!event) return notFound(res);

    const eventDate = event.date instanceof Date ? event.date : new Date(event.date);
    if (eventDate.getTime() <= Date.now()) {
      return res.status(400).json({
        error: 'انتهت الفعالية، لا يمكن التسجيل فيها',
        code: 'EVENT_ENDED',
      });
    }

    const { name, email, phone } = validation.value;

    const duplicate = await Registration.exists({ eventId: event._id, email });
    if (duplicate) {
      return res.status(409).json({
        error: 'هذا البريد الإلكتروني مسجّل مسبقًا في هذه الفعالية',
        code: 'DUPLICATE_EMAIL',
      });
    }

    const seatsTaken = await Registration.countDocuments({ eventId: event._id });
    if (seatsTaken >= event.capacity) {
      return res.status(409).json({
        error: 'اكتمل عدد المشاركين في هذه الفعالية',
        code: 'EVENT_FULL',
      });
    }

    let registration = null;
    for (let attempt = 0; attempt < 5 && !registration; attempt += 1) {
      try {
        registration = await Registration.create({
          eventId: event._id,
          name,
          email,
          phone,
          code: generateRegistrationCode(),
        });
      } catch (err) {
        if (err && err.code === 11000) {
          const keyPattern = err.keyPattern || {};
          const keyValue = err.keyValue || {};
          const duplicateEmail =
            keyPattern.email ||
            keyPattern.eventId ||
            keyValue.email ||
            /eventId_1_email_1|eventId.*email/.test(err.message || '');
          if (duplicateEmail) {
            return res.status(409).json({
              error: 'هذا البريد الإلكتروني مسجّل مسبقًا في هذه الفعالية',
              code: 'DUPLICATE_EMAIL',
            });
          }
          // A rare registration-code collision: try another code.
          continue;
        }
        throw err;
      }
    }

    if (!registration) {
      return res.status(500).json({
        error: 'تعذّر إنشاء رمز التسجيل، حاول مرة أخرى',
        code: 'CODE_GENERATION_FAILED',
      });
    }

    // Capacity race guard: recount after insert and roll back if we oversold.
    const finalCount = await Registration.countDocuments({ eventId: event._id });
    if (finalCount > event.capacity) {
      await Registration.deleteOne({ _id: registration._id });
      return res.status(409).json({
        error: 'اكتمل عدد المشاركين في هذه الفعالية',
        code: 'EVENT_FULL',
      });
    }

    return res.status(201).json({
      code: registration.code,
      eventId: event._id.toString(),
      eventTitle: event.title,
    });
  })
);

module.exports = router;
