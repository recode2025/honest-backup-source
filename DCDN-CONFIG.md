# 阿里云DCDN配置指南

## 概述
本文档指导如何正确配置阿里云DCDN，避免503错误，并确保与网站logo和图片优化功能的正常集成。

## DCDN配置步骤

### 1. 基础配置

#### 1.1 创建DCDN域名
```bash
# 在阿里云控制台 > DCDN > 域名管理
1. 添加加速域名: cdn.yoursite.com
2. 选择业务类型: 图片小文件
3. 源站类型: OSS域名
4. 源站信息: your-bucket.oss-cn-hongkong.aliyuncs.com
```

#### 1.2 回源配置
```yaml
回源Host: your-bucket.oss-cn-hongkong.aliyuncs.com
回源协议: HTTPS
回源端口: 443
```

### 2. 缓存规则配置

#### 2.1 图片资源缓存
```yaml
# 路径模式: *.jpg,*.png,*.webp,*.gif,*.jpeg
缓存时间: 7天
源站优先级: 缓存优先
```

#### 2.2 处理参数透传
```yaml
# 关键配置：确保OSS图片处理参数能够正确传递
参数透传: 开启
透传参数: x-oss-process
```

### 3. 高级功能配置

#### 3.1 图片处理支持
```yaml
# 启用OSS图片处理功能透传
回源参数: 保留所有参数
处理模式: 透传到源站
支持格式: webp,jpg,png,gif
```

#### 3.2 错误页面处理
```yaml
# 自定义错误页面，避免503缓存
404错误: 不缓存，直接回源
503错误: 不缓存，重试3次
错误页面TTL: 0秒
```

### 4. 网站集成

#### 4.1 更新域名配置
在你的环境变量或数据库设置中：

```bash
# 如果使用DCDN，更新以下配置
DCDN_DOMAIN=cdn.yoursite.com
OSS_DOMAIN_OVERRIDE=https://cdn.yoursite.com
```

#### 4.2 代码适配
系统已自动适配DCDN域名，支持以下格式：
- `https://cdn.yoursite.com/path/to/image.jpg`
- `https://yoursite.dcdn.com/path/to/image.jpg`

### 5. 常见问题解决

#### 5.1 503错误排查
```bash
# 检查回源配置
1. 确认源站OSS bucket可正常访问
2. 检查回源Host设置是否正确
3. 验证DCDN域名解析是否生效

# 清理错误缓存
1. 登录阿里云DCDN控制台
2. 选择"刷新缓存"
3. 选择"URL刷新"或"目录刷新"
4. 输入出错的URL进行刷新
```

#### 5.2 图片处理失效
```bash
# 检查参数透传
1. 确认DCDN配置中启用了参数透传
2. 检查x-oss-process参数是否正确传递
3. 测试OSS直链是否可正常处理图片

# 测试命令
curl -I "https://cdn.yoursite.com/test.jpg?x-oss-process=image/format,webp"
```

## 测试验证

### 验证DCDN配置
```bash
# 1. 测试基础访问
curl -I https://cdn.yoursite.com/favicon.ico

# 2. 测试图片处理
curl -I "https://cdn.yoursite.com/logo.png?x-oss-process=image/format,webp/quality,q_75"

# 3. 检查响应头
# 期望看到:
# - Status: 200 OK
# - X-Cache: HIT 或 MISS
# - Content-Type: image/webp (对于webp转换)
```

### 验证Logo显示
1. 登录后台管理系统
2. 进入"站点设置" > "基本设置"
3. 上传网站Logo图片
4. 保存后检查前台navbar是否正确显示logo

## 性能优化建议

### 1. 缓存策略
```yaml
# 静态资源长期缓存
图片资源: 7-30天
CSS/JS: 7天
字体文件: 30天
```

### 2. 压缩配置
```yaml
# 启用智能压缩
Gzip压缩: 开启
Brotli压缩: 开启
图片压缩: 启用OSS图片处理
```

### 3. 监控告警
```yaml
# 设置监控告警
5xx错误率: > 1%
回源失败率: > 5%
平均响应时间: > 3s
```

## 故障排查清单

1. **DCDN域名解析是否正确**
   ```bash
   nslookup cdn.yoursite.com
   ```

2. **源站OSS是否可访问**
   ```bash
   curl -I https://your-bucket.oss-cn-hongkong.aliyuncs.com/test.jpg
   ```

3. **DCDN回源配置是否正确**
   - 检查回源Host设置
   - 验证回源协议（HTTP/HTTPS）

4. **缓存策略是否合理**
   - 错误页面不应被长期缓存
   - 图片资源缓存时间适中

5. **参数透传是否开启**
   - 确保x-oss-process参数能够传递到OSS

## 联系支持
如遇到配置问题，请联系：
- 阿里云技术支持
- 项目维护团队

---
*最后更新: 2026-03-10*