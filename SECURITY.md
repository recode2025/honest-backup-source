# 安全配置指南

本文档说明如何正确配置应用的安全设置。

## 🔐 必需的环境变量

### 1. JWT_SECRET（必需）

**用途**: JWT token 签名密钥

**重要性**: 🔴 严重 - 生产环境必须设置

**配置方法**:
```bash
# 生成强随机密钥（推荐至少 32 字节）
openssl rand -base64 32

# 或使用 Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**在 .env 中配置**:
```env
JWT_SECRET=your-generated-secure-random-key-here
```

**安全要求**:
- ✅ 至少 32 字节长度
- ✅ 使用加密安全的随机数生成
- ✅ 生产环境和开发环境使用不同的密钥
- ❌ 不要使用默认值
- ❌ 不要将密钥提交到 Git

---

### 2. ADMIN_PASSWORD（推荐）

**用途**: 初始管理员密码（首次启动时自动创建管理员账户）

**重要性**: 🟡 重要 - 强烈建议设置

**配置方法**:
```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=YourStrongP@ssw0rd123!
```

**密码要求**:
- ✅ 8-64 位长度
- ✅ 包含大写字母
- ✅ 包含小写字母
- ✅ 包含数字
- ✅ 包含特殊字符
- ❌ 不要使用默认的 `admin123`

---

## 🛡️ 已实施的安全措施

### 1. JWT 密钥强制检查
- ✅ 生产环境启动时检查 JWT_SECRET
- ✅ 如未设置会抛出错误，防止使用弱密钥

### 2. HTML/XSS 防护
- ✅ 所有用户输入在邮件中正确转义
- ✅ 防止 HTML 注入和 XSS 攻击
- ✅ 统一使用 `escapeHtml()` 函数

### 3. 速率限制
- ✅ 登录接口: 5 次/分钟/IP
- ✅ 联系表单: 3 次/分钟/IP
- ✅ 文件上传: 10 次/分钟/IP

### 4. 文件上传安全
- ✅ 文件类型白名单验证
- ✅ 最大文件大小限制 (50MB)
- ✅ 空文件检查
- ✅ 支持的文件类型:
  - 图片: jpg, jpeg, png, gif, webp, svg, bmp
  - 文档: pdf, doc, docx, xls, xlsx, ppt, pptx
  - CAD: dwg, dxf, step, stp, iges, igs
  - 压缩: zip, rar, 7z
  - 文本: txt, csv

### 5. SSRF 防护
- ✅ Webhook URL 验证，阻止访问内网地址
- ✅ 阻止 localhost (127.0.0.1, ::1)
- ✅ 阻止私有 IP 段 (10.x.x.x, 192.168.x.x, 172.16-31.x.x)
- ✅ 阻止云服务元数据 IP (169.254.169.254)

### 6. 密码安全
- ✅ 使用 bcrypt 哈希存储密码 (10 轮加盐)
- ✅ 严格的密码复杂度要求
- ✅ 登录失败审计日志

### 7. Cookie 安全
- ✅ HttpOnly 标志防止 XSS 窃取
- ✅ SameSite=lax 防止 CSRF
- ✅ 可配置 Secure 标志（生产环境 HTTPS）

### 8. SQL 注入防护
- ✅ 使用 Prisma ORM 参数化查询
- ✅ 所有数据库操作类型安全

### 9. 审计日志
- ✅ 所有管理操作记录日志
- ✅ 登录失败记录日志
- ✅ 包含操作者、时间、IP 等信息

---

## 📝 环境变量配置示例

创建 `.env` 文件（不要提交到 Git）:

```env
# ===== 必需配置 =====
# JWT 密钥（必须设置！）
JWT_SECRET=your-generated-32-byte-random-key-here

# 数据库连接
DATABASE_URL="postgresql://user:password@localhost:5432/mydb"

# ===== 管理员配置 =====
# 初始管理员账户（首次启动时创建）
ADMIN_USERNAME=admin
ADMIN_PASSWORD=YourStrongP@ssw0rd123!

# ===== SMTP 邮件配置（可选）=====
SMTP_HOST=smtp.example.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=noreply@example.com
SMTP_PASS=your-smtp-password
SMTP_FROM=noreply@example.com
CONTACT_RECEIVER_EMAIL=admin@example.com

# ===== OSS 存储配置（可选）=====
OSS_REGION=oss-cn-hangzhou
OSS_ACCESS_KEY_ID=your-oss-access-key
OSS_ACCESS_KEY_SECRET=your-oss-secret
OSS_BUCKET=your-bucket-name

# ===== Webhook 配置（可选）=====
CONTACT_WEBHOOK_URL=https://your-webhook-endpoint.com/api/webhook

# ===== Cookie 安全配置 =====
# 生产环境启用 HTTPS Cookie
SECURE_COOKIES=true

# ===== 环境标识 =====
NODE_ENV=production
```

---

## 🔍 安全检查清单

部署前请确认：

- [ ] JWT_SECRET 已设置且不是默认值
- [ ] ADMIN_PASSWORD 已修改为强密码
- [ ] 数据库凭证安全存储
- [ ] SMTP 密码未泄露
- [ ] OSS 密钥未泄露
- [ ] .env 文件不在 Git 仓库中
- [ ] 生产环境启用了 HTTPS
- [ ] SECURE_COOKIES=true（如果使用 HTTPS）
- [ ] 定期审查审计日志
- [ ] 定期更新依赖包

---

## 🚨 安全事件响应

如果发现安全问题：

1. **立即行动**:
   - 重置所有管理员密码
   - 轮换 JWT_SECRET（会使所有现有 session 失效）
   - 检查审计日志寻找可疑活动
   - 检查数据库是否有未授权更改

2. **审计日志位置**:
   - 数据库 `OperationLog` 表
   - 服务器控制台日志

3. **联系方式**:
   - 报告安全问题请通过安全渠道联系系统管理员

---

## 📚 更多信息

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js 安全最佳实践](https://nextjs.org/docs/pages/building-your-application/configuring/security-headers)
- [Node.js 安全最佳实践](https://nodejs.org/en/docs/guides/security/)

---

**最后更新**: 2026-02-12
