/**
 * js/detail.js —— 公告详情、关注公告、订阅提醒弹窗与讨论区
 */
(function ($, window) {
  'use strict';

  var currentNotice = null;

  function renderDetail(n) {
    var esc = window.MX.escapeHtml;
    $('#detail-panel').html(
      '<div class="notice-meta" style="margin-bottom:8px;">' +
        '<span class="badge badge-city">' + esc(n.city) + '</span>' +
        '<span class="badge badge-type">' + esc(n.type) + '</span>' +
        window.MX.statusBadge(n.status) +
        '<span>发布时间：' + esc(n.publishDate) + '</span>' +
      '</div>' +
      '<h1 style="font-size:24px;line-height:1.45;margin-bottom:12px;">' + esc(n.title) + '</h1>' +
      '<div class="detail-meta-grid">' +
        '<div><span>项目编号</span><b>' + esc(n.code) + '</b></div>' +
        '<div><span>采购人</span><b>' + esc(n.buyer) + '</b></div>' +
        '<div><span>预算金额</span><b class="text-blue">' + n.budget.toFixed(1) + ' 万元</b></div>' +
        '<div><span>投标截止</span><b>' + esc(n.deadline) + '</b></div>' +
        '<div><span>所属地市</span><b>' + esc(n.city) + '</b></div>' +
        '<div><span>公告类型</span><b>' + esc(n.type) + '</b></div>' +
      '</div>' +
      '<div style="margin-bottom:14px;">' + (n.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<h2 class="panel-title">公告内容</h2>' +
      '<p class="detail-content">' + esc(n.content) + '</p>' +
      '<div class="detail-actions">' +
        '<button type="button" class="btn" id="btn-detail-fav">关注公告</button>' +
        '<button type="button" class="btn btn-teal" id="btn-subscribe">订阅提醒</button>' +
        '<a class="btn btn-plain" href="notices.html">返回公告列表</a>' +
      '</div>'
    );
  }

  function renderCommentForm() {
    var session = window.MX_API.getSession();
    if (!session) {
      $('#comment-form-area').html('<p class="text-muted">登录后可发表讨论。<a class="text-blue" href="login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() + location.search) + '">去登录 →</a></p>');
      return;
    }
    $('#comment-form-area').html(
      '<form id="comment-form">' +
        '<div class="field"><textarea id="comment-content" rows="3" maxlength="200" placeholder="写下你对这条公告的备注或疑问（1-200 字）" style="width:100%;padding:10px;border:1px solid var(--line);border-radius:6px;outline:none;"></textarea>' +
        '<div class="field-error" id="comment-error"></div></div>' +
        '<button type="submit" class="btn btn-sm">发表讨论</button>' +
      '</form>'
    );
  }

  function renderComments(comments) {
    var esc = window.MX.escapeHtml;
    var session = window.MX_API.getSession();
    if (!comments.length) {
      $('#comment-list').html('<div class="empty-state" style="padding:22px;">还没有讨论，来写第一条吧。</div>');
      return;
    }
    $('#comment-list').html(comments.map(function (c) {
      var del = session && session.userId === c.userId
        ? ' <button type="button" class="btn btn-plain btn-sm btn-del-comment" data-id="' + esc(c.id) + '" style="padding:2px 8px;">删除</button>' : '';
      return '<div class="comment-item">' +
        '<div class="comment-head"><span><b>' + esc(c.username) + '</b>　' + window.MX.formatDate(c.createdAt) + '</span><span>' + del + '</span></div>' +
        '<div>' + esc(c.content) + '</div>' +
      '</div>';
    }).join(''));
  }

  function loadComments() {
    window.MX_API.getComments(window.MX.getParam('id')).then(function (res) {
      renderComments(res.data || []);
    }).catch(function () { $('#comment-list').html('<div class="empty-state">讨论加载失败</div>'); });
  }

  $(function () {
    var id = window.MX.getParam('id');
    window.MX_API.getNoticeById(id).then(function (res) {
      currentNotice = res.data;
      renderDetail(currentNotice);
      renderCommentForm();
      loadComments();
    }).catch(function () {
      $('#detail-panel').html('<div class="empty-state"><div class="empty-icon">？</div><p>公告不存在或编号无效</p><a class="btn btn-sm" href="notices.html">返回公告列表</a></div>');
    });

    $('#detail-panel').on('click', '#btn-detail-fav', function () {
      if (currentNotice) window.MX.addFavoriteWithFeedback(currentNotice.id);
    });

    $('#detail-panel').on('click', '#btn-subscribe', function () {
      if (!currentNotice) return;
      $.mxModal.open({
        title: '订阅提醒（演示）',
        content: '已为《' + window.MX.escapeHtml(currentNotice.title.slice(0, 30)) + '…》开启订阅提醒配置。<br>' +
          '课程演示环境不接入真实短信或邮件推送，订阅状态将随关注列表保存在当前浏览器或本地后端。',
        buttons: [
          { text: '关闭' },
          { text: '同时关注公告', primary: true, onClick: function () { window.MX.addFavoriteWithFeedback(currentNotice.id); } }
        ]
      });
    });

    $('#comment-form-area').on('submit', '#comment-form', function (e) {
      e.preventDefault();
      var content = $.trim($('#comment-content').val());
      if (!content) { $('#comment-error').text('请输入讨论内容'); return; }
      window.MX_API.addComment(id, content).then(function () {
        loadComments();
      }).catch(function (err) {
        $('#comment-error').text(err.message || '发表失败');
      });
    });

    $('#comment-list').on('click', '.btn-del-comment', function () {
      var cid = $(this).data('id');
      $.mxModal.open({
        title: '删除讨论', content: '确定要删除这条讨论吗？',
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
