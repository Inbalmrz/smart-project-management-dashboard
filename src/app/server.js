'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./config');

const HOME_PAGE = path.join(ROOT, 'src', 'web', 'index.html');

function send(res, status, type, body) {
  res.writeHead(status, {
    'Content-Type': `${type}; charset=utf-8`,
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

const sendJson = (res, status, data) => send(res, status, 'application/json', JSON.stringify(data));

// מוגשים רק הנתיבים שמופיעים כאן, ולכן אין גישה לקבצים אחרים במחשב.
const routes = {
  '/': (res) => send(res, 200, 'text/html', fs.readFileSync(HOME_PAGE, 'utf8')),
  '/health': (res) => sendJson(res, 200, { status: 'ok' }),
};

function createServer() {
  return http.createServer((req, res) => {
    const pathname = req.url.split('?')[0];
    const route = Object.hasOwn(routes, pathname) ? routes[pathname] : null;
    if (!route || (req.method !== 'GET' && req.method !== 'HEAD')) {
      return sendJson(res, 404, { error: 'הדף לא נמצא' });
    }
    try {
      route(res);
    } catch (error) {
      console.error(error);
      sendJson(res, 500, { error: 'אירעה שגיאה בשרת' });
    }
  });
}

module.exports = { createServer };
