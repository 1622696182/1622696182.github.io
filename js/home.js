/**
 * js/home.js —— 首页渲染与交互
 * 使用 jQuery .on() 事件委托、mxSlider 轮播插件、mxModal 弹窗插件
 */
(function ($, window) {
  'use strict';

  function cardHtml(book) {
    var esc = window.MX.escapeHtml;
    return '<article class="book-card" data-book-id="' + esc(book.id) + '">' +
      '<a href="book-detail.html?id=' + encodeURIComponent(book.id) + '">' +
        window.MX.coverHtml(book) +
        '<h3>' + esc(book.title) + '</h3>' +
      '</a>' +
      '<div class="book-meta">' + esc(book.author) + ' · ' + esc(book.publisher) + '</div>' +
      '<div class="book-rating">评分 ' + book.rating.toFixed(1) + '</div>' +
      '<div class="book-actions">' +
        '<a class="btn btn-plain btn-sm" href="book-detail.html?id=' + encodeURIComponent(book.id) + '">查看详情</a>' +
        '<button type="button" class="btn btn-sm btn-fav" data-book-id="' + esc(book.id) + '">加入书架</button>' +
      '</div>' +
    '</article>';
  }

  function renderSlider(books) {
    var esc = window.MX.escapeHtml;
    var slides = books.slice(0, 4).map(function (book) {
      return '<div class="slider-slide" style="background:' + book.coverGradient + '">' +
        '<div class="slider-copy">' +
          '<span class="slider-tag">本周推荐 · ' + esc(book.category) + '</span>' +
          '<h2>' + esc(book.title) + '</h2>' +
          '<p>' + esc(book.author) + '｜' + esc(book.summary.slice(0, 46)) + '…</p>' +
          '<a class="btn btn-sm" href="book-detail.html?id=' + encodeURIComponent(book.id) + '">查看详情 →</a>' +
        '</div>' +
        '<div class="slider-book">' + esc(book.coverSymbol) + '</div>' +
      '</div>';
    }).join('');
    $('#slider-stage').html(slides);
    $('#home-slider').mxSlider({ interval: 4000, autoPlay: true });
  }

  $(function () {
    window.MX_API.getBooks().then(function (res) {
      var books = res.data || [];
      var hot = books.filter(function (b) { return b.isHot; });
      var slides = hot.length >= 4 ? hot : books;
      renderSlider(slides);

      $('#featured-books').html((hot.length >= 4 ? hot.slice(0, 4) : books.slice(0, 4)).map(cardHtml).join(''));
      $('#new-books').html(books.filter(function (b) { return b.isNew; }).slice(0, 4).map(cardHtml).join(''));

      $('#hot-rank').html(books.slice().sort(function (a, b) { return b.rating - a.rating; }).slice(0, 5).map(function (b, i) {
        return '<li><span class="rank-no">' + (i + 1) + '</span><div class="rank-info">' +
          '<a href="book-detail.html?id=' + encodeURIComponent(b.id) + '"><b>' + window.MX.escapeHtml(b.title) + '</b></a>' +
          '<span>' + window.MX.escapeHtml(b.author) + ' · ' + b.rating.toFixed(1) + '</span></div></li>';
      }).join(''));
    }).catch(function (err) {
      $('#featured-books').html('<div class="empty-state">图书加载失败：' + window.MX.escapeHtml(err.message) + '</div>');
    });

    // 事件委托：加入书架按钮
    $('.hc-main').on('click', '.btn-fav', function () {
      window.MX.addFavoriteWithFeedback($(this).data('book-id'));
    });
  });
})(jQuery, window);
