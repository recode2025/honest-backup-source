# 奥内斯特官网源码部署

在同一台服务器上运行 Node.js 和 PostgreSQL 18，宝塔或 Nginx 负责域名和 HTTPS。官网和后台共用一个进程，默认监听 `127.0.0.1:3000`。不需要安装 Docker。

**先选好要用的数据。** 新站和迁移旧站都从空库开始。第 3 步只运行其中一条命令。

| 需要哪些内容 | 第 3 步用哪条命令 | 登录后台用哪个密码 |
| --- | --- | --- |
| 企业初始资料、产品图和介绍 PDF | `node deploy/source.mjs install` | 服务器 `.env` 中新生成的密码 |
| 保留本机后台编辑、账号、询价和上传文件 | `node deploy/source.mjs restore 备份目录` | 迁移前的后台密码 |

GitHub 中的建表脚本和初始资料足够搭一个新站。当前电脑上的数据库和新增上传文件需要单独备份。请勿直接复制仓库里的历史 `postgres_data`、`dist` 或 `data/db.json`。

## 1. 准备服务器和源码

下文以 Ubuntu 24.04、部署账号 `deploy`、域名 `www.example.com` 为例。把示例账号、主机名和域名换成自己的。用同一个普通账号解压、构建并运行网站。只有安装系统软件、管理 PostgreSQL 和配置系统服务时才需要 `sudo`。

**已有宝塔环境**可以直接安装 Node.js 24、PostgreSQL 18 和 Nginx。确认终端和面板为此项目选用相同的 Node.js 版本，且运行账号能使用 PostgreSQL 客户端。

