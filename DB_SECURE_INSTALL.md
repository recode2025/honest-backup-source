# PostgreSQL 18 安全安装与配置指南 (Ubuntu/Debian)

本指南将指导您在生产环境服务器上安装 PostgreSQL 18，并进行最高级别的安全配置。

## 1. 安装 PostgreSQL 18

在 2026 年，PostgreSQL 18 已经发布。如果您的系统源中没有，请添加官方源：

```bash
# 安装必要的依赖
sudo apt update && sudo apt install -y curl ca-certificates gnupg

# 添加 PostgreSQL 官方源
curl https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor | sudo tee /usr/share/keyrings/postgresql-keyring.gpg >/dev/null
echo "deb [signed-by=/usr/share/keyrings/postgresql-keyring.gpg] http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" | sudo tee /etc/apt/sources.list.d/pgdg.list

# 安装 PostgreSQL 18
sudo apt update
sudo apt install -y postgresql-18 postgresql-client-18
```

## 2. 基础安全配置

### 2.1 修改默认 postgres 用户密码
安装后，默认的超级用户 `postgres` 没有密码（仅限本地 socket 登录）。为了安全，我们需要设置一个强密码。

```bash
sudo -u postgres psql -c "ALTER USER postgres PASSWORD '您的超级强密码_不要用这个';"
```

### 2.2 创建应用专用用户 (最小权限原则)
**千万不要**让您的 Next.js 应用使用 `postgres` 超级用户连接数据库！

```bash
sudo -u postgres psql
```

在 SQL 提示符下执行：

```sql
-- 1. 创建应用专用用户 (替换为您自己的密码)
CREATE USER honest_user WITH PASSWORD 'App_User_Password_Strong_123!';

-- 2. 创建数据库并指定所有者
CREATE DATABASE honest_website OWNER honest_user;

-- 3. 授予该用户对数据库的权限
GRANT ALL PRIVILEGES ON DATABASE honest_website TO honest_user;

-- 4. (可选) 如果需要从 public schema 移除权限以增强隔离
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO honest_user;
```

## 3. 远程连接与安全 (关键)

您希望“本地编译，直接推送到远程”。这有两种实现方式，**强烈推荐方案 A**。

### 方案 A：SSH 隧道 (最安全，推荐) 🛡️
**原理**：不暴露数据库端口到公网，通过 SSH 通道像访问本地一样访问远程数据库。

1.  **服务器配置**：
    保持 `/etc/postgresql/18/main/postgresql.conf` 中的默认设置：
    ```conf
    listen_addresses = 'localhost'  # 仅允许本地连接
    ```

2.  **本地迁移操作**：
    在您的本地电脑（Mac）上，打开一个终端建立隧道：
    ```bash
    # 将远程的 5432 端口映射到本地的 5433 端口
    ssh -L 5433:localhost:5432 user@your-remote-server-ip -N
    ```
    *(保持这个窗口运行)*

3.  **执行迁移**：
    在本地项目目录运行迁移，连接串指向 **本地** 的 5433：
    ```bash
    # .env 或命令行
    DATABASE_URL="postgresql://honest_user:App_User_Password_Strong_123!@localhost:5433/honest_website" npx prisma migrate deploy
    ```

---

### 方案 B：SSL 加密直连 (次选，需严格配置) ⚠️
如果您必须直接暴露端口，必须配置 SSL 和 IP 白名单。

1.  **修改监听地址**：
    编辑 `/etc/postgresql/18/main/postgresql.conf`:
    ```conf
    listen_addresses = '*'          # 允许监听所有 IP
    ssl = on                        # 强制开启 SSL
    password_encryption = scram-sha-256
    ```

2.  **限制访问 IP (pg_hba.conf)**：
    编辑 `/etc/postgresql/18/main/pg_hba.conf`，在文件末尾添加：
    ```conf
    # 仅允许您的办公室/家庭固定 IP 访问 (替换 1.2.3.4/32)
    hostssl  honest_website  honest_user  1.2.3.4/32  scram-sha-256
    
    # 拒绝其他所有公网连接
    # (默认规则通常已经处理，但明确拒绝是个好习惯)
    ```

3.  **重启服务**：
    ```bash
    sudo systemctl restart postgresql
    ```

4.  **本地迁移**：
    连接串需要添加 SSL 参数：
    ```bash
    DATABASE_URL="postgresql://honest_user:pass@remote-ip:5432/honest_website?sslmode=require" npx prisma migrate deploy
    ```

## 4. 总结

为了最高安全性：
1. 使用 **PostgreSQL 18**。
2. 创建**专用用户** `honest_user`，不要用 `postgres`。
3. 保持 `listen_addresses = 'localhost'`。
4. 使用 **SSH 隧道** 进行远程数据库迁移和管理。
