'use strict';

const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    maxlength: 20,
    match: /^\+?[\d\s\-()]{7,20}$/,
  },
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: /^HDR-[A-Z2-9]{6}$/,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Stored emails are lowercased, so this index also enforces case-insensitive
// uniqueness per event at the database level.
registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
