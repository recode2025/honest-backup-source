# 企业门户网站 (Next.js + Alibaba Cloud FC)

这是一个基于 Next.js 构建的企业门户网站，支持部署到阿里云函数计算 (FC)。

## 项目结构

- `src/app`: 页面路由 (首页, 关于我们, 产品展示, 联系我们)
- `src/components`: 公共组件 (Navbar, Footer)
- `s.yaml`: Serverless Devs 部署配置
- `deploy.sh`: 构建和准备部署包的脚本

## 开发

1. 安装依赖:
   ```bash
   npm install
   ```

2. 启动开发服务器:
   ```bash
   npm run dev
   ```

3. 访问 http://localhost:3000

## 数据库配置 (PostgreSQL)

本项目集成了 `pg` 库以连接 PostgreSQL 数据库。

1. **本地开发**:
   创建 `.env.local` 文件并配置以下环境变量：
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=password
   DB_NAME=honest_website
   ```

2. **生产环境 (FC)**:
   在 `s.yaml` 文件中的 `environmentVariables` 部分配置数据库连接信息。
   
   **注意**: 如果使用阿里云 RDS PostgreSQL，建议将函数计算配置在与 RDS 相同的 VPC 下，并在 `s.yaml` 中取消 `vpcConfig` 的注释并填入正确信息，以实现内网高速访问。

## 部署到阿里云函数计算 (FC)

### 前置条件

1. 安装 [Serverless Devs](https://docs.serverless-devs.com/serverless-devs/install) 工具:
   ```bash
   npm install -g @serverless-devs/s
   ```

2. 配置阿里云密钥:
   ```bash
   s config add
   ```

### 部署步骤

1. 运行构建脚本:
   ```bash
   ./deploy.sh
   ```
   该脚本会执行 `npm run build` 并将构建产物（standalone 模式）整理到 `dist` 目录。

2. 部署到 FC:
   ```bash
   s deploy
   ```
   
   部署成功后，会输出访问域名。

## 注意事项

- `next.config.ts` 已配置 `output: "standalone"` 以支持 Serverless 部署。
- `s.yaml` 使用 `custom.debian10` 运行时，通过 Node.js 直接运行 Next.js standalone server。
