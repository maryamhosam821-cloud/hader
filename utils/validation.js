'use strict';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s\-()]{7,20}$/;

function text(value) {
  return typeof value === 'string' ? value.trim() : null;
}

function addError(errors, field, message) {
  errors.push({ field, message });
}

function validateDate(value, errors) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    addError(errors, 'date', 'التاريخ مطلوب');
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    addError(errors, 'date', 'التاريخ غير صالح');
    return null;
  }
  const year = date.getUTCFullYear();
  if (year < 2000 || year > 2100) {
    addError(errors, 'date', 'التاريخ غير صالح');
    return null;
  }
  return date;
}

function validateEventInput(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];

  const title = text(input.title);
  if (title === null || title.length === 0) {
    addError(errors, 'title', 'عنوان الفعالية مطلوب');
  } else if (title.length < 3 || title.length > 120) {
    addError(errors, 'title', 'عنوان الفعالية يجب أن يكون بين 3 و120 حرفًا');
  }

  const description = text(input.description);
  if (description === null || description.length === 0) {
    addError(errors, 'description', 'وصف الفعالية مطلوب');
  } else if (description.length < 10 || description.length > 2000) {
    addError(errors, 'description', 'الوصف يجب أن يكون بين 10 و2000 حرف');
  }

  const location = text(input.location);
  if (location === null || location.length === 0) {
    addError(errors, 'location', 'مكان الفعالية مطلوب');
  } else if (location.length < 2 || location.length > 200) {
    addError(errors, 'location', 'المكان يجب أن يكون بين 2 و200 حرف');
  }

  let capacity = null;
  if (typeof input.capacity === 'number') {
    capacity = input.capacity;
  } else if (typeof input.capacity === 'string' && input.capacity.trim() !== '') {
    capacity = Number(input.capacity.trim());
  }
  if (capacity === null || !Number.isSafeInteger(capacity) || capacity < 1 || capacity > 100000) {
    addError(errors, 'capacity', 'السعة يجب أن تكون عددًا صحيحًا بين 1 و100000');
    capacity = null;
  }

  const date = validateDate(input.date, errors);

  return {
    valid: errors.length === 0,
    errors,
    value: { title, description, location, capacity, date },
  };
}

function validateRegistrationInput(body) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];

  const name = text(input.name);
  if (name === null || name.length === 0) {
    addError(errors, 'name', 'الاسم مطلوب');
  } else if (name.length < 2 || name.length > 80) {
    addError(errors, 'name', 'الاسم يجب أن يكون بين 2 و80 حرفًا');
  }

  const rawEmail = text(input.email);
  let email = null;
  if (rawEmail === null || rawEmail.length === 0) {
    addError(errors, 'email', 'البريد الإلكتروني مطلوب');
  } else if (rawEmail.length > 254) {
    addError(errors, 'email', 'البريد الإلكتروني طويل جدًا');
  } else if (!EMAIL_RE.test(rawEmail)) {
    addError(errors, 'email', 'صيغة البريد الإلكتروني غير صحيحة');
  } else {
    email = rawEmail.toLowerCase();
  }

  const phone = text(input.phone);
  if (phone === null || phone.length === 0) {
    addError(errors, 'phone', 'رقم الهاتف مطلوب');
  } else {
    const digits = phone.replace(/\D/g, '');
    if (!PHONE_RE.test(phone) || phone.length > 20 || digits.length < 7 || digits.length > 15) {
      addError(errors, 'phone', 'صيغة رقم الهاتف غير صحيحة');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    value: { name, email, phone },
  };
}

module.exports = {
  validateEventInput,
  validateRegistrationInput,
};
