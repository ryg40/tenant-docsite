// Preload of the site server (node --require ./server-guard.cjs server.js).
// Node and Next.js normalize `..` and `%2e%2e` in a URL before the proxy sees it.
// This guard reads the raw request path first: a path with a `.` or `..` segment,
// in plain or encoded form, gets 404 and never reaches Next.js.
'use strict';
const http = require('node:http');

function badPath(rawUrl) {
  let p = String(rawUrl || '').split('?')[0].split('#')[0];
  for (let i = 0; i < 3; i++) {
    let next;
    try {
      next = decodeURIComponent(p);
    } catch {
      return true;
    }
    if (next === p) break;
    p = next;
  }
  if (p.includes('\\') || p.includes('\0')) return true;
  return p.split('/').some((segment) => segment === '.' || segment === '..');
}

const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function guardedEmit(event, request, response) {
  if (event === 'request' && badPath(request.url)) {
    response.writeHead(404, {'Content-Type': 'text/plain'});
    response.end('Not found\n');
    return true;
  }
  return emit.apply(this, arguments);
};
