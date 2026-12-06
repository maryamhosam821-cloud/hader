(function () {
  'use strict';

  var H = window.Hader;
  var form = document.getElementById('login-form');
  var password = document.getElementById('password');
  var error = document.getElementById('login-error');
  var submit = document.getElementById('login-submit');

  password.focus();

  form.addEventListener('submit', async function (evt) {
    evt.preventDefault();
    error.hidden = true;

    var value = password.value;
    if (!value) {
      error.textContent = 'أدخل كلمة المرور أولًا';
      error.hidden = false;
      password.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = 'جارٍ تسجيل الدخول…';

    try {
      await H.api('/api/admin/login', {
        method: 'POST',
        body: { password: value },
      });
      window.location.replace('/admin');
    } catch (err) {
      error.textContent =
        err && err.status === 401 ? 'كلمة المرور غير صحيحة' : H.errorMessage(err);
      error.hidden = false;
      submit.disabled = false;
      submit.textContent = 'تسجيل الدخول';
      password.select();
    }
  });
})();
