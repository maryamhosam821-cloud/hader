(function () {
  'use strict';

  var H = window.Hader;
  var root = document.getElementById('event-root');
  var params = new URLSearchParams(window.location.search);
  var eventId = params.get('id');

  function renderError(message) {
    root.replaceChildren();
    var card = H.el('section', 'card');
    card.appendChild(H.el('h1', null, 'تعذّر عرض الفعالية'));
    card.appendChild(H.el('p', 'status-box', message));
    var back = H.el('a', 'btn', 'العودة إلى الفعاليات');
    back.href = '/';
    back.style.marginTop = '16px';
    card.appendChild(back);
    root.appendChild(card);
  }

  function metaItem(label, value) {
    var item = H.el('div', 'meta-item');
    item.appendChild(H.el('span', 'meta-label', label));
    item.appendChild(H.el('span', 'meta-value', value));
    return item;
  }

  function buildForm(event) {
    var form = H.el('form', 'stack');
    form.noValidate = true;

    function addField(id, label, type, options) {
      var opts = options || {};
      var field = H.el('div', 'field');
      var labelNode = H.el('label', null, label);
      labelNode.htmlFor = id;
      var input = document.createElement('input');
      input.id = id;
      input.name = id;
      input.type = type;
      input.required = true;
      if (opts.maxLength) input.maxLength = opts.maxLength;
      if (opts.minLength) input.minLength = opts.minLength;
      if (opts.autocomplete) input.autocomplete = opts.autocomplete;
      if (opts.inputMode) input.inputMode = opts.inputMode;
      if (opts.placeholder) input.placeholder = opts.placeholder;
      field.appendChild(labelNode);
      field.appendChild(input);
      form.appendChild(field);
      return input;
    }

    addField('name', 'الاسم الكامل', 'text', {
      maxLength: 80,
      minLength: 2,
      autocomplete: 'name',
      placeholder: 'مثال: نورة العبدالله',
    });
    addField('email', 'البريد الإلكتروني', 'email', {
      maxLength: 254,
      autocomplete: 'email',
      inputMode: 'email',
      placeholder: 'name@example.com',
    });
    addField('phone', 'رقم الهاتف', 'tel', {
      maxLength: 20,
      autocomplete: 'tel',
      inputMode: 'tel',
      placeholder: '05xxxxxxxx',
    });

    var error = H.el('p', 'form-error', '');
    error.hidden = true;
    error.setAttribute('role', 'alert');
    form.appendChild(error);

    var submit = H.el('button', 'btn btn-block', 'تأكيد التسجيل');
    submit.type = 'submit';
    form.appendChild(submit);

    form.addEventListener('submit', async function (evt) {
      evt.preventDefault();
      error.hidden = true;

      var payload = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        phone: form.elements.phone.value.trim(),
      };

      var clientError = H.validateRegistrationInput(payload);
      if (clientError) {
        error.textContent = clientError.message;
        error.hidden = false;
        var field = form.elements[clientError.field];
        if (field) field.focus();
        return;
      }

      submit.disabled = true;
      submit.textContent = 'جارٍ التسجيل…';

      try {
        var result = await H.api('/api/events/' + encodeURIComponent(event.id) + '/registrations', {
          method: 'POST',
          body: payload,
        });

        try {
          window.sessionStorage.setItem(
            'hader_confirmation',
            JSON.stringify({ code: result.code, eventTitle: result.eventTitle })
          );
        } catch (storageError) {
          // The code is also carried in the URL, so storage is optional.
        }

        window.location.href = '/confirmation.html?code=' + encodeURIComponent(result.code);
      } catch (err) {
        error.textContent = H.errorMessage(err);
        error.hidden = false;
        submit.disabled = false;
        submit.textContent = 'تأكيد التسجيل';
        if (err.data && err.data.code === 'EVENT_FULL') {
          submit.textContent = 'اكتمل العدد';
        }
        if (err.data && err.data.code === 'EVENT_ENDED') {
          submit.textContent = 'انتهت الفعالية';
        }
        error.scrollIntoView({ block: 'nearest' });
      }
    });

    return form;
  }

  function render(event) {
    root.replaceChildren();
    var layout = H.el('div', 'event-layout');

    var main = H.el('article', 'card event-main');
    var status = H.statusInfo(event.status);
    main.appendChild(H.el('span', status.className, status.label));
    main.appendChild(H.el('h1', null, event.title));

    var meta = H.el('div', 'meta-grid');
    meta.appendChild(metaItem('التاريخ والوقت', H.formatDate(event.date)));
    meta.appendChild(metaItem('المكان', event.location));
    meta.appendChild(metaItem('السعة الكلية', event.capacity + ' مقعدًا'));
    meta.appendChild(metaItem('المقاعد المتبقية', event.seatsRemaining + ' مقعدًا'));
    main.appendChild(meta);

    main.appendChild(H.el('p', 'description', event.description));

    var panel = H.el('div', 'seats-panel');
    var row = H.el('div', 'seats-row');
    row.appendChild(H.el('span', null, 'المقاعد المحجوزة'));
    row.appendChild(H.el('strong', null, event.seatsTaken + ' من ' + event.capacity));
    panel.appendChild(row);
    var progress = H.el('div', 'progress');
    var fill = H.el('span', 'progress-fill');
    var ratio = event.capacity > 0 ? (event.seatsTaken / event.capacity) * 100 : 100;
    fill.style.width = Math.max(0, Math.min(100, ratio)) + '%';
    if (event.status === 'full') fill.classList.add('is-full');
    if (event.status === 'ended') fill.classList.add('is-ended');
    progress.appendChild(fill);
    panel.appendChild(progress);

    var note = H.el(
      'p',
      'seats-note',
      event.status === 'open'
        ? 'المقاعد المتبقية: ' + event.seatsRemaining
        : event.status === 'full'
          ? 'اكتمل العدد، لا توجد مقاعد متبقية.'
          : 'انتهت الفعالية، لم يعد التسجيل متاحًا.'
    );
    panel.appendChild(note);
    main.appendChild(panel);

    var aside = H.el('aside', 'card register-card');
    aside.appendChild(H.el('h2', null, 'التسجيل في الفعالية'));

    if (event.status === 'open') {
      aside.appendChild(
        H.el('p', 'hint', 'أدخل بياناتك وسنرسل لك رمز تسجيل فوريًا. لا تحتاج إلى إنشاء حساب.')
      );
      aside.appendChild(buildForm(event));
    } else {
      var closed = H.el('div', 'closed-state');
      closed.appendChild(
        H.el(
          'strong',
          null,
          event.status === 'full' ? 'اكتمل العدد' : 'انتهت الفعالية'
        )
      );
      closed.appendChild(
        H.el(
          'p',
          null,
          event.status === 'full'
            ? 'تم حجز كل المقاعد المتاحة لهذه الفعالية.'
            : 'مضى موعد هذه الفعالية، ولم يعد التسجيل متاحًا.'
        )
      );
      aside.appendChild(closed);
    }

    layout.appendChild(main);
    layout.appendChild(aside);
    root.appendChild(layout);
  }

  async function load() {
    if (!eventId) {
      renderError('لم يتم تحديد فعالية. اختر فعالية من الصفحة الرئيسية.');
      return;
    }

    try {
      var event = await H.api('/api/events/' + encodeURIComponent(eventId));
      render(event);
    } catch (err) {
      renderError(
        err.status === 404 ? 'هذه الفعالية غير موجودة أو تم حذفها.' : H.errorMessage(err)
      );
    }
  }

  load();
})();
