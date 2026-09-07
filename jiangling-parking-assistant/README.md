# 江铃汽车泊车法规小助手

一个仿 ChatGPT / Claude / Gemini 风格的白色主题聊天前端，调用你在 Dify 上搭建的
「泊车法规助手」应用（后端服务 API），并带有江铃汽车（JMC）的品牌元素。

纯静态前端（`index.html` / `style.css` / `app.js`，无需构建工具）+ 两个 Vercel Edge
Function（`api/chat.js`、`api/messages.js`）组成，Function 负责把 Dify 的密钥留在
服务端、把流式回复转发给浏览器。

## 目录结构

```
jiangling-parking-assistant/
├── index.html        页面结构
├── style.css          白色主题样式
├── app.js             聊天逻辑（流式渲染、历史会话、Markdown 简易渲染）
├── logo.svg           江铃风格 Logo（占位，可替换为官方 VI 文件）
├── api/
│   ├── chat.js         POST /api/chat      -> 转发到 Dify /chat-messages（流式）
│   └── messages.js      GET  /api/messages  -> 转发到 Dify /messages（历史记录）
├── vercel.json
└── .env.example
```

## ⚠️ 关于 API 密钥的安全提醒

Dify「后端服务 API」页面给出的 `app-...` 密钥是**服务端密钥**，拥有调用你的应用
（消耗你的额度、读取知识库）的完整权限。**不能**直接写在浏览器可见的前端代码里，
否则任何打开这个网页、查看源码或抓包的人都能拿到并盗用这个密钥。

因此这里的实现把密钥放在服务端环境变量 `DIFY_API_KEY` 中，浏览器只请求同源的
`/api/chat`、`/api/messages`，由 Vercel Edge Function 代为携带密钥调用 Dify、并把
结果流式转发回来——密钥全程不会出现在前端代码或浏览器网络面板里。

如果你只是想快速验证效果、暂时不方便部署后端，也可以用 Dify 自带的公开「Web 应用
URL」（截图里的 `https://udify.app/chat/xxxx`）分享给同事，那个链接本身不需要暴露
密钥；但要用这里定制的江铃品牌界面，请按下面的步骤部署。

## 部署到 Vercel（推荐，2 分钟）

1. 在 Vercel 新建一个 Project，Root Directory 选择 `jiangling-parking-assistant`
   （这个子目录独立部署，不影响仓库里原有的 prompt-optimizer 项目）。
2. 在 Project 的 Environment Variables 中添加：
   - `DIFY_API_KEY` = 你的 Dify 应用密钥（在 Dify「访问 API」→「API 密钥」中创建/查看）
   - （可选）`DIFY_API_BASE` = 如果是私有部署的 Dify，填你自己的 API 地址，默认
     `https://api.dify.ai/v1`
3. 部署完成后，打开分配到的域名即可使用。

## 本地预览

```bash
cd jiangling-parking-assistant
npm i -g vercel   # 如果本机还没有
vercel dev
```

`vercel dev` 会同时启动静态页面和 `api/` 下的 Edge Function，并读取本目录下的
`.env`（可以复制 `.env.example` 为 `.env` 并填入真实密钥，注意不要提交 `.env`）。

如果不用 Vercel，也可以自己写一个几行的 Node/Express 反向代理实现同样的两个接口
（`POST /api/chat` 透传流式响应、`GET /api/messages` 透传历史记录），把
`index.html`/`style.css`/`app.js` 用任意静态服务器托管即可，原理不变。

## 功能

- 白色主题，仿 ChatGPT / Claude / Gemini 的三栏聊天布局（侧边栏 + 消息区 + 输入框）
- 流式打字机效果显示回答
- 左侧「历史对话」列表（存储在浏览器 `localStorage`，可切换、可删除；切换时会从
  Dify 拉取该会话的历史消息）
- 首页问题建议卡片（可自行修改 `index.html` 中 `.suggestion-card` 的问题文案）
- 简易 Markdown 渲染（粗体、行内代码、链接、无序/有序列表）
- 移动端自适应（侧边栏可收起）

## 自定义

- **Logo**：替换 `logo.svg` 为江铃汽车官方 VI 文件（建议使用透明背景的 SVG 或
  PNG，保持接近 1:1 方形比例）。
- **文案 / 建议问题**：编辑 `index.html` 中 `<section class="welcome">` 部分。
- **主题色**：修改 `style.css` 顶部 `:root` 中的 `--jmc-red` 等变量。
- **知识库/模型参数（inputs）**：如果你的 Dify 应用配置了自定义变量，在
  `app.js` 的 `sendMessage()` 里把 `inputs: {}` 换成需要传的字段即可。
