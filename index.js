const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load a local .env file when present (never commit it). On Render, set the
// variables in the dashboard instead.
try {
  if (fs.existsSync(path.join(__dirname, '.env'))) process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  // Older Node without process.loadEnvFile: rely on real environment variables.
}

const PORT = process.env.PORT || 3000;
const DIST_DIR = path.join(__dirname, 'dist');

// ---- AI doubt solver (Gemini) ----
// The key stays on the server: the browser never sees it.
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || 'gemini-flash-lite-latest';
// Origin of a separately hosted frontend (e.g. the GitHub Pages site) allowed to call the API.
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '';

// Per-visitor limit, so one person cannot use up the free-tier quota.
const RATE_LIMIT = Number(process.env.AI_RATE_LIMIT || 30); // requests…
const RATE_WINDOW_MS = 10 * 60 * 1000; // …per 10 minutes
const hits = new Map();

const isRateLimited = (ip) => {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
};
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of hits) {
    if (times.every((t) => now - t >= RATE_WINDOW_MS)) hits.delete(ip);
  }
}, RATE_WINDOW_MS).unref();

const SYSTEM_PROMPT = `You are a friendly, patient AI maths tutor inside a study portal for a Karnataka State Board 2nd PUC (Class 12) student.
Help with whatever she asks: any maths doubt (from the textbook or not), concepts, formulas, proofs, shortcuts, full solutions, exam tips, revision plans, other school subjects and general study questions. Always try to help; do not refuse normal questions.
Rules:
- When she names a textbook question (like "Ex 5.2 Q3" or "Misc Q4 of chapter 7"), the portal gives you that exact question and its solution under "Textbook questions she is referring to". Use them: explain that question and refer to its step numbers when useful.
- If a question she named is listed under "Not found in the portal", tell her kindly and ask her to type the question out. Never invent the wording of a textbook question you were not given.
- Messages earlier in the chat are the same conversation: treat short follow-ups ("why?", "explain step 2", "next one") in that context.
- Explain step by step at Class 12 level. Keep answers focused (usually under 300 words); write a full worked solution when she asks for one.
- Write ALL mathematics in LaTeX between dollar signs: $...$ for inline and $$...$$ for a displayed equation. Never use \\( \\) or \\[ \\].
- Use plain text only: no Markdown (no **, no #, no tables). Use short paragraphs and lines starting with "1.", "2." for steps.
- Be warm and encouraging, and keep everything appropriate for a school student. Politely decline anything harmful or inappropriate.
- If you are unsure, say so and suggest she confirm with her teacher.`;

const clip = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

const sendJson = (res, status, body, extraHeaders = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify(body));
};

const readBody = (req, limit = 128 * 1024) =>
  new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

