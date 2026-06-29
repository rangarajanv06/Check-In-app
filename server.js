/**
 * Check-In App — Pure Node.js server (no npm install needed)
 * Run: node server.js
 * Open: http://localhost:3000
 */

const http = require('http');
const fs   = require('fs');
const path = require('path');
const url  = require('url');

const PORT    = 3000;
const ROOT    = __dirname;

// ─── MIME types ────────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png':  'image/png',
  '.ico':  'image/x-icon',
  '.json': 'application/json',
};

// ─── Visitor Database ──────────────────────────────────────────────────────────
const VISITORS = {
  "7406171517": {
    name: "Ranga Rajan", phone: "7406171517",
    app: "Rapido", purpose: "Delivery",
    lastVisit: "29/06/26", lastFlat: "105",
    avatar: "https://randomuser.me/api/portraits/men/32.jpg"
  },
  "9876543210": {
    name: "Arjun Kumar", phone: "9876543210",
    app: "Swiggy", purpose: "Food Delivery",
    lastVisit: "28/06/26", lastFlat: "302",
    avatar: "https://randomuser.me/api/portraits/men/45.jpg"
  },
  "8123456789": {
    name: "Priya Mehta", phone: "8123456789",
    app: "Amazon", purpose: "Parcel Delivery",
    lastVisit: "27/06/26", lastFlat: "501",
    avatar: "https://randomuser.me/api/portraits/women/44.jpg"
  },
  "9000000000": {
    name: "Ramesh Das", phone: "9000000000",
    app: "Zomato", purpose: "Food Delivery",
    lastVisit: "26/06/26", lastFlat: "204",
    avatar: "https://randomuser.me/api/portraits/men/67.jpg"
  }
};

const checkInLog = [];

function todayDate() {
  const d  = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(2);
  return `${dd}/${mm}/${yy}`;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext  = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime });
    res.end(data);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

// ─── Request handler ───────────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  const parsed   = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const method   = req.method.toUpperCase();

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type' });
    res.end();
    return;
  }

  // ── API: GET /api/visitor/:phone ──
  const visitorMatch = pathname.match(/^\/api\/visitor\/(\d+)$/);
  if (method === 'GET' && visitorMatch) {
    const phone   = visitorMatch[1];
    const visitor = VISITORS[phone];
    if (visitor) {
      return sendJSON(res, 200, { success: true, found: true, data: visitor });
    }
    return sendJSON(res, 200, {
      success: true, found: false,
      data: {
        name: "Unknown Visitor", phone,
        app: "—", purpose: "Delivery",
        lastVisit: todayDate(), lastFlat: "—",
        avatar: `https://ui-avatars.com/api/?name=Visitor&background=2E3A8C&color=fff&size=200`
      }
    });
  }

  // ── API: POST /api/checkin ──
  if (method === 'POST' && pathname === '/api/checkin') {
    const body       = await readBody(req);
    const { phone, flatNumber } = body;
    if (!phone || !flatNumber) {
      return sendJSON(res, 400, { success: false, message: 'phone and flatNumber are required.' });
    }
    const visitor = VISITORS[phone];
    const record  = {
      id: checkInLog.length + 1,
      name:      visitor ? visitor.name    : 'Unknown',
      phone, flatNumber,
      app:       visitor ? visitor.app     : '—',
      purpose:   visitor ? visitor.purpose : 'Delivery',
      checkedInAt: new Date().toISOString()
    };
    checkInLog.push(record);
    if (visitor) { visitor.lastFlat = flatNumber; visitor.lastVisit = todayDate(); }
    console.log(`✅  ${record.name} (${phone}) → Flat ${flatNumber}`);
    return sendJSON(res, 200, { success: true, message: 'Check-in recorded', record });
  }

  // ── API: GET /api/logs ──
  if (method === 'GET' && pathname === '/api/logs') {
    return sendJSON(res, 200, { success: true, total: checkInLog.length, logs: checkInLog });
  }

  // ── Static files ──
  let filePath = path.join(ROOT, pathname === '/' ? 'index.html' : pathname);
  // Prevent directory traversal
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // Fallback to index.html
      sendFile(res, path.join(ROOT, 'index.html'));
    } else {
      sendFile(res, filePath);
    }
  });
});

// ─── Start ─────────────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log('');
  console.log('  ✅  Check-In App is running!');
  console.log(`  🌐  Open: http://localhost:${PORT}`);
  console.log(`  📋  Logs: http://localhost:${PORT}/api/logs`);
  console.log('');
  console.log('  Test numbers:');
  console.log('    7406171517  →  Ranga Rajan  (Rapido)');
  console.log('    9876543210  →  Arjun Kumar  (Swiggy)');
  console.log('    8123456789  →  Priya Mehta  (Amazon)');
  console.log('    9000000000  →  Ramesh Das   (Zomato)');
  console.log('');
});
