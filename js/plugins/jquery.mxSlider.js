/**
 * jquery.mxSlider.js —— 基于 jQuery 自研的轮播图插件
 * 用法：$('.slider').mxSlider({ interval: 4000, autoPlay: true });
 * 特性：自动播放、鼠标悬停暂停、左右箭头与指示点切换、平滑淡入淡出
 */
;(function ($) {
  'use strict';

  function MxSlider(element, options) {
    this.$root = $(element);
    this.opts = $.extend({ interval: 4000, autoPlay: true }, options);
    this.$slides = this.$root.find('.slider-slide');
    this.index = 0;
    this.timer = null;
    this.init();
  }

  MxSlider.prototype = {
    init: function () {
      var self = this;
      var count = this.$slides.length;
      if (count < 2) return;

      // 动态生成左右箭头与指示点
      var $arrows = $(
        '<button type="button" class="slider-arrow slider-prev" aria-label="上一张">‹</button>' +
        '<button type="button" class="slider-arrow slider-next" aria-label="下一张">›</button>'
      );
      var $dots = $('<div class="slider-dots"></div>');
      for (var i = 0; i < count; i++) {
        $dots.append('<span data-index="' + i + '" aria-label="第' + (i + 1) + '张"></span>');
      }
      this.$root.append($arrows).append($dots);
      this.$dots = $dots.find('span');

      // 使用 jQuery on() 绑定事件（事件委托到根节点）
      this.$root.on('click.mxSlider', '.slider-prev', function () { self.prev('arrow'); });
      this.$root.on('click.mxSlider', '.slider-next', function () { self.next('arrow'); });
      this.$root.on('click.mxSlider', '.slider-dots span', function () {
        self.go(Number($(this).data('index')), 'dot');
      });
      this.$root.on('mouseenter.mxSlider', function () { self.pause(); });
      this.$root.on('mouseleave.mxSlider', function () { self.play(); });

      this.go(0, 'init');
      if (this.opts.autoPlay) this.play();
    },

    go: function (index, trigger) {
      var count = this.$slides.length;
      this.index = ((index % count) + count) % count;
      this.$slides.removeClass('active').eq(this.index).addClass('active');
      this.$dots.removeClass('active').eq(this.index).addClass('active');
      if (window.console && trigger !== 'init') {
        console.log('[mxSlider] carousel_switch', { slideIndex: this.index, trigger: trigger });
      }
    },

    next: function (trigger) { this.go(this.index + 1, trigger || 'arrow'); },
    prev: function (trigger) { this.go(this.index - 1, trigger || 'arrow'); },
    play: function () {
      var self = this;
      this.pause();
      this.timer = setInterval(function () { self.next('auto'); }, this.opts.interval);
    },
    pause: function () {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
    }
  };

  $.fn.mxSlider = function (options) {
    return this.each(function () {
      if (!$.data(this, 'mxSlider')) {
        $.data(this, 'mxSlider', new MxSlider(this, options));
      }
    });
  };
})(jQuery);