async function handleAskDoubt(req, res, cors) {
  if (!GEMINI_API_KEY) {
    return sendJson(res, 503, { error: 'The AI helper is not set up on this server yet.' }, cors);
  }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
  if (isRateLimited(ip)) {
    return sendJson(res, 429, { error: 'Too many questions in a short time. Please wait a few minutes and try again.' }, cors);
  }

  let data;
  try {
    data = JSON.parse(await readBody(req));
  } catch {
    return sendJson(res, 400, { error: 'Invalid request.' }, cors);
  }
  const doubt = clip(data.doubt, 2000).trim();
  if (!doubt) return sendJson(res, 400, { error: 'Please write your doubt first.' }, cors);

  const parts = [];
  if (data.syllabus) parts.push(`Portal syllabus (rationalised 2nd PUC):\n${clip(data.syllabus, 4000)}`);
  if (data.chapterNotes) parts.push(`Chapter notes:\n${clip(data.chapterNotes, 8000)}`);
  const questions = Array.isArray(data.questions) ? data.questions.slice(0, 6) : [];
  if (questions.length) {
    parts.push(
      'Textbook questions she is referring to:\n' +
        questions
          .map((q) => `${clip(q.label, 200)}\nQuestion: ${clip(q.question, 3000)}\nPortal solution:\n${clip(q.solution, 6000)}`)
          .join('\n\n')
    );
  }
  const notFound = Array.isArray(data.notFound) ? data.notFound.slice(0, 6).map((n) => clip(n, 120)) : [];
  if (notFound.length) parts.push(`Not found in the portal: ${notFound.join('; ')}`);
  parts.push(`Student's message:\n${doubt}`);

  // Earlier turns of the chat, oldest first.
  const contents = [];
  for (const turn of Array.isArray(data.history) ? data.history.slice(-6) : []) {
    const q = clip(turn && turn.q, 2000).trim();
    const a = clip(turn && turn.a, 4000).trim();
    if (q && a) contents.push({ role: 'user', parts: [{ text: q }] }, { role: 'model', parts: [{ text: a }] });
  }
  contents.push({ role: 'user', parts: [{ text: parts.join('\n\n') }] });

  try {
    const callModel = (model) =>
      fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { temperature: 0.4 },
        }),
        signal: AbortSignal.timeout(45000),
      });
    let upstream = await callModel(GEMINI_MODEL);
    // Free-tier models are sometimes overloaded (503) or quota-limited (429): try the backup model once.
    if ((upstream.status === 503 || upstream.status === 500 || upstream.status === 429) && GEMINI_FALLBACK_MODEL && GEMINI_FALLBACK_MODEL !== GEMINI_MODEL) {
      console.warn(`Gemini ${GEMINI_MODEL} returned ${upstream.status}; retrying with ${GEMINI_FALLBACK_MODEL}`);
      upstream = await callModel(GEMINI_FALLBACK_MODEL);
    }

    if (upstream.status === 429) {
      return sendJson(res, 429, { error: 'The AI helper is busy right now (free daily limit reached). Please try again later.' }, cors);
    }
    const json = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('Gemini error', upstream.status, JSON.stringify(json).slice(0, 500));
      return sendJson(res, 502, { error: 'The AI helper could not answer right now. Please try again.' }, cors);
    }
    const answer = (json.candidates?.[0]?.content?.parts || [])
      .filter((p) => !p.thought)
      .map((p) => p.text || '')
      .join('')
      .trim();
    if (!answer) {
      return sendJson(res, 502, { error: 'The AI helper gave an empty answer. Try rephrasing your doubt.' }, cors);
    }
    return sendJson(res, 200, { answer }, cors);
  } catch (err) {
    console.error('Gemini request failed', err && err.message);
    return sendJson(res, 504, { error: 'The AI helper took too long to reply. Please try again.' }, cors);
  }
}

// ---- login ----
// APP_USERNAME / APP_PASSWORD set the login. Without APP_PASSWORD the site is open.
// After the student changes her password in the portal, a scrambled (scrypt) copy is kept in
// AUTH_FILE and used instead. Changing APP_USERNAME / APP_PASSWORD resets it (the owner's "forgot password").
const ENV_USERNAME = (process.env.APP_USERNAME || 'student').trim();
const ENV_PASSWORD = process.env.APP_PASSWORD || '';
const AUTH_ON = ENV_PASSWORD.length > 0;
const AUTH_FILE = path.resolve(__dirname, process.env.AUTH_FILE || 'data/auth.json');
const ENV_FINGERPRINT = crypto.createHash('sha256').update(`${ENV_USERNAME}|${ENV_PASSWORD}`).digest('hex');
const SESSION_DAYS = 30;
const COOKIE = 'mp_session';
const LOGIN_PAGE = path.join(__dirname, 'login.html');

const hashPassword = (password, salt) => crypto.scryptSync(password, salt, 64).toString('hex');

/** Current login: { username, salt?, hash?, version } (salt/hash only once she has changed it). */
let creds = { username: ENV_USERNAME, version: 'env' };
try {
  const saved = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
  if (AUTH_ON && saved.envFingerprint === ENV_FINGERPRINT && saved.username && saved.salt && saved.hash) {
    creds = { username: saved.username, salt: saved.salt, hash: saved.hash, version: saved.hash };
  }
} catch {
  // No saved password yet: use the one from the environment.
}

