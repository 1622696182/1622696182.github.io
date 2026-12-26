/**
 * js/home.js —— 首页渲染与交互
 * 使用 jQuery .on() 事件委托、mxSlider 轮播插件、mxModal 弹窗插件
 */
(function ($, window) {
  'use strict';

  function badgeClass(type) {
    return type === '中标公示' ? 'type-win' : (type === '变更公告' ? 'type-change' : '');
  }

  function noticeCard(n) {
    var esc = window.MX.escapeHtml;
    return '<article class="notice-item ' + badgeClass(n.type) + '">' +
      '<div class="notice-head"><div>' +
        '<h3><a href="notice-detail.html?id=' + encodeURIComponent(n.id) + '">' + esc(n.title) + '</a></h3>' +
        '<div class="notice-meta">' +
          '<span class="badge badge-city">' + esc(n.city) + '</span>' +
          '<span class="badge badge-type">' + esc(n.type) + '</span>' +
          window.MX.statusBadge(n.status) +
          '<span>预算 <b>' + n.budget.toFixed(1) + ' 万元</b></span>' +
          '<span>截止 ' + esc(n.deadline) + '</span>' +
        '</div>' +
      '</div></div>' +
      '<p class="notice-summary">' + esc(n.summary) + '</p>' +
      '<div class="notice-foot">' +
        '<div class="tags">' + (n.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="notice-actions">' +
          '<button type="button" class="btn btn-plain btn-sm btn-preview" data-id="' + esc(n.id) + '">快速预览</button>' +
          '<button type="button" class="btn btn-sm btn-fav" data-id="' + esc(n.id) + '">关注公告</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderSlider(list) {
    var esc = window.MX.escapeHtml;
    var bgs = [
      'linear-gradient(120deg,#0F5FB8,#00A896)',
      'linear-gradient(120deg,#1266C9,#0BB8A0)',
      'linear-gradient(120deg,#0E4E96,#00BFA5)',
      'linear-gradient(120deg,#1769C2,#17B89B)'
    ];
    var slides = list.slice(0, 4).map(function (n, i) {
      return '<div class="slider-slide" style="background:' + bgs[i % bgs.length] + '">' +
        '<div class="slider-copy">' +
          '<span class="slider-tag">重点雷达 · ' + esc(n.city) + ' · ' + esc(n.type) + '</span>' +
          '<h2>' + esc(n.title) + '</h2>' +
          '<p>预算 ' + n.budget.toFixed(1) + ' 万元　|　截止 ' + esc(n.deadline) + '　|　' + esc(n.buyer) + '</p>' +
          '<a class="btn btn-sm" href="notice-detail.html?id=' + encodeURIComponent(n.id) + '">查看详情 →</a>' +
        '</div>' +
        '<div class="slider-radar"><span class="radar-dot"></span></div>' +
      '</div>';
    }).join('');
    $('#slider-stage').html(slides);
    $('#home-slider').mxSlider({ interval: 4000, autoPlay: true });
  }

  function previewModal(n) {
    var esc = window.MX.escapeHtml;
    $.mxModal.open({
      title: '公告快速预览 · ' + esc(n.city),
      content: '<p><b>' + esc(n.title) + '</b></p>' +
        '<p>项目编号：' + esc(n.code) + '　|　类型：' + esc(n.type) + '</p>' +
        '<p>采购人：' + esc(n.buyer) + '　|　预算：' + n.budget.toFixed(1) + ' 万元</p>' +
        '<p>发布时间：' + esc(n.publishDate) + '　|　截止时间：' + esc(n.deadline) + '</p>' +
        '<p style="margin-bottom:0;">' + esc(n.summary) + '</p>',
      buttons: [
        { text: '关闭' },
        { text: '查看详情', primary: true, onClick: function () { location.href = 'notice-detail.html?id=' + encodeURIComponent(n.id); return true; } }
      ]
    });
  }

  $(function () {
    window.MX_API.getNotices().then(function (res) {
      var list = res.data || [];
      renderSlider(list.filter(function (n) { return n.isHot; }));
      var latest = list.slice().sort(function (a, b) { return a.publishDate < b.publishDate ? 1 : -1; }).slice(0, 6);
      $('#latest-notices').html(latest.map(noticeCard).join(''));
      $('#soon-notices').html(list.filter(function (n) { return n.status === '即将截止'; }).map(noticeCard).join('') ||
        '<div class="empty-state" style="padding:20px;">当前没有即将截止的公告</div>');

      $('#stat-total').text(list.length);
      $('#stat-new').text(list.filter(function (n) { return n.isNew; }).length);
      $('#stat-budget').text(list.reduce(function (s, n) { return s + n.budget; }, 0).toFixed(0));
    }).catch(function (err) {
      $('#latest-notices').html('<div class="empty-state">公告加载失败：' + window.MX.escapeHtml(err.message) + '</div>');
    });

    $('.hc-main').on('click', '.btn-fav', function () {
      window.MX.addFavoriteWithFeedback($(this).data('id'));
    });
    $('.hc-main').on('click', '.btn-preview', function () {
      var id = $(this).data('id');
      window.MX_API.getNoticeById(id).then(function (res) { previewModal(res.data); });
    });
  });
})(jQuery, window);
