'use strict';

const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 120,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 2000,
  },
  date: {
    type: Date,
    required: true,
  },
  location: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 200,
  },
  capacity: {
    type: Number,
    required: true,
    min: 1,
    max: 100000,
    validate: {
      validator: Number.isInteger,
      message: 'capacity must be an integer',
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

eventSchema.index({ date: 1 });

module.exports = mongoose.model('Event', eventSchema);
