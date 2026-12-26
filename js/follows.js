/**
 * js/follows.js —— 我的关注：关注列表、取消关注确认、空态与登录引导
 */
(function ($, window) {
  'use strict';

  function load() {
    var session = window.MX_API.getSession();
    if (!session) {
      $('#follow-count').text('未登录');
      $('#follow-content').html(
        '<div class="empty-state"><div class="empty-icon">雷</div><p>登录后即可查看和管理关注的招标公告</p>' +
        '<a class="btn btn-sm" href="login.html?redirect=follows.html">去登录</a></div>'
      );
      return;
    }
    Promise.all([window.MX_API.getNotices(), window.MX_API.getFavorites()]).then(function (results) {
      var notices = results[0].data || [];
      var favorites = results[1].data || [];
      $('#follow-count').text('共关注 ' + favorites.length + ' 条');
      if (!favorites.length) {
        $('#follow-content').html(
          '<div class="empty-state"><div class="empty-icon">空</div><p>还没有关注的公告，去招标库挑几条跟踪吧</p>' +
          '<a class="btn btn-sm" href="notices.html">去逛逛</a></div>'
        );
        return;
      }
      var esc = window.MX.escapeHtml;
      $('#follow-content').html('<div class="notice-list">' + favorites.map(function (fav) {
        var n = notices.filter(function (x) { return x.id === fav.noticeId; })[0];
        if (!n) return '';
        return '<article class="notice-item">' +
          '<div class="notice-head"><div>' +
            '<h3><a href="notice-detail.html?id=' + encodeURIComponent(n.id) + '">' + esc(n.title) + '</a></h3>' +
            '<div class="notice-meta">' +
              '<span class="badge badge-city">' + esc(n.city) + '</span>' +
              '<span class="badge badge-type">' + esc(n.type) + '</span>' +
              window.MX.statusBadge(n.status) +
              '<span>预算 <b>' + n.budget.toFixed(1) + ' 万元</b></span>' +
              '<span>关注于 ' + window.MX.formatDate(fav.createdAt) + '</span>' +
            '</div>' +
          '</div></div>' +
          '<p class="notice-summary">' + esc(n.summary) + '</p>' +
          '<div class="notice-foot"><div class="tags">' +
            '<span class="chip">截止 ' + esc(n.deadline) + '</span>' +
            '</div><div class="notice-actions">' +
              '<a class="btn btn-plain btn-sm" href="notice-detail.html?id=' + encodeURIComponent(n.id) + '">查看详情</a>' +
              '<button type="button" class="btn btn-sm btn-remove" data-id="' + esc(n.id) + '">取消关注</button>' +
            '</div></div>' +
        '</article>';
      }).join('') + '</div>');
    }).catch(function (err) {
      $('#follow-content').html('<div class="empty-state">关注列表加载失败：' + window.MX.escapeHtml(err.message) + '</div>');
    });
  }

  $(function () {
    load();
    $('#follow-content').on('click', '.btn-remove', function () {
      var noticeId = $(this).data('id');
      $.mxModal.open({
        title: '取消关注',
        content: '确定将这条公告从关注列表中移除吗？',
        buttons: [
          { text: '取消' },
          { text: '确认移除', primary: true, onClick: function () {
            window.MX_API.removeFavorite(noticeId).then(load).catch(function (err) {
              $.mxModal.open({ title: '操作失败', content: window.MX.escapeHtml(err.message) });
            });
          } }
        ]
      });
    });
  });
})(jQuery, window);
