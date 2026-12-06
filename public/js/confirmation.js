(function () {
  'use strict';

  var H = window.Hader;
  var params = new URLSearchParams(window.location.search);
  var code = (params.get('code') || '').trim();
  var card = document.getElementById('confirm-card');
  var emptyCard = document.getElementById('empty-card');
  var codeNode = document.getElementById('confirm-code');
  var titleNode = document.getElementById('confirm-event-title');
  var copyButton = document.getElementById('copy-code');
  var copyStatus = document.getElementById('copy-status');

  var validCode = /^HDR-[A-Z2-9]{6}$/.test(code);

  if (!validCode) {
    emptyCard.hidden = false;
    return;
  }

  var eventTitle = 'الفعالية';
  try {
    var stored = window.sessionStorage.getItem('hader_confirmation');
    if (stored) {
      var parsed = JSON.parse(stored);
      if (parsed && parsed.code === code && typeof parsed.eventTitle === 'string') {
        eventTitle = parsed.eventTitle;
      }
    }
  } catch (err) {
    // Ignore storage errors; the code still displays.
  }

  titleNode.textContent = eventTitle;
  codeNode.textContent = code;
  card.hidden = false;

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    document.body.appendChild(area);
    area.select();
    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (err) {
      copied = false;
    }
    document.body.removeChild(area);
    return copied;
  }

  copyButton.addEventListener('click', async function () {
    var copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        copied = true;
      } else {
        copied = fallbackCopy(code);
      }
    } catch (err) {
      copied = fallbackCopy(code);
    }
    copyStatus.textContent = copied ? 'تم نسخ الرمز.' : 'تعذّر النسخ، حدّد الرمز يدويًا.';
  });
})();
