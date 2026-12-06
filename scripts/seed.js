'use strict';

require('dotenv').config();

const mongoose = require('mongoose');
const Event = require('../models/Event');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is required');
  process.exit(1);
}

function futureDate(days, hour) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const sampleEvents = [
  {
    title: 'ورشة تصميم تجربة المستخدم',
    description:
      'ورشة عملية تبدأ من فهم المستخدم وتحليل رحلته، وتنتهي ببناء نموذج أولي قابل للاختبار باستخدام أدوات بسيطة.',
    date: futureDate(7, 18),
    location: 'مركز الابتكار، الرياض',
    capacity: 30,
  },
  {
    title: 'محاضرة الذكاء الاصطناعي في التعليم',
    description:
      'جلسة حوارية عن الاستخدام المسؤول للذكاء الاصطناعي في الفصول الدراسية، مع أمثلة تطبيقية وتجارب من الميدان.',
    date: futureDate(14, 19),
    location: 'قاعة الملك فيصل، جدة',
    capacity: 80,
  },
  {
    title: 'لقاء المطورين: بناء منتجات عربية',
    description:
      'لقاء مفتوح يجمع المطورين ومنتجي البرمجيات لمناقشة التحديات التقنية في بناء منتجات عربية سريعة ومتاحة للجميع.',
    date: futureDate(30, 20),
    location: 'عبر الإنترنت — Zoom',
    capacity: 120,
  },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('database connected');

  let created = 0;
  for (const sample of sampleEvents) {
    const result = await Event.updateOne(
      { title: sample.title },
      { $setOnInsert: sample },
      { upsert: true }
    );
    if (result.upsertedCount) {
      created += 1;
      console.log(`created: ${sample.title}`);
    } else {
      console.log(`skipped (already exists): ${sample.title}`);
    }
  }

  console.log(`seed finished — ${created} event(s) created`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('seed failed:', err && err.message ? err.message : err);
  try {
    await mongoose.disconnect();
  } catch (_) {
    // ignore disconnect errors
  }
  process.exit(1);
});
