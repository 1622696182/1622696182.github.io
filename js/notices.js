/**
 * js/notices.js —— 招标公告库：地市筛选 + 类型筛选 + 关键词搜索 + 关注
 */
(function ($, window) {
  'use strict';

  function render(list) {
    var esc = window.MX.escapeHtml;
    $('#result-count').text('共匹配 ' + list.length + ' 条公告');
    if (!list.length) {
      $('#notices-grid').html('<div class="empty-state"><div class="empty-icon">空</div><p>暂无符合条件的公告</p><button type="button" class="btn btn-sm" id="btn-empty-reset">清空筛选</button></div>');
      return;
    }
    $('#notices-grid').html(list.map(function (n) {
      var cls = n.type === '中标公示' ? 'type-win' : (n.type === '变更公告' ? 'type-change' : '');
      return '<article class="notice-item ' + cls + '">' +
        '<div class="notice-head"><div>' +
          '<h3><a href="notice-detail.html?id=' + encodeURIComponent(n.id) + '">' + esc(n.title) + '</a></h3>' +
          '<div class="notice-meta">' +
            '<span class="badge badge-city">' + esc(n.city) + '</span>' +
            '<span class="badge badge-type">' + esc(n.type) + '</span>' +
            window.MX.statusBadge(n.status) +
            '<span>编号 ' + esc(n.code) + '</span>' +
            '<span>预算 <b>' + n.budget.toFixed(1) + ' 万元</b></span>' +
            '<span>截止 ' + esc(n.deadline) + '</span>' +
          '</div>' +
        '</div></div>' +
        '<p class="notice-summary">' + esc(n.summary) + '</p>' +
        '<div class="notice-foot">' +
          '<div class="tags">' + (n.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<div class="notice-actions">' +
            '<a class="btn btn-plain btn-sm" href="notice-detail.html?id=' + encodeURIComponent(n.id) + '">查看详情</a>' +
            '<button type="button" class="btn btn-sm btn-fav" data-id="' + esc(n.id) + '">关注公告</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join(''));
  }

  function load() {
    window.MX_API.getNotices({
      city: $('#filter-city').val(),
      type: $('#filter-type').val(),
      q: $.trim($('#filter-q').val())
    }).then(function (res) {
      render(res.data || []);
    }).catch(function (err) {
      $('#notices-grid').html('<div class="empty-state">加载失败：' + window.MX.escapeHtml(err.message) + '</div>');
    });
  }

  $(function () {
    var city = window.MX.getParam('city');
    var type = window.MX.getParam('type');
    var q = window.MX.getParam('q');
    if (city) $('#filter-city').val(city);
    if (type) $('#filter-type').val(type);
    if (q) $('#filter-q').val(q);
    $('#side-cities a').each(function () {
      if ($(this).attr('href').indexOf('city=' + city) > -1) $(this).addClass('active');
    });
    $('#side-types a').each(function () {
      if ($(this).attr('href').indexOf('type=' + type) > -1) $(this).addClass('active');
    });
    load();

    $('#btn-filter').on('click', load);
    $('#filter-q').on('keydown', function (e) { if (e.key === 'Enter') load(); });
    $('#filter-city').on('change', load);
    $('#filter-type').on('change', load);
    $('#btn-reset').on('click', function () {
      $('#filter-q').val(''); $('#filter-city').val('全部'); $('#filter-type').val('全部'); load();
    });
    $('#notices-grid').on('click', '#btn-empty-reset', function () {
      $('#filter-q').val(''); $('#filter-city').val('全部'); $('#filter-type').val('全部'); load();
    });
    $('#notices-grid').on('click', '.btn-fav', function () {
      window.MX.addFavoriteWithFeedback($(this).data('id'));
    });
  });
})(jQuery, window);
