(function () {
  'use strict';

  var dateFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  function formatDate(value) {
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    try {
      return dateFormatter.format(date);
    } catch (err) {
      return date.toLocaleString();
    }
  }

  function formatLocalInput(value) {
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    var pad = function (number) {
      return String(number).padStart(2, '0');
    };
    return (
      date.getFullYear() +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      'T' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function statusInfo(status) {
    if (status === 'full') return { label: 'اكتمل العدد', className: 'badge badge-full' };
    if (status === 'ended') return { label: 'انتهت الفعالية', className: 'badge badge-ended' };
    return { label: 'متاح للتسجيل', className: 'badge badge-open' };
  }

  function errorMessage(err) {
    if (err && typeof err.message === 'string' && err.message) return err.message;
    return 'حدث خطأ غير متوقع، حاول مرة أخرى';
  }

  async function api(path, options) {
    var opts = options || {};
    var headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    var body = opts.body;
    if (body !== undefined && body !== null && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }

    var config = Object.assign({}, opts, {
      method: opts.method || 'GET',
      headers: headers,
      credentials: 'same-origin',
      body: body,
    });

    var response;
    try {
      response = await fetch(path, config);
    } catch (err) {
      var networkError = new Error('تعذّر الاتصال بالخادم، تحقق من اتصالك وحاول مرة أخرى');
      networkError.status = 0;
      throw networkError;
    }

    var data = null;
    var contentType = response.headers.get('content-type') || '';
    if (contentType.indexOf('application/json') !== -1) {
      try {
        data = await response.json();
      } catch (err) {
        data = null;
      }
    }

    if (!response.ok) {
      var message = data && data.error ? data.error : 'تعذّر إتمام الطلب';
      var requestError = new Error(message);
      requestError.status = response.status;
      requestError.data = data;
      throw requestError;
    }

    return data;
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\+?[\d\s\-()]{7,20}$/;

  function validateRegistrationInput(values) {
    var name = (values.name || '').trim();
    if (!name) return { field: 'name', message: 'الاسم مطلوب' };
    if (name.length < 2 || name.length > 80) {
      return { field: 'name', message: 'الاسم يجب أن يكون بين 2 و80 حرفًا' };
    }

    var email = (values.email || '').trim();
    if (!email) return { field: 'email', message: 'البريد الإلكتروني مطلوب' };
    if (email.length > 254) return { field: 'email', message: 'البريد الإلكتروني طويل جدًا' };
    if (!EMAIL_RE.test(email)) {
      return { field: 'email', message: 'صيغة البريد الإلكتروني غير صحيحة' };
    }

    var phone = (values.phone || '').trim();
    if (!phone) return { field: 'phone', message: 'رقم الهاتف مطلوب' };
    var digits = phone.replace(/\D/g, '');
    if (!PHONE_RE.test(phone) || phone.length > 20 || digits.length < 7 || digits.length > 15) {
      return { field: 'phone', message: 'صيغة رقم الهاتف غير صحيحة' };
    }

    return null;
  }

  function validateEventInput(values) {
    var title = (values.title || '').trim();
    if (!title) return { field: 'title', message: 'عنوان الفعالية مطلوب' };
    if (title.length < 3 || title.length > 120) {
      return { field: 'title', message: 'عنوان الفعالية يجب أن يكون بين 3 و120 حرفًا' };
    }

    var description = (values.description || '').trim();
    if (!description) return { field: 'description', message: 'وصف الفعالية مطلوب' };
    if (description.length < 10 || description.length > 2000) {
      return { field: 'description', message: 'الوصف يجب أن يكون بين 10 و2000 حرف' };
    }

    var location = (values.location || '').trim();
    if (!location) return { field: 'location', message: 'مكان الفعالية مطلوب' };
    if (location.length < 2 || location.length > 200) {
      return { field: 'location', message: 'المكان يجب أن يكون بين 2 و200 حرف' };
    }

    var capacity = Number(values.capacity);
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 100000) {
      return { field: 'capacity', message: 'السعة يجب أن تكون عددًا صحيحًا بين 1 و100000' };
    }

    if (!values.date) return { field: 'date', message: 'التاريخ مطلوب' };
    var date = new Date(values.date);
    if (Number.isNaN(date.getTime())) {
      return { field: 'date', message: 'التاريخ غير صالح' };
    }
    var year = date.getFullYear();
    if (year < 2000 || year > 2100) {
      return { field: 'date', message: 'التاريخ غير صالح' };
    }

    return null;
  }

  function flash(element, message, isError) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('is-error', Boolean(isError));
    element.hidden = false;
    window.clearTimeout(element._haderTimer);
    element._haderTimer = window.setTimeout(function () {
      element.hidden = true;
    }, 6000);
  }

  window.Hader = {
    api: api,
    el: el,
    errorMessage: errorMessage,
    flash: flash,
    formatDate: formatDate,
    formatLocalInput: formatLocalInput,
    statusInfo: statusInfo,
    validateEventInput: validateEventInput,
    validateRegistrationInput: validateRegistrationInput,
  };
})();
