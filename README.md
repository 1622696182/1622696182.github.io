# 山东招标雷达 · 招标信息聚合平台

《网页设计与制作》课程作业｜学号：2410034206｜姓名：刘艳洁

> 本项目为课程演示作品，公告数据为模拟演示数据，不涉及真实招标公告抓取或推送。

## 一、在线访问

公开链接（GitHub Pages）：<https://1622696182.github.io/>

所有人点开链接即可浏览首页、登录、查看公告详情、关注公告与发表讨论，无需安装或登录 GitHub。

演示账号：`demo` / `123456`（也可在登录页点击「注册新账号」创建自己的账号）。

## 二、技术实现与双模式说明（如实披露）

本项目采用**前后端分离的分层架构**，同一份前端代码支持两种运行模式：

| 模式 | 触发条件 | 数据服务 | 持久化 |
|---|---|---|---|
| **本地 Node REST 模式** | 本地运行 `node backend/server.js` 后访问 `http://localhost:3000` | `server.js` 提供真实 HTTP REST API（零第三方依赖，仅用 Node 内置 `http/fs/path/crypto`） | `backend/data/*.json`，刷新与重启服务后仍在 |
| **GitHub Pages 静态演示模式** | 访问公开链接 `https://1622696182.github.io/` | `js/services/api.js` 探测 `./api/health` 后自动切换浏览器端数据适配层 | 种子数据 `data/bidding.json` + `localStorage`，刷新当前浏览器仍在，换设备/清缓存不保留 |

> GitHub Pages 仅托管静态文件，不执行 Node.js 进程。线上版本运行浏览器端数据适配层，页面顶部常驻「静态演示模式」提示条；如需现场演示真实后端，请在项目目录运行 `node backend/server.js` 并打开 `http://localhost:3000`，可在浏览器开发者工具 Network 面板看到 `/api/*` 的真实 HTTP 请求与 200/201 响应。

前端页面层只调用 `js/services/api.js` 的统一 Promise 接口，不直接操作底层存储。

## 三、模板技术点对照

| 模板要求 | 实现位置 |
|---|---|
| 首页「圣杯」结构（网站名称、Logo、左 16 市筛选、中轮播与公告、右雷达统计、页脚） | `index.html` + `css/style.css` |
| 首页 float 布局、大(1920)/中(1200)/小屏三档自适应 | `css/style.css` 三段 `@media` 注释 + `float` + `clearfix` |
| 登录页仿支付宝两栏式 flex 布局 | `login.html` + `.login-wrap { display: flex }` |
| jQuery 的 `focus()`、`on()` 方法 | `js/login.js`、`js/home.js`、`js/detail.js` 等 |
| 首页轮播图插件 | `js/plugins/jquery.mxSlider.js`（基于 `$.fn` 自研） |
| 弹出窗口插件 | `js/plugins/jquery.mxModal.js`（基于 `$.fn` 自研） |
| 核心代码与设计图样 | 见《网页设计与制作》设计说明书 |

## 四、本地运行

```bash
node -v                    # 需要 Node.js 18+
node backend/server.js     # 启动后打开 http://localhost:3000
```

按 `Ctrl+C` 停止服务。本地模式下数据写入 `backend/data/` 目录，演示账号 `demo / 123456`。

## 五、REST API 清单（本地模式）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/health` | 后端探活，返回 `mode: "node-rest"` |
| GET | `/api/notices` | 公告列表，支持 `?city=` `?type=` `?q=` |
| GET | `/api/notices/:id` | 公告详情 |
| POST | `/api/auth/register` | 注册新账号（`scrypt` 加盐哈希） |
| POST | `/api/auth/login` | 登录并返回会话令牌 |
| DELETE | `/api/auth/logout` | 退出登录 |
| GET / POST / DELETE | `/api/favorites` | 关注列表 / 关注 / 取消关注 |
| GET / POST / DELETE | `/api/comments` | 讨论列表 / 发表 / 删除本人讨论 |

## 六、目录结构

```
├── index.html / login.html / notices.html / notice-detail.html / follows.html
├── css/style.css                    # 全站样式（float 圣杯、三档 @media、flex 登录页）
├── vendor/jquery-3.7.1.min.js       # 本地 jQuery（无外链 CDN）
├── js/plugins/jquery.mxSlider.js    # 自研轮播插件
├── js/plugins/jquery.mxModal.js     # 自研弹窗插件
├── js/services/api.js               # 统一数据服务层（双模式适配）
├── js/services/seed.js              # 静态模式种子数据
├── js/common.js / js/home.js / js/login.js / js/notices.js / js/detail.js / js/follows.js
├── data/bidding.json                # 18 条山东 16 市演示公告数据
├── backend/server.js                # 零依赖 Node.js REST 后端
├── backend/data/*.json              # 本地模式持久化数据
└── screenshots/                     # 设计说明书用截图素材
```
