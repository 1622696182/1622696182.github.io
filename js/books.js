/**
 * js/books.js —— 图书广场：分类筛选 + 关键词搜索 + 加入书架
 */
(function ($, window) {
  'use strict';

  function render(books) {
    var esc = window.MX.escapeHtml;
    $('#result-count').text('共 ' + books.length + ' 本图书');
    if (!books.length) {
      $('#books-grid').html('<div class="empty-state"><div class="empty-icon">空</div><p>暂无符合条件的图书</p><button type="button" class="btn btn-sm" id="btn-empty-reset">清空筛选</button></div>');
      return;
    }
    $('#books-grid').html(books.map(function (book) {
      return '<article class="book-card">' +
        '<a href="book-detail.html?id=' + encodeURIComponent(book.id) + '">' +
          window.MX.coverHtml(book) +
          '<h3>' + esc(book.title) + '</h3>' +
        '</a>' +
        '<div class="book-meta">' + esc(book.author) + ' · ' + esc(book.publisher) + '</div>' +
        '<div class="book-rating">评分 ' + book.rating.toFixed(1) + ' <span style="font-weight:400;color:#8c837a;">· ' + esc(book.publishedYear) + '</span></div>' +
        '<div style="margin-bottom:8px;">' + (book.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="book-actions">' +
          '<a class="btn btn-plain btn-sm" href="book-detail.html?id=' + encodeURIComponent(book.id) + '">查看详情</a>' +
          '<button type="button" class="btn btn-sm btn-fav" data-book-id="' + esc(book.id) + '">加入书架</button>' +
        '</div>' +
      '</article>';
    }).join(''));
  }

  function load() {
    window.MX_API.getBooks({
      category: $('#filter-category').val(),
      q: $.trim($('#filter-q').val())
    }).then(function (res) {
      render(res.data || []);
    }).catch(function (err) {
      $('#books-grid').html('<div class="empty-state">加载失败：' + window.MX.escapeHtml(err.message) + '</div>');
    });
  }

  $(function () {
    var cat = window.MX.getParam('category');
    var q = window.MX.getParam('q');
    if (cat) $('#filter-category').val(cat);
    if (q) $('#filter-q').val(q);
    $('#side-categories a').each(function () {
      if ($(this).attr('href').indexOf('category=' + cat) > -1) $(this).css('color', '#A63A2E').css('font-weight', '700');
    });
    load();

    $('#btn-filter').on('click', load);
    $('#filter-q').on('keydown', function (e) { if (e.key === 'Enter') load(); });
    $('#filter-category').on('change', load);
    $('#btn-reset').on('click', function () {
      $('#filter-q').val(''); $('#filter-category').val('全部'); load();
    });
    $('#books-grid').on('click', '#btn-empty-reset', function () {
      $('#filter-q').val(''); $('#filter-category').val('全部'); load();
    });
    $('#books-grid').on('click', '.btn-fav', function () {
      window.MX.addFavoriteWithFeedback($(this).data('book-id'));
    });
  });
})(jQuery, window);