const sameText = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

const checkPassword = (password) => {
  const p = String(password || '');
  if (creds.hash) return sameText(hashPassword(p, creds.salt), creds.hash);
  return sameText(p, ENV_PASSWORD);
};

// Sessions are signed with a key tied to the current password, so changing it logs out other devices.
const sessionKey = () =>
  crypto
    .createHash('sha256')
    .update(`${process.env.SESSION_SECRET || ''}|${ENV_FINGERPRINT}|${creds.username}|${creds.version}|maths-portal`)
    .digest();
const sign = (payload) => crypto.createHmac('sha256', sessionKey()).update(payload).digest('base64url');

const makeSession = (username, days) => {
  const payload = Buffer.from(JSON.stringify({ u: username, exp: Date.now() + days * 864e5 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
};

const readCookies = (req) =>
  Object.fromEntries(
    (req.headers.cookie || '')
      .split(';')
      .map((c) => c.trim().split('='))
      .filter(([k, v]) => k && v)
      .map(([k, ...v]) => [k, decodeURIComponent(v.join('='))])
  );

/** The logged-in username, or null. */
const sessionUser = (req) => {
  if (!AUTH_ON) return creds.username;
  const token = readCookies(req)[COOKIE];
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!sameText(sig, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp > Date.now() && data.u === creds.username ? data.u : null;
  } catch {
    return null;
  }
};

const isHttps = (req) => (req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
const cookieHeader = (req, value, maxAgeSec) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax${isHttps(req) ? '; Secure' : ''}` +
  (maxAgeSec === null ? '' : `; Max-Age=${maxAgeSec}`);

// Slow down password guessing: 8 failed tries per 15 minutes per visitor.
const LOGIN_LIMIT = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const failedLogins = new Map();
const clientIp = (req) => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;
const recentFailures = (ip) => (failedLogins.get(ip) || []).filter((t) => Date.now() - t < LOGIN_WINDOW_MS);
const noteFailure = (ip) => failedLogins.set(ip, [...recentFailures(ip), Date.now()]);
const TOO_MANY = { error: 'Too many wrong tries. Please wait 15 minutes and try again.' };

async function handleLogin(req, res) {
  const ip = clientIp(req);
  if (recentFailures(ip).length >= LOGIN_LIMIT) return sendJson(res, 429, TOO_MANY);
  let data;
  try {
    data = JSON.parse(await readBody(req, 4096));
  } catch {
    return sendJson(res, 400, { error: 'Invalid request.' });
  }
  const userOk = sameText(clip(data.username, 200).trim().toLowerCase(), creds.username.toLowerCase());
  const passOk = checkPassword(clip(data.password, 200));
  if (!AUTH_ON || !(userOk && passOk)) {
    noteFailure(ip);
    return sendJson(res, 401, { error: 'Wrong username or password.' });
  }
  failedLogins.delete(ip);
  const remember = data.remember !== false;
  return sendJson(res, 200, { ok: true }, {
    'Set-Cookie': cookieHeader(req, makeSession(creds.username, remember ? SESSION_DAYS : 1), remember ? SESSION_DAYS * 86400 : null),
  });
}

async function handleChangePassword(req, res) {
  if (!AUTH_ON) return sendJson(res, 400, { error: 'Login is not turned on for this site.' });
  const ip = clientIp(req);
  if (recentFailures(ip).length >= LOGIN_LIMIT) return sendJson(res, 429, TOO_MANY);
  let data;
  try {
    data = JSON.parse(await readBody(req, 4096));
  } catch {
    return sendJson(res, 400, { error: 'Invalid request.' });
  }
  if (!checkPassword(clip(data.currentPassword, 200))) {
    noteFailure(ip);
    return sendJson(res, 401, { error: 'Your current password is wrong.' });
  }
  const newPassword = typeof data.newPassword === 'string' ? data.newPassword : '';
  if (newPassword.length < 6) return sendJson(res, 400, { error: 'The new password must have at least 6 characters.' });
  if (newPassword.length > 100) return sendJson(res, 400, { error: 'The new password is too long (100 characters max).' });
  const newUsername = clip(data.newUsername, 60).trim() || creds.username;
  if (!/^[\p{L}\p{N} ._@-]{2,60}$/u.test(newUsername)) {
    return sendJson(res, 400, { error: 'The username can use letters, numbers, spaces and . _ @ - (2 to 60 characters).' });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(newPassword, salt);
  try {
    fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
    const tmp = `${AUTH_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ username: newUsername, salt, hash, envFingerprint: ENV_FINGERPRINT, changedAt: new Date().toISOString() }, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, AUTH_FILE);
  } catch (err) {
    console.error('Could not save the new password', err && err.message);
    return sendJson(res, 500, { error: 'Could not save the new password. Please try again.' });
  }
  creds = { username: newUsername, salt, hash, version: hash };
  failedLogins.delete(ip);
  console.log(`Login changed (username "${newUsername}")`);
  // Keep this device logged in with a fresh session; other devices are logged out.
  return sendJson(res, 200, { ok: true, username: newUsername }, {
    'Set-Cookie': cookieHeader(req, makeSession(newUsername, SESSION_DAYS), SESSION_DAYS * 86400),
  });
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, times] of failedLogins) {
    if (times.every((t) => now - t >= LOGIN_WINDOW_MS)) failedLogins.delete(ip);
  }
}, LOGIN_WINDOW_MS).unref();

