'use strict';

const path = require('path');
const express = require('express');
const requireAdmin = require('../middleware/requireAdmin');

const router = express.Router();
const publicDir = path.join(__dirname, '..', 'public');
const dashboardFile = path.join(publicDir, 'admin', 'dashboard.html');
const loginFile = path.join(publicDir, 'admin', 'login.html');

router.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

router.get('/admin/login.html', (req, res) => {
  if (req.session && req.session.admin === true) return res.redirect(302, '/admin');
  return res.sendFile(loginFile);
});

router.get('/admin', requireAdmin, (req, res) => {
  res.sendFile(dashboardFile);
});

// Defense in depth: any other page under /admin (e.g. dashboard.html) is
// blocked here before express.static can serve it, except the login page.
router.use('/admin', (req, res, next) => {
  if (req.path === '/login.html') return next();
  return requireAdmin(req, res, next);
});

module.exports = router;
