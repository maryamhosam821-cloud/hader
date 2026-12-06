'use strict';

const Registration = require('../models/Registration');

function seatsTakenFor(event, seatsTaken) {
  return Math.max(0, Number(seatsTaken) || 0);
}

function statusFor(event, seatsTaken) {
  const now = Date.now();
  const date = event.date instanceof Date ? event.date : new Date(event.date);
  if (date.getTime() <= now) return 'ended';
  if (seatsTaken >= event.capacity) return 'full';
  return 'open';
}

function presentEvent(event, seatsTakenRaw, includeCreatedAt) {
  const seatsTaken = seatsTakenFor(event, seatsTakenRaw);
  const seatsRemaining = Math.max(0, event.capacity - seatsTaken);
  const view = {
    id: event._id.toString(),
    title: event.title,
    description: event.description,
    date: (event.date instanceof Date ? event.date : new Date(event.date)).toISOString(),
    location: event.location,
    capacity: event.capacity,
    seatsTaken,
    seatsRemaining,
    status: statusFor(event, seatsTaken),
  };
  if (includeCreatedAt && event.createdAt) {
    view.createdAt = (event.createdAt instanceof Date
      ? event.createdAt
      : new Date(event.createdAt)
    ).toISOString();
  }
  return view;
}

async function presentEvents(events, includeCreatedAt) {
  if (!events.length) return [];
  const ids = events.map((event) => event._id);
  const counts = await Registration.aggregate([
    { $match: { eventId: { $in: ids } } },
    { $group: { _id: '$eventId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((row) => [row._id.toString(), row.count]));
  return events.map((event) =>
    presentEvent(event, countMap.get(event._id.toString()) || 0, includeCreatedAt)
  );
}

module.exports = { presentEvent, presentEvents };
