/**
 * jquery.mxModal.js —— 基于 jQuery 自研的弹窗插件
 * 用法：$.mxModal.open({ title:'提示', content:'...', buttons:[{text:'确定', primary:true, onClick:fn}] });
 * 特性：遮罩层、关闭按钮、ESC 键关闭、点击遮罩关闭、打开时锁定 body 滚动
 */
;(function ($) {
  'use strict';

  var $mask = null;
  var onClose = null;

  function close() {
    if (!$mask) return;
    $mask.remove();
    $mask = null;
    $('body').css('overflow', '');
    $(document).off('keydown.mxModal');
    if (typeof onClose === 'function') { var fn = onClose; onClose = null; fn(); }
  }

  function open(options) {
    var opts = $.extend({
      title: '提示',
      content: '',
      buttons: [{ text: '我知道了', primary: true }],
      onClose: null
    }, options || {});

    close();
    onClose = opts.onClose;

    var $box = $('<div class="mx-modal-box" role="dialog" aria-modal="true"></div>');
    var $head = $('<div class="mx-modal-head"></div>')
      .append($('<span></span>').text(opts.title))
      .append('<button type="button" class="mx-modal-close" aria-label="关闭">×</button>');
    var $body = $('<div class="mx-modal-body"></div>').html(opts.content);
    var $foot = $('<div class="mx-modal-foot"></div>');

    $.each(opts.buttons, function (_, btn) {
      var cls = btn.primary ? 'btn' : 'btn btn-plain';
      $foot.append($('<button type="button"></button>').addClass(cls).text(btn.text).data('btn', btn));
    });

    $box.append($head).append($body).append($foot);
    $mask = $('<div class="mx-modal-mask"></div>').append($box);
    $('body').append($mask).css('overflow', 'hidden');

    // 使用 jQuery on() 绑定弹窗交互
    $mask.on('click.mxModal', '.mx-modal-close', close);
    $mask.on('click.mxModal', function (e) { if (e.target === this) close(); });
    $mask.on('click.mxModal', '.mx-modal-foot button', function () {
      var btn = $(this).data('btn');
      var keep = btn && typeof btn.onClick === 'function' ? btn.onClick($body) : false;
      if (!keep) close();
    });
    $(document).on('keydown.mxModal', function (e) { if (e.key === 'Escape') close(); });

    if (window.console) console.log('[mxModal] modal_open', { title: opts.title, trigger: 'api' });
    return { close: close, element: $mask };
  }

  $.mxModal = { open: open, close: close };
  $.fn.mxModal = function (options) {
    return this.each(function () {
      var $self = $(this);
      $self.on('click.mxModal', function (e) {
        e.preventDefault();
        open($.extend({
          title: $self.data('title') || '提示',
          content: $self.data('content') || ''
        }, options || {}));
      });
    });
  };
})(jQuery);
