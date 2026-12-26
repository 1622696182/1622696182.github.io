/**
 * js/common.js —— 全站公共交互（导航登录态、模式提示条、雷达图标、关注反馈）
 * 依赖：jQuery 3.7.1、jquery.mxModal.js、js/services/api.js
 */
(function ($, window) {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    try {
      var d = new Date(iso);
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    } catch (e) { return ''; }
  }

  function getParam(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  function radarLogo(size) {
    var s = size || 46;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
      '<defs><linearGradient id="rdg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#157FE8"/><stop offset="1" stop-color="#00BFA5"/></linearGradient></defs>' +
      '<rect width="64" height="64" rx="14" fill="url(#rdg)"/>' +
      '<path d="M14 36a20 20 0 0 1 36 0" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
      '<path d="M21 40a13 13 0 0 1 22 0" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="32" cy="46" r="4" fill="#fff"/>' +
      '<line x1="32" y1="46" x2="47" y2="21" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>';
  }

  function statusBadge(status) {
    var cls = status === '即将截止' ? 'badge-soon' : (status === '已截止' ? 'badge-end' : 'badge-run');
    return '<span class="badge ' + cls + '">' + escapeHtml(status) + '</span>';
  }

  function renderModeBanner() {
    var isStatic = window.MX_API.isStatic();
    if (isStatic) {
      var banner = $(
        '<div class="mode-banner">静态演示模式：公告数据为课程演示数据，关注与留言保存在当前浏览器（刷新仍在，换设备不保留）。' +
        '如需体验本地 Node.js REST 后端，请在项目目录运行 <b>node backend/server.js</b> 后访问 http://localhost:3000</div>'
      );
      $('body').prepend(banner);
    }
    $('[data-mode-label]').text(isStatic ? '静态演示模式' : 'Node REST 模式');
  }

  function renderUserArea() {
    var session = window.MX_API.getSession();
    var $area = $('#header-user-area');
    if (!$area.length) return;
    if (session) {
      $area.html(
        '<span class="user-chip">' + escapeHtml(session.nickname || session.username) + '</span>' +
        '<a href="follows.html">我的关注</a>' +
        '<button type="button" class="btn btn-plain btn-sm" id="btn-logout">退出</button>'
      );
      $area.on('click', '#btn-logout', function () {
        $.mxModal.open({
          title: '退出登录',
          content: '确定要退出当前账号吗？',
          buttons: [
            { text: '取消' },
            {
              text: '确定退出', primary: true,
              onClick: function () {
                window.MX_API.logout().then(function () { location.href = 'index.html'; });
                return true;
              }
            }
          ]
        });
      });
    } else {
      $area.html('<a href="login.html" class="btn btn-sm">登录</a>');
    }
  }

  function initNav() {
    var page = $('body').data('page') || '';
    $('.nav-bar a[data-nav]').each(function () {
      if ($(this).data('nav') === page) $(this).addClass('active');
    });
    $('.nav-toggle').on('click', function () {
      $('.nav-bar').toggleClass('open');
    });
    $('.brand-logo').html(radarLogo(46));
    renderUserArea();

    $('#header-search-form').on('submit', function (e) {
      e.preventDefault();
      var q = $.trim($('#header-search-input').val());
      location.href = 'notices.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    });

    var $top = $('<button type="button" class="back-top" title="返回顶部">↑</button>');
    $('body').append($top);
    $(window).on('scroll', function () {
      $top.toggleClass('show', $(window).scrollTop() > 300);
    });
    $top.on('click', function () { $('html, body').animate({ scrollTop: 0 }, 260); });
  }

  function addFavoriteWithFeedback(noticeId) {
    var session = window.MX_API.getSession();
    if (!session) {
      $.mxModal.open({
        title: '登录后即可关注',
        content: '关注招标公告并接收订阅提醒需要先登录。<br>演示账号：<b>demo</b> / <b>123456</b>',
        buttons: [
          { text: '再看看' },
          {
            text: '去登录', primary: true,
            onClick: function () {
              location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
              return true;
            }
          }
        ]
      });
      return;
    }
    window.MX_API.addFavorite(noticeId).then(function (res) {
      if (res.duplicated) {
        $.mxModal.open({ title: '提示', content: '这条公告已经在你的关注列表中了。' });
        return;
      }
      var title = (window.MX_SEED_NOTICES || []).filter(function (n) { return n.id === noticeId; }).map(function (n) { return n.title; })[0] || noticeId;
      $.mxModal.open({
        title: '关注成功',
        content: '已将《' + escapeHtml(title) + '》加入关注，可前往「我的关注」查看。',
        buttons: [
          { text: '继续浏览' },
          { text: '查看我的关注', primary: true, onClick: function () { location.href = 'follows.html'; return true; } }
        ]
      });
      $(document).trigger('mx:favorite-changed');
    }).catch(function (err) {
      $.mxModal.open({ title: '操作失败', content: escapeHtml(err.message || '关注失败，请重试') });
    });
  }

  window.MX = {
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    getParam: getParam,
    radarLogo: radarLogo,
    statusBadge: statusBadge,
    addFavoriteWithFeedback: addFavoriteWithFeedback
  };

  $(function () {
    window.MX_API.init().then(function () {
      renderModeBanner();
      initNav();
      if (window.console) console.log('[MX_API] mode =', window.MX_API.getMode());
    });
  });
})(jQuery, window);
