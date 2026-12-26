/**
 * js/login.js —— 登录页交互
 * 模板技术点：jQuery focus() 聚焦反馈、on() 事件绑定、flex 两栏表单校验
 */
(function ($, window) {
  'use strict';

  function setError(id, msg) { $('#err-' + id).text(msg || ''); }
  function clearErrors() { ['username', 'password', 'code'].forEach(function (k) { setError(k, ''); }); }

  function doLogin(username, password) {
    clearErrors();
    $('#btn-login').prop('disabled', true).text('登录中…');
    window.MX_API.login(username, password).then(function (res) {
      window.MX_API.saveSession(res.data);
      var redirect = window.MX.getParam('redirect');
      if (!redirect || redirect.indexOf('login.html') > -1) redirect = 'index.html';
      if ($('#remember-me').is(':checked')) localStorage.setItem('mx_remember_user', username);
      else localStorage.removeItem('mx_remember_user');
      window.console && console.log('[login] login_success', { username: username });
      location.href = redirect;
    }).catch(function (err) {
      window.console && console.log('[login] login_fail', { reason: err.message });
      setError('password', err.message || '登录失败，请重试');
      $('#btn-login').prop('disabled', false).text('登 录');
    });
  }

  $(function () {
    // 模板硬性技术点：focus() 聚焦输入框并给出视觉反馈
    $('#username').focus();
    var remembered = localStorage.getItem('mx_remember_user');
    if (remembered) $('#username').val(remembered);
    $('input[type="text"], input[type="password"]')
      .on('focus', function () { $(this).closest('.field-input').addClass('is-focused'); })
      .on('blur', function () { $(this).closest('.field-input').removeClass('is-focused'); })
      .on('input', function () { setError($(this).attr('id').replace(/^(username|password|verify-code)$/, function (m) { return m === 'verify-code' ? 'code' : m; }), ''); });

    // 模板硬性技术点：on() 绑定表单提交与校验
    $('#login-form').on('submit', function (e) {
      e.preventDefault();
      var username = $.trim($('#username').val());
      var password = $('#password').val();
      var isCode = $('.login-tabs button.active').data('tab') === 'code';
      if (!username) { setError('username', '请输入账号'); $('#username').focus(); return; }
      if (isCode) {
        var code = $.trim($('#verify-code').val());
        if (code !== '123456') { setError('code', '演示验证码为 123456'); $('#verify-code').focus(); return; }
        doLogin('demo', '123456');
      } else {
        if (!password) { setError('password', '请输入密码'); $('#password').focus(); return; }
        doLogin(username, password);
      }
    });

    $('.login-tabs').on('click', 'button', function () {
      $('.login-tabs button').removeClass('active');
      $(this).addClass('active');
      var isCode = $(this).data('tab') === 'code';
      $('#field-pwd').toggleClass('hidden', isCode);
      $('#field-code').toggleClass('hidden', !isCode);
      clearErrors();
    });

    $('#toggle-pwd').on('click', function () {
      var $pwd = $('#password');
      var show = $pwd.attr('type') === 'password';
      $pwd.attr('type', show ? 'text' : 'password');
      $(this).text(show ? '隐藏' : '显示');
    });

    $('#btn-send-code').on('click', function () {
      $.mxModal.open({ title: '验证码已发送', content: '演示环境固定验证码：<b style="color:#A63A2E;font-size:18px;">123456</b>' });
    });

    $('#link-forgot').on('click', function () {
      $.mxModal.open({ title: '忘记密码', content: '课程演示环境不接入真实邮件服务。<br>请使用预置演示账号 <b>demo / 123456</b> 登录，或点击「注册新账号」创建自己的账号。' });
    });

    $('[data-demo-login]').on('click', function () {
      $('#username').val('demo');
      $('#password').val('123456');
      doLogin('demo', '123456');
    });

    // 注册弹窗（复用 jquery.mxModal 插件，不新增页面）
    $('#btn-register').on('click', function () {
      $.mxModal.open({
        title: '注册新账号',
        content:
          '<div class="field"><label>用户名（3-16 字符）</label><input type="text" id="reg-user" placeholder="请输入用户名"></div>' +
          '<div class="field"><label>密码（至少 6 位）</label><input type="password" id="reg-pwd" placeholder="请输入密码"></div>' +
          '<div class="field"><label>确认密码</label><input type="password" id="reg-pwd2" placeholder="再次输入密码"></div>' +
          '<div id="reg-error" style="color:#A63A2E;font-size:12px;min-height:18px;"></div>',
        buttons: [
          { text: '取消' },
          {
            text: '注册并登录', primary: true,
            onClick: function ($body) {
              var u = $.trim($body.find('#reg-user').val());
              var p = $body.find('#reg-pwd').val();
              var p2 = $body.find('#reg-pwd2').val();
              if (p !== p2) { $body.find('#reg-error').text('两次输入的密码不一致'); return true; }
              window.MX_API.register(u, p).then(function (res) {
                window.MX_API.saveSession(res.data);
                var redirect = window.MX.getParam('redirect') || 'index.html';
                location.href = redirect;
              }).catch(function (err) {
                $body.find('#reg-error').text(err.message || '注册失败');
              });
              return true;
            }
          }
        ]
      });
    });
  });
})(jQuery, window);
