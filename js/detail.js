/**
 * js/detail.js —— 图书详情、弹窗预览、加入书架、轻量书评
 */
(function ($, window) {
  'use strict';

  var currentBook = null;

  function renderDetail(book) {
    var esc = window.MX.escapeHtml;
    $('#detail-panel').html(
      '<div class="detail-wrap clearfix">' +
        '<div style="float:left;margin-right:24px;">' + window.MX.coverHtml(book, 'detail-cover') + '</div>' +
        '<div class="detail-info">' +
          '<h1>' + esc(book.title) + '</h1>' +
          '<div class="detail-meta">' +
            '<span>作者：<b>' + esc(book.author) + '</b></span>' +
            '<span>出版社：' + esc(book.publisher) + '</span>' +
            '<span>分类：' + esc(book.category) + '</span>' +
            '<span>出版年份：' + esc(book.publishedYear) + '</span>' +
          '</div>' +
          '<div class="book-rating" style="font-size:16px;">★ 评分 ' + book.rating.toFixed(1) + '</div>' +
          '<div style="margin:10px 0 14px;">' + (book.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<p class="detail-summary">' + esc(book.summary) + '</p>' +
          '<div class="detail-actions">' +
            '<button type="button" class="btn" id="btn-detail-fav">加入书架</button>' +
            '<button type="button" class="btn btn-plain" id="btn-preview">快速预览</button>' +
            '<a class="btn btn-plain" href="books.html">返回图书广场</a>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    // 图书详情浮层清除浮动
    $('#detail-panel .detail-wrap').append('<div style="clear:both;"></div>');
  }

  function renderCommentForm() {
    var session = window.MX_API.getSession();
    if (!session) {
      $('#comment-form-area').html('<p class="text-muted">登录后可发表书评。<a class="text-cinnabar" href="login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search) + '">去登录 →</a></p>');
      return;
    }
    $('#comment-form-area').html(
      '<form id="comment-form">' +
        '<div class="field"><textarea id="comment-content" rows="3" maxlength="200" placeholder="写下你的阅读感想（1-200 字）" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:6px;outline:none;"></textarea>' +
        '<div class="field-error" id="comment-error"></div></div>' +
        '<button type="submit" class="btn btn-sm">发表书评</button>' +
      '</form>'
    );
  }

  function renderComments(comments) {
    var esc = window.MX.escapeHtml;
    var session = window.MX_API.getSession();
    if (!comments.length) {
      $('#comment-list').html('<div class="empty-state" style="padding:22px;">还没有书评，来写第一条吧。</div>');
      return;
    }
    $('#comment-list').html(comments.map(function (c) {
      var del = session && session.userId === c.userId
        ? ' <button type="button" class="btn btn-plain btn-sm btn-del-comment" data-id="' + esc(c.id) + '" style="padding:2px 8px;">删除</button>' : '';
      return '<div class="comment-item">' +
        '<div class="comment-head"><span><b>' + esc(c.username) + '</b> ' + window.MX.formatDate(c.createdAt) + '</span><span>' + del + '</span></div>' +
        '<div>' + esc(c.content) + '</div>' +
      '</div>';
    }).join(''));
  }

  function loadComments() {
    window.MX_API.getComments(window.MX.getParam('id')).then(function (res) {
      renderComments(res.data || []);
    }).catch(function () { $('#comment-list').html('<div class="empty-state">书评加载失败</div>'); });
  }

  $(function () {
    var id = window.MX.getParam('id');
    window.MX_API.getBookById(id).then(function (res) {
      currentBook = res.data;
      renderDetail(currentBook);
      renderCommentForm();
      loadComments();

      // 登录回跳后自动完成收藏
      if (window.MX.getParam('autoFav') === '1') {
        window.MX.addFavoriteWithFeedback(currentBook.id);
      }
    }).catch(function () {
      $('#detail-panel').html('<div class="empty-state"><div class="empty-icon">？</div><p>图书不存在或编号无效</p><a class="btn btn-sm" href="books.html">返回图书广场</a></div>');
    });

    $('#detail-panel').on('click', '#btn-detail-fav', function () {
      if (currentBook) window.MX.addFavoriteWithFeedback(currentBook.id);
    });

    $('#detail-panel').on('click', '#btn-preview', function () {
      if (!currentBook) return;
      var esc = window.MX.escapeHtml;
      $.mxModal.open({
        title: '快速预览 · ' + esc(currentBook.title),
        content: '<div style="display:flex;gap:16px;align-items:flex-start;">' +
          window.MX.coverHtml(currentBook, 'book-cover') +
          '<div><p><b>作者：</b>' + esc(currentBook.author) + '</p><p><b>出版社：</b>' + esc(currentBook.publisher) + '</p>' +
          '<p><b>评分：</b>' + currentBook.rating.toFixed(1) + '</p><p>' + esc(currentBook.summary) + '</p></div></div>',
        buttons: [{ text: '关闭' }, { text: '加入书架', primary: true, onClick: function () { window.MX.addFavoriteWithFeedback(currentBook.id); } }]
      });
    });

    $('#comment-form-area').on('submit', '#comment-form', function (e) {
      e.preventDefault();
      var content = $.trim($('#comment-content').val());
      if (!content) { $('#comment-error').text('请输入书评内容'); return; }
      window.MX_API.addComment(id, content).then(function () {
        loadComments();
      }).catch(function (err) {
        $('#comment-error').text(err.message || '发表失败');
      });
    });

    $('#comment-list').on('click', '.btn-del-comment', function () {
      var cid = $(this).data('id');
      $.mxModal.open({
        title: '删除书评', content: '确定要删除这条书评吗？',
        buttons: [
          { text: '取消' },
          { text: '确认删除', primary: true, onClick: function () {
            window.MX_API.deleteComment(cid).then(loadComments).catch(function (err) {
              $.mxModal.open({ title: '删除失败', content: window.MX.escapeHtml(err.message) });
            });
          } }
        ]
      });
    });
  });
})(jQuery, window);
