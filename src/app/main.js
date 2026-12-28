'use strict';

const { loadEnvFile, readConfig } = require('./config');
const { createServer } = require('./server');

loadEnvFile();
const { host, port } = readConfig();
const server = createServer();

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE'
    ? `הפורט ${port} תפוס. אפשר לבחור פורט אחר ב-.env (PORT).`
    : error.message);
  process.exit(1);
});

server.listen(port, host, () => {
  console.log(`המערכת פועלת: http://${host}:${server.address().port}`);
});
