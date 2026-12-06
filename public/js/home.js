(function () {
  'use strict';

  var H = window.Hader;
  var grid = document.getElementById('events-grid');
  var count = document.getElementById('events-count');

  function renderCard(event) {
    var card = H.el('article', 'event-card');

    var top = H.el('div', 'card-topline');
    top.appendChild(H.el('span', 'event-date', 'فعالية قادمة'));
    var status = H.statusInfo(event.status);
    top.appendChild(H.el('span', status.className, status.label));

    var title = H.el('h3', null, event.title);

    var meta = H.el('ul', 'meta-list');
    var dateItem = H.el('li');
    dateItem.appendChild(H.el('span', 'meta-key', 'التاريخ:'));
    dateItem.appendChild(H.el('span', 'meta-value', H.formatDate(event.date)));
    var locationItem = H.el('li');
    locationItem.appendChild(H.el('span', 'meta-key', 'المكان:'));
    locationItem.appendChild(H.el('span', 'meta-value', event.location));
    meta.appendChild(dateItem);
    meta.appendChild(locationItem);

    var seats = H.el('div', 'seats');
    var seatsRow = H.el('div', 'seats-row');
    seatsRow.appendChild(H.el('span', null, 'المقاعد المتبقية'));
    var seatsStrong = H.el('strong', null, event.seatsRemaining + ' من ' + event.capacity);
    seatsRow.appendChild(seatsStrong);
    var progress = H.el('div', 'progress');
    var fill = H.el('span', 'progress-fill');
    var ratio = event.capacity > 0 ? (event.seatsTaken / event.capacity) * 100 : 100;
    fill.style.width = Math.max(0, Math.min(100, ratio)) + '%';
    if (event.status === 'full') fill.classList.add('is-full');
    progress.appendChild(fill);
    seats.appendChild(seatsRow);
    seats.appendChild(progress);

    var link = H.el('a', 'card-link');
    link.href = '/event.html?id=' + encodeURIComponent(event.id);
    link.appendChild(H.el('span', null, event.status === 'open' ? 'التفاصيل والتسجيل' : 'عرض التفاصيل'));
    link.appendChild(H.el('span', 'arrow', '←'));

    card.appendChild(top);
    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(seats);
    card.appendChild(link);
    return card;
  }

  async function load() {
    try {
      var events = await H.api('/api/events');
      grid.replaceChildren();
      count.textContent = events.length ? 'عدد الفعاليات: ' + events.length : '';

      if (!events.length) {
        var empty = H.el('div', 'empty-state');
        empty.appendChild(H.el('p', null, 'لا توجد فعاليات قادمة حاليًا.'));
        empty.appendChild(H.el('p', null, 'تابعنا قريبًا، نضيف فعاليات جديدة باستمرار.'));
        grid.appendChild(empty);
        return;
      }

      events.forEach(function (event) {
        grid.appendChild(renderCard(event));
      });
    } catch (err) {
      grid.replaceChildren();
      count.textContent = '';
      var box = H.el('div', 'empty-state');
      box.appendChild(H.el('p', null, H.errorMessage(err)));
      var retry = H.el('button', 'btn btn-sm', 'إعادة المحاولة');
      retry.type = 'button';
      retry.addEventListener('click', load);
      box.appendChild(retry);
      grid.appendChild(box);
    }
  }

  load();
})();
