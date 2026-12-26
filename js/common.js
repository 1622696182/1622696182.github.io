/**
 * js/common.js —— 全站公共交互（导航登录态、模式提示条、汉堡菜单、回到顶部）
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
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') +
        ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } catch (e) { return ''; }
  }

  function getParam(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  function renderModeBanner() {
    var isStatic = window.MX_API.isStatic();
    if (isStatic) {
      var banner = $(
        '<div class="mode-banner">静态演示模式：数据保存在当前浏览器（刷新仍在，换设备不保留）。' +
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
        '<a href="bookshelf.html">我的书架</a>' +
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
    renderUserArea();

    // 搜索框回车跳转图书广场
    $('#header-search-form').on('submit', function (e) {
      e.preventDefault();
      var q = $.trim($('#header-search-input').val());
      location.href = 'books.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    });

    // 回到顶部
    var $top = $('<button type="button" class="back-top" title="返回顶部">↑</button>');
    $('body').append($top);
    $(window).on('scroll', function () {
      $top.toggleClass('show', $(window).scrollTop() > 300);
    });
    $top.on('click', function () { $('html, body').animate({ scrollTop: 0 }, 260); });
  }

  function addFavoriteWithFeedback(bookId) {
    var session = window.MX_API.getSession();
    if (!session) {
      $.mxModal.open({
        title: '登录后即可收藏',
        content: '加入书架需要先登录账号。<br>演示账号：<b>demo</b> / <b>123456</b>',
        buttons: [
          { text: '再看看' },
          {
            text: '去登录', primary: true,
            onClick: function () {
              location.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search + (bookId ? '#book-' + bookId : ''));
              return true;
            }
          }
        ]
      });
      return;
    }
    window.MX_API.addFavorite(bookId).then(function (res) {
      if (res.duplicated) {
        $.mxModal.open({ title: '提示', content: '这本书已经在你的书架中了。' });
        return;
      }
      $.mxModal.open({
        title: '加入书架成功',
        content: '已将《' + escapeHtml((window.MX_SEED_BOOKS || []).filter(function (b) { return b.id === bookId; }).map(function (b) { return b.title; })[0] || bookId) + '》加入书架，可前往「我的书架」查看。',
        buttons: [
          { text: '继续浏览' },
          { text: '查看我的书架', primary: true, onClick: function () { location.href = 'bookshelf.html'; return true; } }
        ]
      });
      $(document).trigger('mx:favorite-changed');
    }).catch(function (err) {
      $.mxModal.open({ title: '操作失败', content: escapeHtml(err.message || '收藏失败，请重试') });
    });
  }

  window.MX = {
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    getParam: getParam,
    addFavoriteWithFeedback: addFavoriteWithFeedback,
    coverHtml: function (book, cls) {
      return '<div class="' + (cls || 'book-cover') + '" style="background:' + book.coverGradient + '">' +
        '<span>' + escapeHtml(book.coverSymbol) + '</span>' +
        '<span class="cover-label">' + escapeHtml(book.category) + '</span></div>';
    }
  };

  $(function () {
    window.MX_API.init().then(function () {
      renderModeBanner();
      initNav();
      if (window.console) console.log('[MX_API] mode =', window.MX_API.getMode());
    });
  });
})(jQuery, window);
