'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');

// קוראת את .env אם קיים. משתנה שכבר הוגדר בסביבה גובר על הקובץ.
function loadEnvFile(file = path.join(ROOT, '.env')) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}

function readConfig(env = process.env) {
  const port = Number(env.PORT || 8000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`PORT לא תקין: ${env.PORT}`);
  }
  return { port, host: '127.0.0.1' };
}

module.exports = { ROOT, loadEnvFile, readConfig };