**全新 Ubuntu 环境**先为部署账号安装 [Node.js 24](https://nodejs.org/en/download)。以下命令按 [PostgreSQL 的 Ubuntu 安装说明](https://www.postgresql.org/download/linux/ubuntu/)启用官方软件源。已有数据库服务的机器先确认版本和端口，避免再装一套。

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git nginx postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
sudo apt-get update
sudo apt-get install -y postgresql-18 postgresql-client-18
sudo systemctl enable --now postgresql nginx
```

用网站运行账号检查环境。建议使用 Node.js 24，已有 Node.js 22.12 或更高版本可继续使用。确认 `npm -v` 能显示版本，下面三个数据库工具应显示 `18.x`。

```bash
node -v
npm -v
psql --version
pg_dump --version
pg_restore --version
```

如果 Ubuntu 的系统软件源已安装 Node.js，但提示 `npm: command not found`，可以运行 `sudo apt-get install --no-remove --no-install-recommends npm`。遇到依赖冲突时，检查 Node.js 的安装来源，避免混用多套安装方式。

**方式 A，上传源码包。** 在本机项目根目录执行以下命令。打包读取最近一次 Git 提交，跳过本机密钥、运行数据、依赖和历史备份。用宝塔上传时，可以省去 `scp`。

```bash
bash deploy/pack.sh source
scp build/honest-source.tar.gz deploy@server.example.com:~/
```

在服务器解压到一个新的项目目录。项目目录放在静态网站根目录之外，避免浏览器直接下载项目文件。

```bash
mkdir -m 700 "$HOME/honest"
cd "$HOME/honest"
tar -xzf "$HOME/honest-source.tar.gz"
```

**方式 B，直接拉 GitHub 源码。** 服务器已有私有仓库的只读权限时，在服务器执行下列命令。用 [Git 稀疏检出](https://git-scm.com/docs/git-sparse-checkout)只取本网站需要的文件。

```bash
git clone --depth 1 --filter=blob:none --no-checkout --branch main \
  git@github.com:recode2025/honest-backup-source.git "$HOME/honest"
cd "$HOME/honest"
git sparse-checkout set --no-cone \
  '/src/' '/prisma/' '/messages/' '/public/media/' '/data/media.json' \
  '/scripts/' '/deploy/' '/package.json' '/package-lock.json' '/.gitignore' \
  '/tsconfig.json' '/next.config.ts' '/postcss.config.mjs' '/ecosystem.config.js' \
  '/eslint.config.mjs' '/.env.example' '/README.md'
git checkout main
```

## 2. 创建空数据库并生成配置

宝塔用户在 PostgreSQL 中创建数据库 `honest_website` 和普通用户 `honest`，把数据库所有者设为 `honest`。保存数据库密码。已有同名空库和用户时，直接进入配置环节。

Ubuntu 新装的 PostgreSQL 可用 [createuser](https://www.postgresql.org/docs/18/app-createuser.html) 和 [createdb](https://www.postgresql.org/docs/18/app-createdb.html)。先在密码管理器里生成并保存一个新密码。运行下面这组命令，等终端分别显示 `Enter password for new role` 和 `Enter it again` 时，各粘贴一次相同的密码并按回车。输入时屏幕不会显示字符。

```bash
sudo -u postgres createuser --pwprompt --no-superuser --no-createdb --no-createrole honest &&
  sudo -u postgres createdb --owner=honest --encoding=UTF8 honest_website
```

只有用户创建成功，才会继续建库。两条命令成功时通常没有输出。

- 出现 `Passwords didn't match.` 表示两次输入不同，用户未创建。重新运行上面整组命令即可。若之前还看到了 `role "honest" does not exist`，也按这个办法处理。
- 如果用户已经创建成功，只有建库失败，先确认 `honest` 是刚为本站创建的用户。排除报错后，只重试第二行的 `sudo -u postgres createdb ...` 命令。请勿删除已有用户或数据库。

接下来在服务器的项目根目录执行。把 `www.example.com` 换成自己的域名，只填主机名。按提示输入刚才保存的数据库密码。后台登录密码会由脚本另外生成。

```bash
cd "$HOME/honest"
node deploy/source.mjs init www.example.com
```

脚本会先验证数据库连接和所有者，再把连接地址、随机会话密钥和初始管理员密码写入权限为 `600` 的 `.env`。密码包含 `@`、`#` 等字符时，直接输入原密码。已有 `.env` 会保留。源码部署使用项目根目录的 `.env`，请勿同时在面板中填入另一套配置。

默认网站端口为 `3000`，数据库端口为 `5432`。如需改用网站端口 `3100`、数据库端口 `5433` 和用户 `honest_app`，首次生成配置时改用 `node deploy/source.mjs init www.example.com 3100 5433 honest_app`。后面的反向代理端口也要同步修改。

## 3. 导入数据并构建

### A. 新建网站

在服务器执行一次即可。脚本会安装构建依赖，执行 Prisma 迁移，创建管理员，导入企业内容并构建网站。首次导入应显示 10 个分类、43 项产品、226 张图片、3 张轮播图和 3 篇动态。

```bash
node deploy/source.mjs install
```

在自己的终端查看初始账号和密码，首次登录后请修改密码。修改后台密码后，`.env` 中保存的初始密码会失效。

```bash
grep -E '^ADMIN_(USERNAME|PASSWORD)=' .env
```

### B. 迁移本机已有的内容

先暂停后台修改和上传。在**本机原项目目录**执行以下命令，确保本机 PostgreSQL 已启动。如果使用项目自带的本机数据库，可先运行 `npm run db:start`。

```bash
backup_dir=$(node deploy/export-local.mjs) &&
ssh deploy@server.example.com 'mkdir -m 700 "$HOME/honest-import"' &&
scp "$backup_dir/database.dump" "$backup_dir/uploads.tar.gz" deploy@server.example.com:~/honest-import/
```

在**服务器项目目录**执行以下命令。仅恢复自己信任的备份。目标数据库或上传目录非空时，脚本会停止。恢复使用 [pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html) 的单事务模式，随后执行增量迁移和构建。已有管理员密码继续有效，服务器 `.env` 里新生成的初始密码不会覆盖旧账号。

```bash
cd "$HOME/honest"
node deploy/source.mjs restore "$HOME/honest-import"
```

`database.dump` 包含账号、询价和附件，`uploads.tar.gz` 包含本地上传文件。启用了 OSS 的站点还需保留原存储桶及访问配置。请勿把备份、`.env` 或管理员密码提交到 GitHub。

### 编译中断后继续

`Creating an optimized production build` 和 `Running TypeScript` 只表示编译进度。单独执行 `npm ci` 和 `build` 会跳过建表和导入。先保留数据库、`.env` 和 `node_modules`，别同时启动第二次构建。

在另一个 SSH 窗口运行下面几条命令，检查磁盘、可用内存、构建进程和最近的内存不足记录。

```bash
df -hT /
free -h
ps -eo pid,ppid,stat,etime,pcpu,rss,comm --sort=-rss | head -15
sudo journalctl -k -b --no-pager | grep -Ei 'out of memory|oom-kill|killed process' | tail -5
```

如果编译进程还在使用 CPU，先等它完成。若已显示 `Killed`、报错退出或手动停止，确认上一次构建已结束后，在项目目录执行下面这条命令。使用旧版源码的 Git 用户先运行 `git pull --ff-only origin main`，源码包用户先解压新版源码包。

```bash
HONEST_LOW_MEMORY=1 node deploy/source.mjs build
```

`build` 只重新生成 Prisma 客户端、编译和打包，保留已安装的依赖与数据库内容。源码部署脚本在内存上限不超过 2 GiB 时自动启用低内存模式，使用 [Next.js 的 Webpack 构建进程](https://nextjs.org/docs/app/guides/memory-usage)，保留完整的 TypeScript 检查。构建期间每 30 秒显示一次等待时长。如果持续出现内核内存不足记录，先补充可用内存或交换空间再重试。

## 4. 启动并检查

先在项目目录前台启动。看到 `Ready` 后，保留这个终端。此时网站已开始监听端口，数据库和页面还需单独检查。

```bash
npm start
```

另开一个终端执行检查。脚本先核对数据库表、网站设置和管理员，再访问 `/api/config`、`/zh` 和 `/manager/login`。这三项都应返回 HTTP 200。新站还应显示 43 项产品、3 篇动态、3 种搜索语言，以及 9 个需要登录才能访问的管理接口。迁移后以自己的实际数据为准。

```bash
cd "$HOME/honest"
node deploy/source.mjs check
```

### 新站首次导入中断或漏建表

如果已经构建成功，访问页面却报 `P2021`、`public.SiteSetting` 不存在或 HTTP 500，先看上一步的检查结果。**确认是新站，且目标库的 `public` 下没有表**时，在第二个终端运行以下命令。保留正在运行的 `npm start`，无需重装依赖或重新编译。

```bash
cd "$HOME/honest"
node deploy/source.mjs init-db && node deploy/source.mjs check
```

`init-db` 使用根目录的 `.env` 执行迁移和首次导入。已有表时不会写入数据。需要迁移旧站的用户请按第 3B 步恢复自己的备份。

- 只缺部分表时，核对数据库名和端口，运行 `./node_modules/.bin/prisma migrate status` 查看迁移状态。保留现场并备份，切勿重置数据库。
- 表已齐全，但缺少网站设置或管理员时，先检查首次导入的错误。仅当确认这是全新空站、迁移已全部完成且首次导入失败时，修正报错后执行 `./node_modules/.bin/prisma db seed`，再运行 `node deploy/source.mjs check`。旧站重新导入可能恢复曾经删除的初始资料。

### 让网站常驻运行

检查通过后，在第一个终端按 `Ctrl+C` 结束试运行。接下来选一种方式常驻运行。项目的 `npm start` 会加载根目录的环境配置，并将用户上传的图片保存到 `.local/uploads`。直接运行 `next start` 或旧的 `ecosystem.config.js` 会绕过这部分设置。

### 宝塔托管

在面板中添加 Node 项目，填写下表中的信息。配置域名和 SSL 证书，开启 HTTPS 跳转。若面板已为域名生成代理规则，检查第 5 步中的请求头和上传大小即可。

| 选项 | 填写内容 |
| --- | --- |
| 项目目录 | 解压后的绝对路径，目录中有 `package.json` 和 `.env` |
| 运行账号 | 执行第 2、3 步的同一个普通账号 |
| Node 版本 | 24 |
| 启动方式 | npm 脚本 `start`，自定义命令填 `npm start` |
| 端口 | `3000` 或你在第 2 步选的端口 |
| 进程 | 1 个，开启开机自启 |
| 代理目标 | `http://127.0.0.1:3000` |

### Ubuntu 用 systemd 托管

在项目目录里用普通部署账号执行以下命令。它会用当前账号、项目路径和 Node.js 绝对路径创建 [systemd 服务](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)。若用版本管理工具切换了 Node.js 安装路径，记得更新服务文件。

```bash
cd "$HOME/honest"
sudo tee /etc/systemd/system/honest.service >/dev/null <<EOF
[Unit]
Description=Honest website
After=network.target postgresql.service

[Service]
Type=simple
User=$(id -un)
WorkingDirectory=$PWD
Environment=NODE_ENV=production
Environment=PATH=$(dirname "$(command -v pg_dump)"):/usr/local/bin:/usr/bin:/bin
ExecStart=$(command -v node) --env-file=.env scripts/start.mjs
Restart=on-failure
RestartSec=5
UMask=0077
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now honest
sudo systemctl status honest --no-pager
node deploy/source.mjs check
```

## 5. 接入域名与 HTTPS

**已有阿里云 CDN 并使用 Certimate 时，保留当前 CNAME 和旧源站，按下文 5B 操作。** 直接访问新服务器的站点按 5A 操作。两种方式都保留 SSH 管理通道，网站进程和数据库端口留在本机。按 [Next.js 自托管建议](https://nextjs.org/docs/app/guides/self-hosting)，使用 [Nginx 反向代理](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) 转发请求。

使用 Ubuntu 默认 Nginx 且没有现成站点时，创建 `/etc/nginx/sites-available/honest`，替换示例域名和端口。已有站点则在对应配置中合并以下规则，避免重复定义 `location /`。

```nginx
server {
    listen 80;
    server_name www.example.com;
    client_max_body_size 25m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
    }
}
```

### 5A. 域名直连服务器

把域名解析到服务器，放行 TCP 80 和 443。Ubuntu 新站启用配置后，按 [Certbot 的 Nginx 指南](https://certbot.eff.org/instructions?ws=nginx&os=snap) 安装 Certbot 并申请证书。已有宝塔证书的站点跳过以下命令。

```bash
sudo ln -s /etc/nginx/sites-available/honest /etc/nginx/sites-enabled/honest
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d www.example.com --redirect
sudo certbot renew --dry-run
```

### 5B. 保留阿里云 CDN，用 Certimate 签发证书并更换源站

下文以 `honest.ln.cn` 为例。上方 Nginx 的 `server_name` 和 `.env` 里 `NEXT_PUBLIC_SITE_URL` 的主机名要与它一致。访客先连接 CDN，CDN 再通过 HTTPS 连接新服务器。两处都需要有效证书。**可以先更新 CDN 证书，在新源站验证通过前保留旧的回源地址。**

1. 在 Certimate 的工作流中打开「申请」节点，填写网站域名，验证方式选 `DNS-01`，提供商选阿里云云解析 DNS。确认授权凭据能管理域名所在的解析区域。发布更改后试运行。使用自动 DNS 验证时，Certimate 负责增删 TXT 记录。
2. 如果出现 `zone ... not found in AliDNS`，先对比日志中的区域和阿里云控制台里的域名。比如 `honest.ln.cn` 独立托管时，程序找到 `ln.cn` 就会失败。可在运行 Certimate 的机器上比较以下查询结果。

```bash
dig +noall +answer honest.ln.cn SOA
dig @223.5.5.5 +noall +answer honest.ln.cn SOA
dig @1.1.1.1 +noall +answer honest.ln.cn SOA
```

选一台能返回 `honest.ln.cn. ... IN SOA dns11.hichina.com.` 这类结果的服务器。重点看记录名和类型，只有 CNAME 的结果不够。在申请节点的高级设置中把「DNS 递归服务器」改成选中的 IP，发布后重试。保留域名的 NS 和 CDN 解析。若日志中的区域已经正确，核对 DNS 账号和该域名的读写权限。参见 [Certimate 故障排查](https://docs.certimate.me/zh-CN/docs/reference/faq/)。

3. 签发后为同一份证书配置两个[部署目标](https://docs.certimate.me/zh-CN/docs/reference/providers/)。一个选「阿里云 CDN」，精确匹配加速域名。另一个把完整证书链和私钥部署到新服务器的 Nginx。Certimate 在别的机器上时可使用 SSH。容器部署时，先核对挂载路径，确保文件能被宿主机上的 Nginx 读取。私钥只允许必要的账号读取，勿存放在网站公开目录。

**用阿里云系统策略给部署节点授权。** 如果部署时报 `403 NoPermission`，先看日志中的 `AuthAction`。遇到 `yundun-cert:ListUserCertificateOrder`，检查 Certimate **部署节点**所用的 RAM 用户。申请节点可能用的是另一套凭据。按 [Certimate 授权说明](https://docs.certimate.me/zh-CN/docs/tutorial/credentials/) 和 [RAM 用户授权步骤](https://help.aliyun.com/zh/ram/user-guide/grant-permissions-to-the-ram-user)，由 RAM 管理员进入「身份管理 → 用户 → 新增授权」，资源范围选「账号级别」，在「系统策略」中搜索并补齐所需权限。

| 部署步骤 | 系统策略 |
| --- | --- |
| 查询和上传证书 | [`AliyunYundunCertFullAccess`](https://help.aliyun.com/zh/ram/developer-reference/aliyunyunduncertfullaccess) |
| 将证书绑定到阿里云 CDN | [`AliyunCDNFullAccess`](https://help.aliyun.com/zh/ram/developer-reference/aliyuncdnfullaccess) |

这两项策略允许管理账号下对应服务的全部资源，证书权限还允许[读取可导出的私钥](https://help.aliyun.com/zh/ssl-certificate/developer-reference/api-cas-2020-04-07-getusercertificatedetail)。只授予受信任的专用用户。保留已有的 DNS 权限，授权后用已签发的证书重试部署。请勿把 AccessKey、私钥或完整诊断报文贴到公开日志。

4. 新服务器先运行 `node deploy/source.mjs check`。确认网站检查通过、证书文件到位后，把上面 Nginx 示例中的 `listen 80;` 替换成下列配置。路径要与 Certimate 实际写入的位置一致。

```nginx
    listen 443 ssl;
    ssl_certificate /etc/nginx/ssl/honest/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/honest/privkey.pem;
```

新的 Ubuntu 站点只需创建一次启用链接。已有链接或面板托管的站点跳过第一行。首次启用和每次续期后都要在 **Nginx 所在主机** 上测试配置并重载，续期可在 Certimate 中配置部署后执行命令。

```bash
sudo ln -s /etc/nginx/sites-available/honest /etc/nginx/sites-enabled/honest
sudo nginx -t && sudo systemctl reload nginx
```

5. 在新服务器上用真实域名直接检查本机 HTTPS。下面的 `--resolve` 只影响本次请求，保留证书校验，不改公网 DNS。三项都应返回 200。若只监听 80，先检查 Nginx 是否启用了上面的配置。

```bash
domain=honest.ln.cn
for route in /zh /manager/login /api/config; do
  curl --noproxy '*' --resolve "$domain:443:127.0.0.1" --max-time 10 \
    -fsS -o /dev/null -w "$route HTTP %{http_code}\n" "https://$domain$route"
done
```

6. 确认 CDN 能访问新服务器的 443 端口，保存旧源站地址、端口和回源规则以便回退。按[缓存规则](https://help.aliyun.com/zh/cdn/user-guide/configure-the-cdn-cache-expiration-time)将 `/api/`、`/manager/` 的缓存时间设为 0 秒，关闭「忽略源站不缓存标头」。保留查询参数、Cookie 和 `Set-Cookie`，确认登录、询价和后台编辑所需的 POST、PUT、DELETE 请求能转发。`/_next/static/` 和 `/media/` 可以缓存。
7. 在阿里云 CDN 的「域名管理」中选择加速域名，按下表配置。源站地址填新服务器的公网 IP，填加速域名本身会造成回源循环。

| 配置项 | 本站示例 |
| --- | --- |
| [源站信息](https://help.aliyun.com/zh/cdn/user-guide/configure-an-origin-server/) | IP 类型，填写新 ECS 的公网 IP |
| [回源协议](https://help.aliyun.com/zh/cdn/user-guide/configure-the-origin-protocol-policy)和端口 | HTTPS，`443` |
| [回源 HOST](https://help.aliyun.com/zh/cdn/user-guide/configure-the-default-origin-host) | `honest.ln.cn` |
| [回源 SNI](https://help.aliyun.com/zh/cdn/user-guide/configure-sni) | `honest.ln.cn` |

切换后刷新 CDN 已缓存的旧页面。从外网去掉 `--resolve` 再测一次，并在新服务器的 Nginx 访问日志中核对回源请求。若出现 502，先回退旧源站配置，再排查新机 443、证书链、HOST 和 SNI。

### 上线核对

通过 HTTPS 打开 `/zh`、`/en`、`/ja` 和 `/manager/login`。登录后上传一张图片并刷新，检查它能否打开。网站已启用安全 Cookie，正式后台请使用 HTTPS 域名。更改域名后要更新 `.env` 里的 `NEXT_PUBLIC_SITE_URL`，重新构建并重启。

## 6. 备份与更新

需要单独备份时，先暂停网站写入。在项目目录运行 `node deploy/export-local.mjs`。它会输出一个 `.local/backups/honest-xxxxxx` 目录，里面有 [PostgreSQL 备份](https://www.postgresql.org/docs/18/app-pgdump.html) 和上传文件压缩包。将这个目录和 `.env` 分开加密保存到服务器以外的位置。恢复时在新环境按第 2 步和第 3B 步操作。

更新会重装依赖和重新构建，安排在低访问时段。先停止网站，保留数据库运行。宝塔用户在面板里停止和启动项目，跳过下文的 `systemctl` 命令。

```bash
cd "$HOME/honest"
sudo systemctl stop honest
```

按第 1 步的取码方式，**只执行下面一条**。源码包用户先把新版上传到服务器主目录。

```bash
tar -xzf "$HOME/honest-source.tar.gz"
# Git 用户改用下面这条
# git pull --ff-only origin main
```

```bash
node deploy/source.mjs update
sudo systemctl start honest
node deploy/source.mjs check
```

`update` 会先备份，再安装依赖、应用数据库迁移并重新构建。它会保留后台的编辑和删除记录。更新时不要运行 `npm run db:deploy`，该命令会重新导入缺失的初始资料。保留 `.env` 和 `.local`，更新失败时先查看失败步骤，构建成功后再启动服务。

## 常见问题

| 现象 | 检查方法 |
| --- | --- |
| 提示数据库认证失败 | 用 `psql -h 127.0.0.1 -U honest -d honest_website -W` 确认密码和端口。初始化失败时不会写入新配置。 |
| 提示数据库已有表 | 先核对 `.env`。已有站点用 `update`，恢复备份时另建空库。请勿清空原库。 |
| 网站显示 `Ready`，却报 `P2021` 或 HTTP 500 | 运行 `node deploy/source.mjs check`。如果缺表，按第 4 步核对数据库和首次导入结果。 |
| 首次导入成功但构建中断 | 按第 3 步末尾的说明运行 `node deploy/source.mjs build`，成功后再启动。 |
| 代理返回 502 | 查看 `sudo journalctl -u honest -n 80 --no-pager` 或面板日志，确认进程已启动、代理端口一致。 |
| 登录后立即退出 | 确认使用 HTTPS，代理转发了 `Host` 和 `X-Forwarded-Proto`，运行账号能读取 `.env`。 |
| 后台导出失败 | 确认网站运行账号的 `PATH` 中有兼容服务器版本的 `pg_dump`。 |
