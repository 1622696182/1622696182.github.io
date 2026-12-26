/**
 * js/services/api.js —— 前端统一数据服务层（双模式前后端适配）
 * 本地运行（node backend/server.js）：探测 /api/health 命中，走真实 HTTP REST 接口
 * GitHub Pages 静态托管：自动切换浏览器端数据适配层（localStorage + seed.js 种子）
 * 页面只调用本模块，不直接操作底层存储
 */
(function (window, $) {
  'use strict';

  var STORE = {
    USERS: 'rd_users',
    FAVORITES: 'rd_favorites',
    COMMENTS: 'rd_comments',
    SESSION: 'rd_session'
  };
  var mode = 'static';
  var ready = null;

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function now() { return new Date().toISOString(); }
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }
  function simpleHash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'h_' + (h >>> 0).toString(16);
  }
  function ensureStaticUsers() {
    var users = read(STORE.USERS, null);
    if (!users) {
      users = [{ id: 'u_demo', username: 'demo', nickname: '雷达用户', passwordHash: simpleHash('123456') }];
      write(STORE.USERS, users);
    }
    var comments = read(STORE.COMMENTS, null);
    if (!comments) {
      comments = [
        { id: 'c_seed_1', noticeId: 'n001', userId: 'u_demo', username: '雷达用户', content: '预算与截止时间信息很清楚，先关注一下这条招标公告。', createdAt: now() },
        { id: 'c_seed_2', noticeId: 'n002', userId: 'u_demo', username: '雷达用户', content: '16 市覆盖很全，雷达订阅功能对跟踪项目很实用。', createdAt: now() }
      ];
      write(STORE.COMMENTS, comments);
    }
  }
  function request(method, path, data, timeout) {
    return new Promise(function (resolve, reject) {
      var opts = { method: method, headers: { 'Content-Type': 'application/json' } };
      if (data !== undefined) opts.body = JSON.stringify(data);
      var timer = setTimeout(function () { reject(new Error('请求超时')); }, timeout || 3000);
      fetch(path, opts).then(function (r) {
        clearTimeout(timer);
        return r.json().then(function (json) {
          if (!r.ok) throw new Error(json.error || '请求失败(' + r.status + ')');
          resolve(json);
        });
      }).catch(function (err) { clearTimeout(timer); reject(err); });
    });
  }

  var api = {
    /** 探测后端模式（仅执行一次），超时 1.5s 自动进入静态适配层 */
    init: function () {
      if (ready) return ready;
      ready = new Promise(function (resolve) {
        var isStaticHost = location.protocol === 'file:' || /\.github\.io$/i.test(location.hostname);
        if (isStaticHost) {
          mode = 'static';
          ensureStaticUsers();
          return resolve(mode);
        }
        request('GET', './api/health', undefined, 1500).then(function (res) {
          mode = (res && res.ok && res.mode === 'node-rest') ? 'node-rest' : 'static';
          if (mode === 'static') ensureStaticUsers();
          resolve(mode);
        }).catch(function () {
          mode = 'static';
          ensureStaticUsers();
          resolve(mode);
        });
      });
      return ready;
    },
    getMode: function () { return mode; },
    isStatic: function () { return mode === 'static'; },

    getNotices: function (params) {
      params = params || {};
      return api.init().then(function () {
        if (mode === 'node-rest') {
          var qs = [];
          if (params.city && params.city !== '全部') qs.push('city=' + encodeURIComponent(params.city));
          if (params.type && params.type !== '全部') qs.push('type=' + encodeURIComponent(params.type));
          if (params.q) qs.push('q=' + encodeURIComponent(params.q));
          return request('GET', '/api/notices' + (qs.length ? '?' + qs.join('&') : ''));
        }
        var list = (window.MX_SEED_NOTICES || []).slice();
        if (params.city && params.city !== '全部') {
          list = list.filter(function (b) { return b.city === params.city; });
        }
        if (params.type && params.type !== '全部') {
          list = list.filter(function (b) { return b.type === params.type; });
        }
        if (params.q) {
          var q = String(params.q).trim().toLowerCase();
          list = list.filter(function (b) {
            return [b.title, b.code, b.buyer, b.city, b.type].concat(b.tags || []).join(' ').toLowerCase().indexOf(q) > -1;
          });
        }
        return { data: list, total: list.length, mode: mode };
      });
    },

    getNoticeById: function (id) {
      return api.init().then(function () {
        if (mode === 'node-rest') return request('GET', '/api/notices/' + encodeURIComponent(id));
        var notice = (window.MX_SEED_NOTICES || []).filter(function (n) { return n.id === id; })[0];
        if (!notice) throw new Error('公告不存在');
        return { data: notice };
      });
    },

    register: function (username, password) {
      return api.init().then(function () {
        if (mode === 'node-rest') {
          return request('POST', '/api/auth/register', { username: username, password: password }).then(function (res) {
            return { data: {
              token: res.data.token, userId: res.data.user.id,
              username: res.data.user.username, nickname: res.data.user.nickname
            } };
          });
        }
        var name = String(username || '').trim();
        if (name.length < 3 || name.length > 16) throw new Error('用户名需为 3-16 个字符');
        if (String(password || '').length < 6) throw new Error('密码长度不能少于 6 位');
        var users = read(STORE.USERS, []);
        if (users.some(function (u) { return u.username === name; })) throw new Error('该用户名已存在');
        var user = { id: uid('u'), username: name, nickname: name, passwordHash: simpleHash(password) };
        users.push(user);
        write(STORE.USERS, users);
        var session = { token: uid('t'), userId: user.id, username: user.username, nickname: user.nickname };
        write(STORE.SESSION, session);
        return { data: session };
      });
    },

    login: function (username, password) {
      return api.init().then(function () {
        if (mode === 'node-rest') {
          return request('POST', '/api/auth/login', { username: username, password: password }).then(function (res) {
            return { data: {
              token: res.data.token, userId: res.data.user.id,
              username: res.data.user.username, nickname: res.data.user.nickname
            } };
          });
        }
        var users = read(STORE.USERS, []);
        var user = users.filter(function (u) { return u.username === String(username || '').trim(); })[0];
        if (!user || user.passwordHash !== simpleHash(password || '')) throw new Error('用户名或密码错误');
        var session = { token: uid('t'), userId: user.id, username: user.username, nickname: user.nickname };
        write(STORE.SESSION, session);
        return { data: session };
      });
    },

    logout: function () {
      return api.init().then(function () {
        var s = api.getSession();
        localStorage.removeItem(STORE.SESSION);
        localStorage.removeItem('rd_node_session');
        if (mode === 'node-rest' && s && s.token) {
          return request('DELETE', '/api/auth/logout', { token: s.token }).catch(function () {});
        }
        return {};
      });
    },

    getSession: function () {
      return read(STORE.SESSION, null);
    },

    saveSession: function (session) {
      localStorage.setItem(STORE.SESSION, JSON.stringify(session));
    },

    getFavorites: function () {
      return api.init().then(function () {
        var s = api.getSession();
        if (!s) throw new Error('请先登录');
        if (mode === 'node-rest') return request('GET', '/api/favorites?token=' + encodeURIComponent(s.token));
        var list = read(STORE.FAVORITES, []);
        return { data: list.filter(function (f) { return f.userId === s.userId; }) };
      });
    },

    addFavorite: function (noticeId) {
      return api.init().then(function () {
        var s = api.getSession();
        if (!s) throw new Error('请先登录');
        if (mode === 'node-rest') return request('POST', '/api/favorites', { token: s.token, noticeId: noticeId });
        var list = read(STORE.FAVORITES, []);
        var exist = list.filter(function (f) { return f.userId === s.userId && f.noticeId === noticeId; })[0];
        if (exist) return { data: exist, duplicated: true };
        var item = { id: uid('f'), userId: s.userId, noticeId: noticeId, createdAt: now() };
        list.push(item);
        write(STORE.FAVORITES, list);
        return { data: item };
      });
    },

    removeFavorite: function (noticeId) {
      return api.init().then(function () {
        var s = api.getSession();
        if (!s) throw new Error('请先登录');
        if (mode === 'node-rest') return request('DELETE', '/api/favorites', { token: s.token, noticeId: noticeId });
        var list = read(STORE.FAVORITES, []);
        write(STORE.FAVORITES, list.filter(function (f) { return !(f.userId === s.userId && f.noticeId === noticeId); }));
        return { ok: true };
      });
    },

    getComments: function (noticeId) {
      return api.init().then(function () {
        if (mode === 'node-rest') {
          return request('GET', '/api/comments' + (noticeId ? '?noticeId=' + encodeURIComponent(noticeId) : ''));
        }
        var list = read(STORE.COMMENTS, []);
        if (noticeId) list = list.filter(function (c) { return c.noticeId === noticeId; });
        list.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; });
        return { data: list };
      });
    },

    addComment: function (noticeId, content) {
      return api.init().then(function () {
        var s = api.getSession();
        if (!s) throw new Error('请先登录');
        if (mode === 'node-rest') return request('POST', '/api/comments', { token: s.token, noticeId: noticeId, content: content });
        var text = String(content || '').trim();
        if (text.length < 1 || text.length > 200) throw new Error('留言内容需为 1-200 字');
        var list = read(STORE.COMMENTS, []);
        var item = { id: uid('c'), noticeId: noticeId, userId: s.userId, username: s.username, content: text, createdAt: now() };
        list.push(item);
        write(STORE.COMMENTS, list);
        return { data: item };
      });
    },

    deleteComment: function (id) {
      return api.init().then(function () {
        var s = api.getSession();
        if (!s) throw new Error('请先登录');
        if (mode === 'node-rest') return request('DELETE', '/api/comments', { token: s.token, id: id });
        var list = read(STORE.COMMENTS, []);
        var item = list.filter(function (c) { return c.id === id; })[0];
        if (!item) throw new Error('留言不存在');
        if (item.userId !== s.userId) throw new Error('只能删除自己的留言');
        write(STORE.COMMENTS, list.filter(function (c) { return c.id !== id; }));
        return { ok: true };
      });
    }
  };

  window.MX_API = api;
})(window, jQuery);