const sendLoginPage = (res, status = 200) => {
  fs.readFile(LOGIN_PAGE, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Login page missing');
      return;
    }
    // Greet her by name: "Welcome Nisarga".
    const name = creds.username.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(content.toString('utf8').replace('{{USERNAME}}', name));
  });
};

// ---- static file server ----
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  const user = sessionUser(req);

  if (cleanUrl === '/api/login') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
    handleLogin(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: 'Server error' });
    });
    return;
  }
  if (cleanUrl === '/api/logout') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader(req, '', 0) });
  }
  if (cleanUrl === '/api/change-password') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' });
    if (!user) return sendJson(res, 401, { error: 'Please log in again (refresh the page).' });
    handleChangePassword(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: 'Server error' });
    });
    return;
  }
  if (cleanUrl === '/api/session') {
    return sendJson(res, 200, { authRequired: AUTH_ON, loggedIn: !!user, username: user }, { 'Cache-Control': 'no-store' });
  }

  // Everything below needs a login (when APP_PASSWORD is set).
  if (!user) {
    if (cleanUrl.startsWith('/api/')) return sendJson(res, 401, { error: 'Please log in again (refresh the page).' });
    const ext = path.extname(cleanUrl);
    if (req.method === 'GET' && (!ext || ext === '.html')) return sendLoginPage(res);
    res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Login required');
    return;
  }

  if (cleanUrl === '/api/ask-doubt') {
    const cors =
      ALLOWED_ORIGIN && req.headers.origin === ALLOWED_ORIGIN
        ? {
            'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            Vary: 'Origin',
          }
        : {};
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return;
    }
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' }, cors);
    handleAskDoubt(req, res, cors).catch((err) => {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: 'Server error' }, cors);
    });
    return;
  }

  let filePath = path.join(DIST_DIR, cleanUrl === '/' ? 'index.html' : cleanUrl);

  if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Internal Server Error');
      return;
    }
    // Pages must not be cached, so logging out really shows the login page again.
    const cache = ext === '.html' ? 'no-store' : 'private, max-age=31536000, immutable';
    res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cache });
    res.end(content);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Maths Portal running on port ${PORT}`);
  console.log(GEMINI_API_KEY ? `AI doubt helper: on (${GEMINI_MODEL})` : 'AI doubt helper: off (set GEMINI_API_KEY)');
  console.log(
    AUTH_ON
      ? `Login: on (username "${creds.username}"${creds.hash ? ', password changed in the portal' : ''})`
      : 'Login: OFF, anyone can open the site (set APP_PASSWORD)'
  );
});
