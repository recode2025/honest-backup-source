# HONEST 企业门户与管理后台

本项目使用 Next.js App Router、TypeScript、Tailwind CSS、shadcn/ui、Lucide、GSAP 和 Motion。内容保存在 PostgreSQL，通过 Prisma 读写。设计细节及示例图片见 [DESIGN_SPECS.md](DESIGN_SPECS.md)。

## 本地开发

推荐 Node.js 24。在项目根目录执行以下命令。

```sh
npm ci
npx prisma generate
npm run dev
```

- 在 [中文站](http://127.0.0.1:3000/zh)、[英文站](http://127.0.0.1:3000/en) 和 [日文站](http://127.0.0.1:3000/ja) 预览。没有配置 `DATABASE_URL` 时，前台使用只读示例产品和新闻。预览页设置为不索引。请先连接数据库再使用登录、询盘提交、上传和内容管理。
- [后台登录](http://127.0.0.1:3000/manager/login) 后，管理员可以管理全部栏目。编辑员仅管理产品。文件上传诊断入口位于网站设置。
- 本地预览使用 Turbopack，仅监听 127.0.0.1。结束前台运行的调试服务时按 Ctrl+C。生产打包仍使用 Webpack。
- 已初始化独立 Windows 预览库的电脑可在项目根目录运行 `.\scripts\start-local-preview.ps1`。脚本只启动现有的 `%LOCALAPPDATA%\HONEST-Dagon\preview\pgdata` 和本地开发服务，复用现有进程。它会检查项目的 `.env.local` 是否指向本机 55473 端口的 `dagon_preview`，不会对数据库初始化或迁移。

## 连接 PostgreSQL

复制 [.env.example](.env.example) 到本机的 `.env` 或在运行平台配置环境变量。测试库和正式库分别配置。真实凭据只放在运行环境，所有示例值都需要核实。

1. 将 `DATABASE_URL` 指向指定数据库。新库运行 `npx prisma migrate deploy`。升级已有库时先备份并检查 `npx prisma migrate status`，确认迁移历史和目标库正确后再部署。新增迁移 [20261229000100_product_images](prisma/migrations/20261229000100_product_images/migration.sql) 仅在缺少时补上产品图库列 `Product.images`。
2. 用独立生成的至少 32 字节随机值设置 `JWT_SECRET`，可使用 `openssl rand -hex 32`。空库还需设置 `ADMIN_USERNAME` 和 `ADMIN_PASSWORD`。管理员密码为 8 至 64 个字符，包含大小写字母、数字和特殊字符，UTF-8 编码最多 72 字节。首次登录使用图形验证码。初始化后可移除初始密码变量，已有账号的密码由后台管理。
3. 设置正式站点的 `APP_ORIGIN`，例如 `https://www.example.com`。生产环境默认启用安全 Cookie。仅在本机通过 HTTP 验证生产包时临时使用 `SECURE_COOKIES=false`。站点地址、`APP_ORIGIN`、`NEXT_PUBLIC_SITE_URL` 按此顺序用于生成分享与搜索链接。
4. 本地文件部署时把 `MEDIA_ROOT` 指向发布目录之外的持久目录。公开图片放在其 `uploads` 子目录，客户图纸放在 `inquiries`。开发环境未设置时分别使用 `public/uploads` 和 `.private/inquiries`。切勿用静态文件服务器开放整个媒体目录。
5. 在后台设置 OSS 和 SMTP，或通过环境变量注入。邮件和 Webhook 是可选功能，关闭时询盘仍写入数据库。迁移老站前先阅读[附件和密钥处理说明](SECURITY.md)。

## 询盘邮件通知

打开[网站设置中的邮件通知](http://127.0.0.1:3000/manager/settings?section=email)。也可以从仪表盘或询盘管理进入。

1. 填写收件邮箱。此处的地址只供管理员查看，留空时使用「基本设置」保存的联系邮箱。两项都为空时不会向示例地址发信。
2. 填写 SMTP 服务器、端口、登录账号、授权码和发件邮箱。465 使用隐式 TLS，587 及其他端口要求 STARTTLS。发件邮箱留空时使用登录账号。更换 SMTP 服务器时请重新填写授权码。
3. 保存后检查页面显示的实际收件邮箱。点击「发送测试邮件」并确认。服务器接收成功后仍需在收件箱或垃圾邮件中确认到达。选择「暂停发送」可保留配置并关闭邮件。
4. 顾客提交后先保存询盘，再尝试发信。收件人可以直接回复顾客提供的有效邮箱。通知不附图纸文件，管理员登录后查看。没有发信配置或发送失败时，询盘仍会保存。在「询盘管理」打开详情，可查看上次发送结果并手动补发。系统不会自动补发历史询盘。

服务器如设置了 `SMTP_HOST`，连接账号、密码、端口和发件邮箱整组使用环境变量。收件地址按 `CONTACT_RECEIVER_EMAIL`、`SMTP_TO`、后台收件邮箱、后台联系邮箱的顺序选取。后台新保存的授权码通过 JWE 加密。可设置独立的随机密钥 `SMTP_SETTINGS_KEY`（至少 32 字节），留空则从现有 `JWT_SECRET` 派生。更换所用密钥后需重新保存授权码。升级旧站时重新填写一次授权码即可将旧值转为密文。生产环境也可以直接通过密钥管理服务注入 SMTP 凭据。请保护数据库及其备份。站点地址应指向管理员可访问的域名，避免通知中的链接指向本机。

## 常用操作

- 点击导航栏搜索图标或按 Ctrl/⌘ + K 搜索产品和新闻。可以用方向键和 Enter 键打开结果。
- 在产品列表勾选最多 10 项，查看询价清单后继续填写联系表。搜索、分类和产品 ID 同步到网址。询价内容可编辑。
- 管理员可在「询盘管理」筛选、标记跟进状态、复制联系方式，并导出当前所有匹配记录。CSV 包含客户信息，请妥善保管。
- 「导航管理」可按路径自动匹配图标或手动选择 Lucide 图标。支持拖动及上下移动。恢复默认需要确认，会移除自定义菜单和排序。

- 改密、修改角色或退出所有设备后，已签发的会话会失效。网站设置中的 SQL 导出和操作日志清理需要再次输入管理员密码。导出依赖可访问的 `pg_dump`。

## 询盘接口

`POST /api/contact` 和 `POST /api/inquiries` 接收 JSON。请求需要姓名、留言、邮箱或微信，以及 `GET /api/auth/captcha` 返回的验证码令牌和用户输入。验证码有效期为五分钟，提交后刷新。

上传图纸时，向 `POST /api/oss/upload` 发送 multipart 表单，字段为 `file` 和 `scope=public`。此处 public 表示访客提交。图纸只能在后台下载。取回每次响应的 `receipt`，在四小时内放入询盘的 `attachments` 数组，每单最多十个文件，每个最多 50 MiB。旧版直传签名接口已停用，提交时不再接受任意 `drawingUrl`。

## 验证与打包

```sh
npm test
npm run lint
npx tsc --noEmit
npm audit
npm run build
```

`npm run build` 生成独立发布包 `.next/release`，其中包含服务器、静态资源和 Prisma 引擎。该目录会随下一次构建更新。发布时复制整个目录及其中的隐藏项到新的服务目录。旧 `dist` 来自历史构建，请勿用它上线。构建和部署脚本不复制 `.env`、业务库或运行期上传文件。

在已配置环境变量的服务目录运行 `node server.js`。进程运行时可在源码目录执行 `npm run check:release`，默认只读检查本机 3000 端口，其他端口可设置 `PORT`。检查后结束测试服务。更多验证结果见[安全检查记录](SECURITY_FIXES.md)。

## 部署

- **Docker Compose**。在 `docker-compose.prod.yml` 使用的环境中设置 `POSTGRES_USER`、`POSTGRES_PASSWORD`、`POSTGRES_DB`、`DATABASE_URL`、`JWT_SECRET` 和 `APP_ORIGIN`。应用连接地址的主机是 `postgres`，URL 中的密码须正确编码。准备空库或备份并确认升级后，执行 `docker compose -f docker-compose.prod.yml --profile maintenance run --rm --build migrate`，再执行 `docker compose -f docker-compose.prod.yml up -d --build app`。生产库使用 PostgreSQL 15，应用端口只绑定主机回环地址。开发用 PostgreSQL 18 的卷挂载说明见[数据库指南](DB_SECURE_INSTALL.md)。
- **常规服务器**。使用 `deploy.ps1` 或 `deploy.sh` 构建，按需选择迁移、上传和重启。推荐在干净的部署目录上操作。先在服务器配置运行密钥、媒体目录和 HTTPS 反向代理，确认代理保留 Host 并重设客户端 IP。脚本读取 `DEPLOY_HOST`、`DEPLOY_USER` 和 `DEPLOY_DIR`，未配置时可交互输入。Nginx 配置为示例，使用前核对证书、站点域名和端口。
- **阿里云函数计算**。`s.yaml` 指向 `.next/release`。使用与构建目标兼容的 Node.js 运行时，按平台要求配置密钥、数据库网络和 OSS。请先在测试环境核实运行时、内存和上传大小限制。多实例需共享限流与验证码消费记录。

正式发布前请核对产品资料、联系方式、工厂和零件示意图，以及旧文件的访问权限。
