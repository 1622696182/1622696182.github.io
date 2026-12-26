/**
 * 山东招标雷达 · 本地后端服务（零第三方依赖）
 * 运行：node backend/server.js  然后浏览器打开 http://localhost:3000
 * 提供静态文件服务与 REST API，数据持久化于 backend/data/*.json
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const NOTICES_FILE = path.join(ROOT, 'data', 'bidding.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const FAVORITES_FILE = path.join(DATA_DIR, 'favorites.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');
const PORT = Number(process.env.PORT) || 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8'
};

function ensureData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const hash = hashPassword('123456');
  writeJson(USERS_FILE, [
    { id: 'u_demo', username: 'demo', nickname: '雷达用户', passwordHash: hash.salt + ':' + hash.digest, createdAt: now() }
  ]);
  touch(FAVORITES_FILE, []);
  touch(COMMENTS_FILE, [
    { id: 'c_seed_1', noticeId: 'n001', userId: 'u_demo', username: '雷达用户', content: '预算与截止时间信息很清楚，先关注一下这条招标公告。', createdAt: now() },
    { id: 'c_seed_2', noticeId: 'n002', userId: 'u_demo', username: '雷达用户', content: '16 市覆盖很全，雷达订阅功能对跟踪项目很实用。', createdAt: now() }
  ]);
  touch(SESSIONS_FILE, {});
}

function touch(file, initial) {
  if (!fs.existsSync(file)) writeJson(file, initial);
}
function now() {
  return new Date().toISOString();
}
function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return fallback;
  }
}
function writeJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}
function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const d = crypto.scryptSync(String(password), s, 64).toString('hex');
  return { salt: s, digest: d };
}
function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const calc = hashPassword(password, parts[0]);
  return crypto.timingSafeEqual(Buffer.from(calc.digest, 'hex'), Buffer.from(parts[1], 'hex'));
}
function send(res, status, data, isStatic) {
  const body = isStatic ? data : JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': isStatic ? MIME[path.extname(isStatic.path || '')] || 'application/octet-stream' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS'
  });
  res.end(body);
}
function json(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS'
  });
  res.end(JSON.stringify(data));
}
function parseBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 512) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}
function getSession(token) {
  if (!token) return null;
  const sessions = readJson(SESSIONS_FILE, {});
  return sessions[token] || null;
}
function serveStatic(res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const full = path.join(ROOT, rel.replace(/^\/+/, ''));
  // 防止目录穿越
  if (!full.startsWith(ROOT + path.sep) && full !== ROOT) {
    return json(res, 403, { error: 'Forbidden' });
  }
  if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    return json(res, 404, { error: 'Not Found', path: rel });
  }
  const ext = path.extname(full).toLowerCase();
  const buf = fs.readFileSync(full);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache'
  });
  res.end(buf);
}

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') return json(res, 204, {});
  if (p === '/api/health' && method === 'GET') {
    return json(res, 200, { ok: true, mode: 'node-rest', service: 'sd-bidding-radar', time: now() });
  }

  const notices = readJson(NOTICES_FILE, []);

  if (p === '/api/notices' && method === 'GET') {
    let list = notices.slice();
    const city = url.searchParams.get('city');
    const type = url.searchParams.get('type');
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    if (city && city !== '全部') list = list.filter((b) => b.city === city);
    if (type && type !== '全部') list = list.filter((b) => b.type === type);
    if (q) {
      list = list.filter((b) =>
        [b.title, b.code, b.buyer, b.city, b.type].concat(b.tags || []).join(' ').toLowerCase().includes(q)
      );
    }
    return json(res, 200, { data: list, total: list.length, mode: 'node-rest' });
  }

  const noticeMatch = p.match(/^\/api\/notices\/([^/]+)$/);
  if (noticeMatch && method === 'GET') {
    const notice = notices.find((n) => n.id === decodeURIComponent(noticeMatch[1]));
    return notice ? json(res, 200, { data: notice }) : json(res, 404, { error: '公告不存在' });
  }

  const body = (method === 'POST' || method === 'DELETE') ? await parseBody(req) : {};

  if (p === '/api/auth/register' && method === 'POST') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    if (username.length < 3 || username.length > 16) return json(res, 400, { error: '用户名需为 3-16 个字符' });
    if (password.length < 6) return json(res, 400, { error: '密码长度不能少于 6 位' });
    const users = readJson(USERS_FILE, []);
    if (users.some((u) => u.username === username)) return json(res, 409, { error: '该用户名已存在' });
    const h = hashPassword(password);
    const user = { id: 'u_' + crypto.randomBytes(6).toString('hex'), username, nickname: username, passwordHash: h.salt + ':' + h.digest, createdAt: now() };
    users.push(user);
    writeJson(USERS_FILE, users);
    const token = crypto.randomBytes(24).toString('hex');
    const sessions = readJson(SESSIONS_FILE, {});
    sessions[token] = { userId: user.id, username: user.username, createdAt: now() };
    writeJson(SESSIONS_FILE, sessions);
    return json(res, 201, { data: { token, user: { id: user.id, username: user.username, nickname: user.nickname } } });
  }

  if (p === '/api/auth/login' && method === 'POST') {
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const users = readJson(USERS_FILE, []);
    const user = users.find((u) => u.username === username);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return json(res, 401, { error: '用户名或密码错误' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    const sessions = readJson(SESSIONS_FILE, {});
    sessions[token] = { userId: user.id, username: user.username, createdAt: now() };
    writeJson(SESSIONS_FILE, sessions);
    return json(res, 200, { data: { token, user: { id: user.id, username: user.username, nickname: user.nickname } } });
  }

  if (p === '/api/auth/logout' && method === 'DELETE') {
    const t = body.token || url.searchParams.get('token');
    const sessions = readJson(SESSIONS_FILE, {});
    if (t && sessions[t]) { delete sessions[t]; writeJson(SESSIONS_FILE, sessions); }
    return json(res, 200, { ok: true });
  }

  const token = body.token || url.searchParams.get('token');
  const session = getSession(token);

  if (p === '/api/favorites') {
    if (method === 'GET') {
      if (!session) return json(res, 401, { error: '请先登录' });
      const list = readJson(FAVORITES_FILE, []).filter((f) => f.userId === session.userId);
      return json(res, 200, { data: list });
    }
    if (method === 'POST') {
      if (!session) return json(res, 401, { error: '请先登录' });
      const noticeId = String(body.noticeId || '');
      if (!notices.some((n) => n.id === noticeId)) return json(res, 404, { error: '公告不存在' });
      const list = readJson(FAVORITES_FILE, []);
      const exist = list.find((f) => f.userId === session.userId && f.noticeId === noticeId);
      if (exist) return json(res, 200, { data: exist, duplicated: true });
      const item = { id: 'f_' + crypto.randomBytes(6).toString('hex'), userId: session.userId, noticeId, createdAt: now() };
      list.push(item);
      writeJson(FAVORITES_FILE, list);
      return json(res, 201, { data: item });
    }
    if (method === 'DELETE') {
      if (!session) return json(res, 401, { error: '请先登录' });
      const noticeId = String(body.noticeId || url.searchParams.get('noticeId') || '');
      const list = readJson(FAVORITES_FILE, []);
      const next = list.filter((f) => !(f.userId === session.userId && f.noticeId === noticeId));
      writeJson(FAVORITES_FILE, next);
      return json(res, 200, { ok: true, removed: list.length - next.length });
    }
  }

  if (p === '/api/comments') {
    if (method === 'GET') {
      const noticeId = url.searchParams.get('noticeId');
      let list = readJson(COMMENTS_FILE, []);
      if (noticeId) list = list.filter((c) => c.noticeId === noticeId);
      list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      return json(res, 200, { data: list });
    }
    if (method === 'POST') {
      if (!session) return json(res, 401, { error: '请先登录' });
      const content = String(body.content || '').trim();
      const noticeId = String(body.noticeId || '');
      if (content.length < 1 || content.length > 200) return json(res, 400, { error: '留言内容需为 1-200 字' });
      const list = readJson(COMMENTS_FILE, []);
      const item = {
        id: 'c_' + crypto.randomBytes(6).toString('hex'),
        noticeId, userId: session.userId,
        username: session.username, content, createdAt: now()
      };
      list.push(item);
      writeJson(COMMENTS_FILE, list);
      return json(res, 201, { data: item });
    }
    if (method === 'DELETE') {
      if (!session) return json(res, 401, { error: '请先登录' });
      const id = String(body.id || url.searchParams.get('id') || '');
      const list = readJson(COMMENTS_FILE, []);
      const target = list.find((c) => c.id === id);
      if (!target) return json(res, 404, { error: '留言不存在' });
      if (target.userId !== session.userId) return json(res, 403, { error: '只能删除自己的留言' });
      writeJson(COMMENTS_FILE, list.filter((c) => c.id !== id));
      return json(res, 200, { ok: true });
    }
  }

  json(res, 404, { error: '接口不存在', path: p });
}

ensureData();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch((err) => {
      console.error('[API ERROR]', err);
      json(res, 500, { error: '服务器内部错误' });
    });
  } else {
    serveStatic(res, url.pathname);
  }
});

server.listen(PORT, () => {
  console.log('========================================');
  console.log('  山东招标雷达 · 本地后端已启动');
  console.log('  访问地址: http://localhost:' + PORT);
  console.log('  演示账号: demo / 123456');
  console.log('  按 Ctrl+C 停止服务');
  console.log('========================================');
});
