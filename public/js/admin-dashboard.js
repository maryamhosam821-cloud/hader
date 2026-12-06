(function () {
  'use strict';

  var H = window.Hader;
  var state = {
    events: [],
    editingId: null,
    registrantsEventId: null,
    saving: false,
  };

  var flashEl = document.getElementById('flash');
  var form = document.getElementById('event-form');
  var formTitle = document.getElementById('event-form-title');
  var eventIdInput = document.getElementById('event-id');
  var titleInput = document.getElementById('title');
  var descriptionInput = document.getElementById('description');
  var dateInput = document.getElementById('date');
  var capacityInput = document.getElementById('capacity');
  var locationInput = document.getElementById('location');
  var formError = document.getElementById('form-error');
  var submitBtn = document.getElementById('submit-btn');
  var cancelBtn = document.getElementById('cancel-edit');
  var eventsContainer = document.getElementById('admin-events');
  var eventsCount = document.getElementById('admin-events-count');
  var registrantsSection = document.getElementById('registrants-section');
  var registrantsSubtitle = document.getElementById('registrants-subtitle');
  var registrantsList = document.getElementById('registrants-list');
  var closeRegistrantsBtn = document.getElementById('close-registrants');
  var logoutBtn = document.getElementById('logout-btn');

  function handleAuthError(err) {
    if (err && err.status === 401) {
      window.location.replace('/admin/login.html');
      return true;
    }
    return false;
  }

  function showFormError(message) {
    formError.textContent = message;
    formError.classList.remove('form-success');
    formError.hidden = false;
  }

  function clearFormError() {
    formError.textContent = '';
    formError.classList.remove('form-success');
    formError.hidden = true;
  }

  function resetForm() {
    form.reset();
    state.editingId = null;
    eventIdInput.value = '';
    formTitle.textContent = 'إضافة فعالية';
    submitBtn.textContent = 'إضافة الفعالية';
    cancelBtn.hidden = true;
    clearFormError();
  }

  function startEdit(event) {
    state.editingId = event.id;
    eventIdInput.value = event.id;
    titleInput.value = event.title;
    descriptionInput.value = event.description;
    dateInput.value = H.formatLocalInput(event.date);
    capacityInput.value = event.capacity;
    locationInput.value = event.location;
    formTitle.textContent = 'تعديل الفعالية';
    submitBtn.textContent = 'حفظ التعديلات';
    cancelBtn.hidden = false;
    clearFormError();
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    titleInput.focus({ preventScroll: true });
  }

  function eventCard(event) {
    var card = H.el('article', 'admin-event');

    var head = H.el('div', 'admin-event-head');
    head.appendChild(H.el('h3', null, event.title));
    var status = H.statusInfo(event.status);
    head.appendChild(H.el('span', status.className, status.label));

    var meta = H.el('div', 'admin-event-meta');
    meta.appendChild(H.el('span', null, 'التاريخ: ' + H.formatDate(event.date)));
    meta.appendChild(H.el('span', null, 'المكان: ' + event.location));
    meta.appendChild(
      H.el(
        'span',
        null,
        'المقاعد: ' + event.seatsTaken + ' من ' + event.capacity + ' — المتبقي ' + event.seatsRemaining
      )
    );
    card.appendChild(head);
    card.appendChild(meta);

    var actions = H.el('div', 'admin-event-actions');
    var registrantsBtn = H.el('button', 'btn btn-ghost btn-sm', 'المسجّلون');
    registrantsBtn.type = 'button';
    registrantsBtn.addEventListener('click', function () {
      openRegistrants(event);
    });

    var editBtn = H.el('button', 'btn btn-ghost btn-sm', 'تعديل');
    editBtn.type = 'button';
    editBtn.addEventListener('click', function () {
      startEdit(event);
    });

    var deleteBtn = H.el('button', 'btn btn-danger btn-sm', 'حذف');
    deleteBtn.type = 'button';
    deleteBtn.addEventListener('click', function () {
      deleteEvent(event);
    });

    actions.appendChild(registrantsBtn);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    card.appendChild(actions);
    return card;
  }

  function renderEvents() {
    eventsCount.textContent = state.events.length ? 'عدد الفعاليات: ' + state.events.length : '';
    eventsContainer.replaceChildren();

    if (!state.events.length) {
      eventsContainer.appendChild(
        H.el('div', 'empty-state', 'لا توجد فعاليات بعد. أضف أول فعالية من النموذج.')
      );
      return;
    }

    state.events.forEach(function (event) {
      eventsContainer.appendChild(eventCard(event));
    });
  }

  async function loadEvents() {
    try {
      state.events = await H.api('/api/admin/events');
      if (
        state.editingId &&
        !state.events.some(function (event) {
          return event.id === state.editingId;
        })
      ) {
        resetForm();
      }
      renderEvents();
    } catch (err) {
      if (handleAuthError(err)) return;
      eventsCount.textContent = '';
      eventsContainer.replaceChildren(
        H.el('div', 'empty-state', H.errorMessage(err))
      );
    }
  }

  async function deleteEvent(event) {
    var confirmed = window.confirm(
      'حذف فعالية «' + event.title + '»؟ سيُحذف معها كل المسجّلين المرتبطين بها.'
    );
    if (!confirmed) return;

    try {
      await H.api('/api/admin/events/' + encodeURIComponent(event.id), { method: 'DELETE' });
      H.flash(flashEl, 'تم حذف الفعالية وكل تسجيلاتها.');
      if (state.editingId === event.id) resetForm();
      if (state.registrantsEventId === event.id) closeRegistrants();
      await loadEvents();
    } catch (err) {
      if (handleAuthError(err)) return;
      H.flash(flashEl, H.errorMessage(err), true);
    }
  }

  function registrantCard(registration) {
    var card = H.el('article', 'registrant');

    var top = H.el('div', 'registrant-top');
    top.appendChild(H.el('span', 'registrant-name', registration.name));
    top.appendChild(H.el('span', 'registrant-code', registration.code));

    var line = H.el('div', 'registrant-line');
    line.appendChild(H.el('span', null, 'البريد: ' + registration.email));
    line.appendChild(H.el('span', null, 'الهاتف: ' + registration.phone));

    card.appendChild(top);
    card.appendChild(line);
    if (registration.createdAt) {
      card.appendChild(
        H.el('div', 'registrant-date', 'سجّل في: ' + H.formatDate(registration.createdAt))
      );
    }
    return card;
  }

  function closeRegistrants() {
    state.registrantsEventId = null;
    registrantsSection.hidden = true;
    registrantsList.replaceChildren();
    registrantsSubtitle.textContent = '';
  }

  async function openRegistrants(event) {
    state.registrantsEventId = event.id;
    registrantsSection.hidden = false;
    registrantsSubtitle.textContent = event.title;
    registrantsList.replaceChildren(H.el('div', 'loading', 'جارٍ تحميل المسجّلين…'));
    registrantsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
      var registrations = await H.api(
        '/api/admin/events/' + encodeURIComponent(event.id) + '/registrations'
      );
      if (state.registrantsEventId !== event.id) return;

      registrantsList.replaceChildren();
      registrantsSubtitle.textContent =
        event.title +
        ' — ' +
        (registrations.length ? 'عدد المسجّلين: ' + registrations.length : 'لا يوجد مسجّلون');

      if (!registrations.length) {
        registrantsList.appendChild(
          H.el('div', 'empty-state', 'لا يوجد مسجّلون في هذه الفعالية بعد.')
        );
        return;
      }

      registrations.forEach(function (registration) {
        registrantsList.appendChild(registrantCard(registration));
      });
    } catch (err) {
      if (handleAuthError(err)) return;
      registrantsList.replaceChildren(
        H.el('div', 'empty-state', H.errorMessage(err))
      );
    }
  }

  form.addEventListener('submit', async function (evt) {
    evt.preventDefault();
    if (state.saving) return;
    clearFormError();

    var payload = {
      title: titleInput.value.trim(),
      description: descriptionInput.value.trim(),
      date: dateInput.value,
      location: locationInput.value.trim(),
      capacity: capacityInput.value,
    };

    var clientError = H.validateEventInput(payload);
    if (clientError) {
      showFormError(clientError.message);
      var field = document.getElementById(clientError.field);
      if (field) field.focus();
      return;
    }

    var parsedDate = new Date(dateInput.value);
    payload.date = parsedDate.toISOString();
    payload.capacity = Number(capacityInput.value);

    var isEditing = Boolean(state.editingId);
    var url = isEditing
      ? '/api/admin/events/' + encodeURIComponent(state.editingId)
      : '/api/admin/events';

    state.saving = true;
    submitBtn.disabled = true;
    submitBtn.textContent = isEditing ? 'جارٍ الحفظ…' : 'جارٍ الإضافة…';

    try {
      await H.api(url, { method: isEditing ? 'PUT' : 'POST', body: payload });
      H.flash(flashEl, isEditing ? 'تم حفظ التعديلات بنجاح.' : 'تمت إضافة الفعالية بنجاح.');
      resetForm();
      await loadEvents();
    } catch (err) {
      if (handleAuthError(err)) return;
      showFormError(H.errorMessage(err));
    } finally {
      state.saving = false;
      submitBtn.disabled = false;
      submitBtn.textContent = state.editingId ? 'حفظ التعديلات' : 'إضافة الفعالية';
    }
  });

  cancelBtn.addEventListener('click', resetForm);
  closeRegistrantsBtn.addEventListener('click', closeRegistrants);

  logoutBtn.addEventListener('click', async function () {
    logoutBtn.disabled = true;
    try {
      await H.api('/api/admin/logout', { method: 'POST' });
    } catch (err) {
      // Redirect regardless; the session cookie is cleared server-side when possible.
    }
    window.location.replace('/admin/login.html');
  });

  loadEvents();
})();
