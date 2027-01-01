# 奥内斯特官网与管理后台

网站使用 Next.js、React、Ant Design、Motion、next-intl 和 PostgreSQL。前台提供[中文](http://127.0.0.1:3000/zh)、[英语](http://127.0.0.1:3000/en)和[日语](http://127.0.0.1:3000/ja)三个版本。[管理后台](http://127.0.0.1:3000/manager/login)可维护轮播图、导航图标、产品与分类、企业动态、素材、询价和网站设置。

## 服务器部署

- **[源码部署教程（宝塔或 Linux）](deploy/SOURCE.md)**。使用 Node.js 24 和 PostgreSQL 18。运行 `bash deploy/pack.sh source` 可生成 `build/honest-source.tar.gz`。新站用 `node deploy/source.mjs install`，已有本机数据用 `node deploy/source.mjs restore 备份目录`。两种方式都先按教程建空库并生成配置。
- [Docker 部署教程](deploy/README.md)使用 `deploy/compose.yaml`。运行 `bash deploy/pack.sh` 可生成 `build/honest-deploy.tar.gz`。

两种包都从当前 Git 提交中选取源码和企业初始资料。用户密码、询价、后台改动和新上传的文件需要单独迁移。

## 本地启动

推荐使用 Node.js 24 和 npm。请安装 PostgreSQL，并确保终端能找到 `initdb`、`pg_ctl`、`psql`、`createdb` 和 `pg_dump`。在项目根目录运行以下命令。

```sh
npm ci
npm run db:local
npm run build
npm start
```

- 首次运行 `db:local` 时，脚本会生成独立的 `.env`，在 `.local/postgres` 初始化数据库，监听 `127.0.0.1:55432`，执行迁移并导入内容。初始管理员账号和密码保存在 `ADMIN_USERNAME`、`ADMIN_PASSWORD`。后台修改密码后，以新密码为准。
- 开发时可用 `npm run dev` 启动。默认端口为 3000，同时只启动一个网站进程。后续用 `npm run db:start` 和 `npm run db:stop` 管理本地数据库。`npm start` 使用最近一次生产构建，修改源码后需重新构建。
- 使用已有 PostgreSQL 时，按 `.env.example` 配置 `DATABASE_URL`、至少 32 个字符的随机 `JWT_SECRET` 和至少 12 个字符的独立管理员密码。新库运行 `npm run db:deploy`。已有内容的库先备份，再执行 `npx prisma migrate deploy`。

## 内容与文件

- 初始内容来自企业提供的 2024 年介绍、设备和零部件照片。导入 10 个分类、43 项产品、226 张图片、3 张轮播图和 3 篇动态。部分产品按照片特征命名，具体规格以图纸为准。
- 网页图片和企业介绍 PDF 已存入 `public/media`。`data/media.json` 记录图片来源和尺寸。若要从原始文件重新生成网页素材，安装 `unzip`，再运行 `npm run assets:import -- "/路径/【开发】[honest]网站素材"`。该命令只更新文件和清单。
- `npx prisma db seed` 导入缺失的初始记录、补齐空缺的默认导航图标，并保留已修改的产品和账号。曾删除的初始产品、分类或动态会被补回。
- 新上传的图片默认存放于 `.local/uploads`，询价附件保存在数据库中。备份时请同时保存数据库、上传目录和运行配置。邮件通知与 OSS 均为可选配置。

## 检查和打包

```sh
npm run lint
npm run typecheck
npm audit --registry=https://registry.npmjs.org/
npm run test:api
npm run test:nav
npm run test:login
```

后三项检查使用已启动的网站，可通过 `BASE_URL` 指定本地地址。导航与登录页测试使用本机 Chrome，可通过 `CHROME_PATH` 指定浏览器可执行文件。导航测试覆盖默认菜单的滚动切页、搜索回车、语言菜单、抽屉及遮罩位置。登录页测试在桌面和手机上延迟加载脚本，检查首次访问和刷新时的表单样式与位置。

升级 Ant Design 时请运行 `npm ls @ant-design/cssinjs`，确认组件库、样式工具和 Next.js 注册器共用同一份依赖，避免首屏缺少主题变量。

运行 `npm run build:dist` 可生成 `build/release`。请在与目标服务器兼容的系统上构建，单独提供运行环境变量和可持久化的 `UPLOAD_DIR`，再从发布目录运行 `node server.js`。发布包不包含本机的 `.env`、数据库和上传目录。数据库导出需要兼容服务端版本的 `pg_dump`。仓库中的旧 `dist` 和 `postgres_data` 保留作历史备份，本地启动和打包均不会读取它们。
