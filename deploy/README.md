# 奥内斯特官网 Docker 部署教程

如果在宝塔或 Linux 上直接运行 Node.js，请按[源码部署教程](SOURCE.md)操作。

一台 Ubuntu 服务器就能运行官网、管理后台和 PostgreSQL 18。部署包带有建表迁移、226 张网页图片和企业介绍 PDF，服务器使用 Docker Engine、Compose 插件、Bash 和 OpenSSL。网站使用 Node.js 24，镜像在服务器上构建。

**先决定用哪份数据。** 两条路径选一条。要搬走本机已经改过的内容，目标库必须留空，别先运行 `install`。

| 要得到的结果 | 运行哪条命令 | 后台账号 |
| --- | --- | --- |
| 全新建站，导入企业初始资料 | `bash deploy/site.sh install` | 新生成的管理员账号 |
| 保留本机编辑、账号、询价和附件 | `bash deploy/site.sh restore 备份目录` | 沿用备份里的账号和密码 |

全程使用 `deploy/compose.yaml`，项目名默认为 `honest-prod`。同一台主机有多个站点时，给每个站点单独设置 `HONEST_PROJECT` 和网站端口，确保项目名不重复。旧的 `docker-compose.prod.yml` 使用 PostgreSQL 15，新方案有独立的数据卷。请勿把旧库的物理目录直接挂给 PostgreSQL 18。[PostgreSQL 官方镜像说明](https://hub.docker.com/_/postgres)列出了各版本对应的挂载目录。

## 1. 准备服务器

以下示例使用 Ubuntu 24.04 和域名 `www.example.com`。把示例域名、SSH 用户名和服务器地址换成自己的。使用已有宝塔或 Nginx 的服务器也可以，最后选用已有的反向代理。

1. 将域名的 A 记录指向服务器公网 IPv4。如果设置了 AAAA 记录，确认它也能到达这台服务器。
2. 对外放行 TCP 80 和 443。保留自己的 SSH 管理通道。无需对外开放 3000 和 5432。
3. 在服务器上检查命令。使用有 Docker 权限的部署账号，后面的命令都用同一账号执行。

```bash
docker info >/dev/null
docker compose version
openssl version
```

如果是刚装好的 Ubuntu，可先按 [Docker 官方安装指南](https://docs.docker.com/engine/install/ubuntu/)安装 Docker Engine、Buildx 和 Compose 插件。已有 Docker 环境可跳过下面这段。安装后如果当前账号没有 Docker 权限，后续 `bash deploy/site.sh` 命令统一加 `sudo`，读取配置和复制备份时也使用相应权限。

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl openssl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu %s stable\n' \
  "$(dpkg --print-architecture)" "${UBUNTU_CODENAME:-$VERSION_CODENAME}" \
  | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo docker info >/dev/null
docker compose version
```

## 2. 上传代码，生成独立配置

在本机项目根目录执行。已有 `honest-deploy.tar.gz` 时，可直接传包。打包脚本只读取 Git 最近一次提交中的网站源码和指定素材，不会带上本机密码、数据库、历史备份或新上传的文件。

```bash
bash deploy/pack.sh
scp build/honest-deploy.tar.gz ubuntu@你的服务器地址:~/
```

在服务器执行。首次构建需要从镜像仓库、Debian、PostgreSQL、npm 和 Prisma 下载依赖。

```bash
mkdir -p "$HOME/honest"
cd "$HOME/honest"
tar -xzf "$HOME/honest-deploy.tar.gz"
bash deploy/site.sh init www.example.com
```

有私有仓库访问权限也可用 `git clone https://github.com/recode2025/honest-backup-source.git "$HOME/honest"` 代替上传和解压，进入该目录再运行 `init`。

`init` 会在 `deploy/.env` 生成独立的数据库密码、会话密钥和初始管理员密码。请单独加密保存此文件。已有配置时脚本会停止。若 3000 端口被占用，可在首次初始化时用 `bash deploy/site.sh init www.example.com 3100`。下文的本机地址需同步换成 3100。

## 3A. 全新建站

在服务器的 `~/honest` 目录运行。

```bash
bash deploy/site.sh install
bash deploy/site.sh status
grep '^HONEST_ADMIN_' deploy/.env
```

脚本先构建网站和迁移工具，启动 PostgreSQL。数据库通过[健康检查](https://docs.docker.com/compose/how-tos/startup-order/)后，脚本以专用的 `honest` 数据库用户执行 [Prisma 迁移](https://www.prisma.io/docs/orm/reference/prisma-cli-reference#migrate-deploy)。首次安装会建立 `honest_website` 数据库、应用现有 4 次迁移、创建管理员并导入初始内容。成功时 `app` 和 `postgres` 应显示 `healthy`，初始数据应有 10 个分类、43 项产品、226 张图片、3 张轮播图和 3 篇动态。

网站容器通过内部地址 `postgres:5432` 连接库 `honest_website`。脚本按 `deploy/.env` 自动拼接 `DATABASE_URL`，无需填写本机的连接串或手动导入 SQL。

最后一条命令显示新网站的初始账号与密码，请在私密终端运行。首次登录后在“账号权限”中修改密码。修改 `deploy/.env` 里的初始密码不会重置已有账号。接下来直接去第 4 步。

## 3B. 把本机编辑过的内容迁到新服务器

**首次安装和迁移恢复不能在同一个非空库上叠加执行。** 本节假设本机用 `npm run db:local` 建过库，服务端只完成了第 2 步。迁移前暂停后台编辑和上传，确认本机管理员使用独立的生产密码。若密码曾在聊天或截图里出现，先在后台改掉。

在本机的源码项目根目录执行。该命令读取根目录的 `.env`，默认导出本机 `honest_website` 和 `.local/uploads`，需要安装 `pg_dump`、`pg_restore` 和 `tar`。

```bash
npm run db:start
backup_dir=$(node deploy/export-local.mjs) &&
  scp -r "$backup_dir" ubuntu@你的服务器地址:~/honest-import
```

请使用此前不存在的目标目录 `~/honest-import`。在服务器上确认里面同时有 `database.dump` 和 `uploads.tar.gz`，再恢复。

```bash
cd "$HOME/honest"
ls -lh "$HOME/honest-import"
bash deploy/site.sh restore "$HOME/honest-import"
```

恢复只接受自己信任的备份。脚本会检查数据库和上传卷是否为空，恢复数据库与上传图片，再补齐待执行的迁移。它会保留已有账号和已编辑的内容，跳过初始数据导入。若已用 `install` 建过库，另建独立环境再恢复，保留现有卷。

询价图纸在数据库里，后台本地上传的图片在上传卷里。选择 OSS 的网站还要保留原存储桶和访问配置。恢复后到“网站设置”核对“官网地址”、邮箱和存储配置。

## 4. 验收并开启 HTTPS

先在服务器上检查。两次请求都应返回 `200`。`check` 会核对前台内容、三语搜索、管理接口的登录要求和数据库记录数。

```bash
cd "$HOME/honest"
bash deploy/site.sh check
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3000/zh
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:3000/manager/login
```

**方式一，服务器还没有反向代理。** 确认域名已解析且 80、443 端口空闲，然后运行以下命令。[Caddy 会自动申请和续期证书](https://caddyserver.com/docs/automatic-https)，首次签发需要等待域名验证。

```bash
bash deploy/site.sh https
bash deploy/site.sh status
curl -I https://www.example.com/zh
```

**方式二，已经使用宝塔或 Nginx。** 跳过 `https` 命令。在现有站点配置域名和 SSL 证书，开启 HTTPS 跳转，将整个站点反向代理到 `http://127.0.0.1:3000`，关闭页面缓存。使用 [Nginx](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) 时，可把下面的内容放入已有的 HTTPS `server` 块，替换原有的 `location /` 规则。图纸上传总量上限为 20 MB，把[代理请求体上限](https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size)设为 25 MB，给表单留出空间。

```nginx
client_max_body_size 25m;
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
}
```

检查 `sudo nginx -t` 成功后再运行 `sudo systemctl reload nginx`，或在面板中保存并重载。网站容器只[绑定服务器回环地址](https://docs.docker.com/engine/network/port-publishing/)。若代理也运行在容器里，应让它和网站加入同一个 Docker 网络，通过服务名 `app:3000` 访问。

用自己的域名打开 `/zh`、`/en`、`/ja` 及 `/manager/login`。正式环境只通过 HTTPS 登录。检查产品图、企业介绍 PDF 和验证码，登录后上传一张图片，刷新页面确认图片仍能打开。

## 5. 日常备份、更新和恢复

```bash
cd "$HOME/honest"
bash deploy/site.sh backup
```

备份输出到 `deploy/backups/时间戳-随机串/`。把该目录和 `deploy/.env` 分开加密存到服务器以外的位置。备份时尽量暂停内容修改和上传。仅下载管理后台导出的 SQL 文件会漏掉上传目录。请先确认异地备份可以恢复，再清理本机旧备份。

更新时，先把新版部署包传到服务器主目录，再在原项目目录执行以下命令。使用 Git 的用户把解压命令换成 `git pull --ff-only origin main`。

```bash
cd "$HOME/honest"
tar -xzf "$HOME/honest-deploy.tar.gz"
bash deploy/site.sh update
bash deploy/site.sh status
```

`update` 会先构建并备份，再短暂停止网站，执行增量迁移后重新启动。它不会重新导入初始产品。迁移失败时先查日志，排除原因后再启动。已停止的网站可以用 `bash deploy/site.sh start` 启动。请勿使用 [`docker compose down -v`](https://docs.docker.com/reference/cli/docker/compose/down/)，它会删除持久化数据卷。

恢复演练或换机时，在空环境完成第 1、2 步，把同一份备份的两个文件放到同一目录，按第 3B 步运行 `restore`。核对数据和图片后再切域名。数据库备份使用 [pg_dump 自定义格式](https://www.postgresql.org/docs/18/app-pgdump.html)，恢复由 [pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html) 执行。

## 常见问题

| 现象 | 先检查什么 |
| --- | --- |
| 容器启动失败或出现 502 | 运行 `bash deploy/site.sh status` 和 `bash deploy/site.sh logs`，先检查数据库是否健康，再检查网站端口。 |
| 提示数据库密码不符 | 已初始化的卷不会因修改配置文件自动换密码。找回与该卷配套的 `deploy/.env`。 |
| 域名打不开或证书申请失败 | 核对 DNS、云安全组、主机防火墙及 80 和 443 端口占用情况。避免让两套代理同时监听相同端口。 |
| 登录后立即返回登录页 | 使用 HTTPS 域名访问，检查代理的 `Host`、`X-Forwarded-Proto` 和会话密钥是否稳定。 |
| 图片缺失 | 检查 `uploads.tar.gz` 是否与数据库来自同次备份。若使用 OSS，核对存储桶和域名。 |
| 上传报 413 | 检查面板、CDN 和代理的请求体限制，网站本身的单图上限为 16 MB，询价附件合计上限为 20 MB。 |
