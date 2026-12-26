/**
 * js/bookshelf.js —— 我的书架：收藏列表、移除确认、空态与登录引导
 */
(function ($, window) {
  'use strict';

  function load() {
    var session = window.MX_API.getSession();
    if (!session) {
      $('#shelf-count').text('未登录');
      $('#shelf-content').html(
        '<div class="empty-state"><div class="empty-icon">书</div><p>登录后即可查看和管理你的书架</p>' +
        '<a class="btn btn-sm" href="login.html?redirect=bookshelf.html">去登录</a></div>'
      );
      return;
    }
    Promise.all([window.MX_API.getBooks(), window.MX_API.getFavorites()]).then(function (results) {
      var books = results[0].data || [];
      var favorites = results[1].data || [];
      $('#shelf-count').text('共收藏 ' + favorites.length + ' 本');
      if (!favorites.length) {
        $('#shelf-content').html(
          '<div class="empty-state"><div class="empty-icon">空</div><p>书架还是空的，去挑几本喜欢的书吧</p>' +
          '<a class="btn btn-sm" href="books.html">去逛逛</a></div>'
        );
        return;
      }
      var esc = window.MX.escapeHtml;
      $('#shelf-content').html('<div class="book-grid">' + favorites.map(function (fav) {
        var book = books.filter(function (b) { return b.id === fav.bookId; })[0];
        if (!book) return '';
        return '<article class="book-card">' +
          '<a href="book-detail.html?id=' + encodeURIComponent(book.id) + '">' + window.MX.coverHtml(book) + '<h3>' + esc(book.title) + '</h3></a>' +
          '<div class="book-meta">' + esc(book.author) + ' · ' + esc(book.publisher) + '</div>' +
          '<div class="book-rating">收藏于 ' + window.MX.formatDate(fav.createdAt) + '</div>' +
          '<div class="book-actions">' +
            '<a class="btn btn-plain btn-sm" href="book-detail.html?id=' + encodeURIComponent(book.id) + '">查看详情</a>' +
            '<button type="button" class="btn btn-sm btn-remove" data-book-id="' + esc(book.id) + '">移出书架</button>' +
          '</div>' +
        '</article>';
      }).join('') + '</div>');
    }).catch(function (err) {
      $('#shelf-content').html('<div class="empty-state">书架加载失败：' + window.MX.escapeHtml(err.message) + '</div>');
    });
  }

  $(function () {
    load();
    $('#shelf-content').on('click', '.btn-remove', function () {
      var bookId = $(this).data('book-id');
      $.mxModal.open({
        title: '移出书架',
        content: '确定将这本书从书架中移除吗？',
        buttons: [
          { text: '取消' },
          { text: '确认移除', primary: true, onClick: function () {
            window.MX_API.removeFavorite(bookId).then(load).catch(function (err) {
              $.mxModal.open({ title: '操作失败', content: window.MX.escapeHtml(err.message) });
            });
          } }
        ]
      });
    });
  });
})(jQuery, window);
