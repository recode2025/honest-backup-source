# 运行安全指南

## 发布前核对

- 从受信任的源码与锁文件构建，使用 `.next/release`。旧 `dist/`、`postgres_data/`、`postgres.log`、`data/db.json` 和运行期上传文件可能含历史资料，不能当作网站静态目录。新忽略规则只影响后续添加的文件，不能移除已跟踪的副本或版本历史。
- 将仓库访问权限限制在授权人员范围内。若历史数据库或日志曾对外可读，按实际暴露范围撤销凭据、重置密码、轮换密钥并检查访问日志。清理历史前先制定备份和协作方案。
- 在服务端分别生成 `JWT_SECRET` 和 `CRON_SECRET`，使用单独的高熵随机值。生产登录必须有有效的会话密钥。替换密钥会使登录、验证码和待提交的附件凭据失效。新旧站点的登录令牌格式不同，升级后需重新登录。
- 后台新保存的 SMTP 授权码使用 JWE 加密。优先使用独立的 `SMTP_SETTINGS_KEY`，也可由 `JWT_SECRET` 派生专用密钥。更换所用密钥后需重新保存授权码。旧站的明文授权码需在后台重新填写一次才能转为密文。妥善隔离环境密钥与数据库备份。
- 使用独立的运行账号和数据库角色。对数据库执行迁移的账号只在维护时使用。后台导出的 SQL 含客户资料、账号和配置，另行加密保管，限制访问，并定期在隔离库验证恢复。
- 生产使用 TLS，反向代理保留外部 Host，覆盖客户端传来的转发 IP。设置 `APP_ORIGIN` 为实际 HTTPS 来源，把其他域名重定向至该来源。限制直连 Node 端口。通过 CDN 时绕过后台、API 和含动态 CSP nonce 的 HTML 缓存。
- 在目标环境检查 Cookie、图片下载、权限、询价和外部通知。通知应使用专用的 SMTP 账号与授权的 HTTPS Webhook。Webhook 只连校验通过的公网 IPv4 地址，不跟随重定向。收到的数据含个人信息，接收系统也应执行保留期限与权限管理。

## 身份和数据访问

应用使用 HttpOnly、SameSite=Lax 会话 Cookie。正式环境默认启用 Secure。常规会话最长 24 小时，勾选记住登录后最长七天。签名、用途和有效期校验通过后，再查用户当前角色和账号版本。编辑仅能管理产品及所需网站图片。管理员才能读取询盘和图纸、维护账号与导航、导出数据库或清空日志。

验证码通过加密令牌传输，有效期五分钟。输入错误时也要获取新验证码。登录、询盘、上传、验证码和流量统计各自限流。两条上传路径共享每进程两个并发名额。当前验证码消费记录与限流计数保存在进程内，重启会清空，多实例之间不会自动同步。多实例或函数计算部署时请配置共享的原子计数与一次性消费存储，并在网关配置全局限流和请求大小限制。

仅在配置 `CRON_SECRET` 后启用 `GET /api/cron/cleanup`，任务需在 Authorization 头携带 Bearer 凭据。任务只清理早于 30 天的访问统计。询盘、图纸、上传后未提交的文件和操作日志需要另行设定清理周期。附件凭据过期不会删除原文件。

## 旧站附件升级

1. 备份数据库、原本地文件和 OSS 对象。盘点客户资料和网站图片，保留原有文件名与数据库关联。构建包不会带入这些资料。
2. 将 `MEDIA_ROOT` 设置在公开目录之外，限制到服务运行账号。网站图片放在 `uploads`，客户图纸放在 `inquiries`。旧版本本地混存文件仍可通过管理员下载入口读取。应用会阻止被询盘引用的旧图纸公开访问。禁止用 Nginx alias 或其他静态服务绕过应用直接提供混存目录。
3. 新 OSS 图纸保存在 `private/inquiries/` 并设置私有对象权限。旧 `public/inquiries/` 中的对象需在存储服务端单独收回公共读权限，检查桶策略、直连域名、CDN 回源授权并清除历史缓存。管理员兼容下载入口使用服务端凭证读取旧对象。业务数据和现网 ACL 不由本地构建自动迁移。
4. 用脱敏测试数据核对访客和编辑无法下载，管理员可以下载，公开产品图可显示。旧数据中的外部链接或不支持的文件名需要人工核对来源后迁入受控目录。文件类型和特征校验不能代替恶意文件扫描。按需在隔离环境检查客户文件后再打开。

## 进一步阅读

会话和响应头设计参考 [Next.js 身份验证](https://nextjs.org/docs/app/guides/authentication)、[Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy) 和 [OWASP 会话管理](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)。上传和来源校验参考 [OWASP 文件上传](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) 与 [OWASP CSRF 防护](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)。
