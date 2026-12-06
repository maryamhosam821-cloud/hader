'use strict';

/**
 * Protects every admin route.
 * - API requests receive JSON 401.
 * - Page requests are redirected to the admin login page.
 */
module.exports = function requireAdmin(req, res, next) {
  if (req.session && req.session.admin === true) {
    return next();
  }

  if (req.path.startsWith('/api/') || req.originalUrl.startsWith('/api/')) {
    return res.status(401).json({ error: 'غير مصرّح', code: 'UNAUTHORIZED' });
  }

  return res.redirect(302, '/admin/login.html');
};
