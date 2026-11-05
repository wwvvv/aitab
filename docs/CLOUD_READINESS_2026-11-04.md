# 云端准备工作完成记录（2026-11-04）

## 真实云测试预检更新

用户已确认原定独立云测试方案，已完成 SSH/服务器、DNS 和 EdgeOne 查询，并将 API 归档安全暂存到新服务器目录，未启动新服务或发布 Makers。实际发现首次 preview 的 production 基线限制，以及原 API 域名与默认端口已被旧服务使用；最小初始化页已完成官方本地构建，新的 API 域名方案待补充确认。最新实际执行与边界见 [云测试预检记录](CLOUD_TEST_PREFLIGHT_2026-11-04.md)，下方保留本地实现与候选验证证据。

## 第二轮补充：浏览器与部署收尾（2026-11-04，北京时间）

第二轮已修复 PostgreSQL 首次初始化的 TCP 就绪判定、API/备份服务失败重试，以及实际浏览器发现的后台登录失败无可见提示问题；同时修复独立 HTTPS 探针装配遗漏依赖、仍使用旧 handler 的问题。**最新完整回归为 489/489 通过**，Vben 类型检查与修复后的构建通过。

最新候选及证据以本节为准，下方首轮记录和旧候选保留用于追溯：

| 内容 | 当前目录/报告（相对项目根） |
| --- | --- |
| 最新 API 候选 | `artifacts/cloud-ready-api-20261104061845579`；4,577 文件，85,098,164 字节 |
| 最新 Makers 候选 | `artifacts/cloud-ready-makers-20261104062146342`；5,384 文件，99,077,652 字节 |
| 最新官方 CLI 构建核验 | `artifacts/cloud-makers-official-build-20261104062254280.verification.json` |
| 修复后后台浏览器 6/6 | `artifacts/cloud-browser-auth-20261104062312324-6d77f5/report.json` |
| 独立 HTTPS 探针 | `artifacts/cloud-https-probe-20261104062034248.verification.json` |
| 部署 unit 与 Bash 检查 | `artifacts/cloud-deployment-units-20261104.json` |
| 第二轮综合证据 | `artifacts/cloud-readiness-followup-20261104.json` |

真实 Chrome 已取得管理员登录/刷新、七个后台页、公共目录、原版前台和创建历史恢复点共 15 项主流程证据。首次主脚本在退出菜单定位超时，原报告的 `passed:false` 保留；随后使用实际头像菜单完成退出补验。修复后的新后台又完成 6 项定向验证：正常登录、刷新、真实退出撤销会话、普通用户 403 的中文可见提示、无后台数据及测试会话清理。没有将旧脚本整体改写为通过。

浏览器使用本地请求接线到候选静态资源、真实 Makers handler、回环 API 与真实 TLS PG；公网证书、EdgeOne 运行态和真实域名浏览器仍未验证。最新 API 的 68 个 JS/MJS 运行模块与首轮逐字节一致，只有 3 个部署文件变化；最新 Makers 的 5,162 个非后台 payload 文件不变。新后台及静态资源也经过官方 CLI 1.6.40 构建核验，48 个公共路由、52 个函数入口、4,480 图标和 221 个后台文件完整。

systemd 模板已改为 API 每 10 秒失败重试、备份每 300 秒失败重试。隔离 Linux 的 `systemd-analyze 255.4` 检查没有报告 unit 指令错误，但因环境缺少 `/usr/bin/node` 返回 1，**不计为完整通过或真实生命周期验收**。Git Bash 语法与项目布局检查通过。

北京时间 2026-11-04 14:24 的保全检查确认 18149 首页和后台仍为 200、容器 healthy、启动时间未因本轮改变；专用测试容器已停止，卷和数据保留。当前候选仍使用占位 Origin、未推送、未云部署、未完成本轮用户体验确认。

独立云测试的参数来源、可审执行步骤和待确认目标见 [云测试交接清单](CLOUD_TEST_HANDOFF_2026-11-04.md)。已有目录访问授权继续有效；尚缺具体云目标确认，不重复请求文件访问权限。

## 以下为首轮实施与验证记录


## 结论与范围

本轮按项目审查建议完成了“可复核的本地云端候选”里程碑：补齐独立 API 启动、当前完整数据库迁移与权限、首个管理员初始化、统一云端路由、公共目录迁移、图标和后台交付、备份与部署模板，并完成自动化及真实隔离 PostgreSQL 验证。

**此记录不代表云端已部署，也不代表真实云环境或新浏览器版本已经通过用户验收。** API、Makers 的候选报告均保持 `readyToDeploy: false`、`cloudDeployed: false`、`browserVerified: false`。2026-11-02 的本地用户验收仍属于当时版本。

本轮使用 `D:\opt\ddlitab`，保持现有 18149 服务和数据库、旧目录及原版 iTab 素材。未部署远端、未切换现有入口、未修改现有用户数据、未建立 Git 仓库或推送代码。PDF/OCR/完整 PDF 组件继续按原决定暂缓。

## 当前架构和完成项

交付路线为：Makers 提供静态前端和签名 HTTPS 转发，Caddy 提供独立 API 的 HTTPS 入口，常驻 Node API 监听本机回环，访问同机回环地址上的专用 PostgreSQL 18。Makers 配置只包含前端 Origin、服务签名密钥及可选 API Origin，不含数据库凭据。

| 模块 | 本轮完成 | 仍需真实环境确认 |
| --- | --- | --- |
| API 启动 | 新增严格 `api` 模式；独立 API Origin、端口、图标与备份目录配置；开启 notesV2 和历史恢复；启动失败和停止时关闭连接池 | 服务器进程管理、域名证书、重启恢复 |
| 数据库 | 基础 schema 与 003—010 共 9 份 SQL、版本 2—10；校验摘要的迁移账本；事务、锁、重复执行；独立 NOLOGIN owner 与受限运行角色 | 在确认的新云端专用库实际执行 |
| 首个管理员 | 仅从私密文件读取密码；一次性初始化；已有管理员或同名账号时拒绝覆盖 | 云端首次执行及账号交付 |
| 路由与数据源 | 48 个公共路由共享声明；后台、便签、历史、站点设置、公共目录和组件请求通过 API；受控帮助/联系跳转 | Makers 平台路由、超时、真实上游网络 |
| 后台能力显示 | `/dtab/admin/capabilities` 反映备份是否启用及 notes/history 能力；新构建正确使用 `/admin/` | 真实浏览器交互验收 |
| 公共目录迁移 | 固定四表白名单、摘要验证、事务、空目标保护、相同导入幂等；新目标注册保持关闭 | 从实际来源导出并导入确认的云端空库 |
| 静态与图标 | 原包验证后改写候选；完整 4,480 个图标；最新 Vben 后台 221 个文件；基础安全响应头 | 实际域名、平台容量、CDN 和浏览器行为 |
| 备份 | 显式配置、TLS、pgpass、PG18 custom archive、归档目录检查、SHA-256、完成后原子落盘；可选第二目录校验复制 | 真实服务器定时、异地挂载、保留周期、告警 |
| 运维 | systemd、Caddy 模板；仅回环 `/healthz`；脱敏请求日志；有限期诊断探针和固定上游探测工具 | 实际服务器部署、监控及平台探测 |

数据库预检覆盖当前 15 张业务表、关键列与运行权限，拒绝会话/管理员身份列和 schema 版本的越权写权限。迁移账本由迁移工具核验，备份恢复验证包含该账本，共 16 张表。当前已有业务能力所需的正常权限继续保留。

公共目录迁移仅包含 `public_websites`、`public_wallpapers`、`public_widgets`、`site_settings`，不包含用户、会话、个人桌面文档、便签或历史记录。目标存在目录数据或非默认站点设置时拒绝覆盖；已自定义但 revision 仍为 1 的站点基本信息也受到保护。

## 验证证据

| 检查 | 结果 | 证据 |
| --- | --- | --- |
| ddli-lite 完整测试 | **486/486 通过**，0 失败、0 跳过、0 todo | WebCodex Job `wc_job_fGrSm60psRZFsaZB`；44,541.5826 ms |
| Vben 类型检查 | 退出码 0 | Job `wc_job_rO0JqXkFbR6gtnMj`；`vue-tsc --noEmit --skipLibCheck` |
| Vben 最终隔离构建 | 退出码 0，22.69 秒；标题和 `/admin/` 资源前缀正确 | Job `wc_job_8lrMNO79Jh1TKoBB`；Makers 交付报告 |
| 真实 PG18.6/TLS 集成 | **7 组通过** | `artifacts/cloud-check-20261104043334-775560/integration-eebc3c7122.json` |
| 恢复后角色与授权 | 新空库恢复后 16 表摘要、NOLOGIN owner、迁移账本复核与运行角色预检均通过 | `artifacts/cloud-recovery-ownership-20261104-final.json` |
| API 正式候选文件核验 | 逐文件大小与 SHA-256、模块路径、根脚本、9 份 SQL、4,480 图标检查通过 | API `.verification.json` |
| Makers 正式候选文件核验 | 原包来源、全部静态文件、48 路由、后台资源、图标检查通过 | Makers `.verification.json` |
| 实际候选启动检查 | 在 API 候选独立副本安装依赖，使用 Makers 正式候选中的 handler；真实隔离 PG TLS；6 项 HTTP 状态符合预期 | `artifacts/cloud-api-package-smoke-20261104.verification.json` |
| 现场保全 | 本轮隔离测试容器已停止，数据卷及文件保留；现有 18149 首页和 `/admin/` 均 200，容器 healthy | `artifacts/cloud-readiness-preservation-20261104.json` |
| 目录规范 | 每批编辑后执行 `node tools/check-layout.mjs` 通过 | 最终聚合报告和任务记录 |

真实数据库集成覆盖：

1. 空库迁移 2—10 及幂等重跑；首个管理员初始化不可重复覆盖。
2. 当前表结构、受限运行角色和证书校验；人为添加敏感列权限时预检拒绝，恢复权限后通过。
3. Makers 签名逻辑、实际本地 HTTP API、PG 数据库串联；登录、便签幂等、历史恢复。
4. 管理员建号与重置密码、旧会话撤销、普通用户后台拒绝、个人便签隔离。
5. 后台发布的网站/壁纸即时体现在公共 API，组件目录、壁纸分类 HEAD 与帮助跳转。
6. 四表目录导出、空库导入、重复导入，以及自定义站点设置拒绝覆盖。
7. 真实 `pg_dump` 生成 56,585 字节归档，第二本地目录摘要一致；恢复到另一新库后，16 张表行数与内容摘要完全一致，源测试库摘要未变。

这一集成使用新建、带专用标签的测试容器，没有连接现有用户数据库。Makers 到 API 的连线在本机模拟，数据库 TLS 为真实验证；它不证明 EdgeOne 到公网 API 的实际 HTTPS、地域网络或平台字段。

候选启动检查的请求为：`GET /healthz`、`GET /website/list`、`GET /wallpaper/list`、`HEAD /wallpaper/main-category`、`GET /widget/list` 均 200，未登录 `GET /dtab/admin/capabilities` 为 401。API 正式候选本身保持原始文件清单，依赖安装和启动在独立副本完成。

04:58 UTC 的现场检查中，旧 18148 端口连接失败；本轮未启动或停止该旧入口，也未把它记作当前可用服务。现有 18149 仍运行先前版本，本轮源代码改动和新后台构建尚未切换到该服务。

## 可复核的交付目录

所有路径均以 `D:\opt\ddlitab` 为根。

| 内容 | 目录/文件 | 规模 |
| --- | --- | --- |
| API 正式候选 | `artifacts/cloud-ready-api-20261104045003334` | 4,577 文件，85,098,096 字节 |
| API 核验报告 | `artifacts/cloud-ready-api-20261104045003334.verification.json` | `passed: true` |
| Makers 正式候选 | `artifacts/cloud-ready-makers-20261104045232912` | 5,384 文件，99,077,526 字节 |
| Makers 核验报告 | `artifacts/cloud-ready-makers-20261104045232912.verification.json` | `passed: true` |
| 最新隔离后台构建 | `artifacts/cloud-admin-build-20261104044612/apps/web-antd/dist` | 221 个交付文件 |
| 聚合验证记录 | `artifacts/cloud-readiness-validation-20261104.json` | 测试、交付、保全和边界 |
| 修改前快照 | `artifacts/cloud-readiness-baseline-20261104041822601` | 本轮源码/文档回溯，不含运行数据 |

Makers 候选静态文件共 5,300 个：原版及适配 599、图标 4,480、新后台 221。后台 HTML 的 15 个资源引用均存在且使用 `/admin/`；候选后台逐文件与最终 dist 相同。

两个候选使用相同图标清单，SHA-256 为：

`2fe8aab9ec1a8d37abfe554bda4fc3d6fd4df11625d73206a8b0f87ccfbe1390`

**Makers 当前使用 `https://preview.ddli.test` 占位 Origin。** 确定真实前端域名后必须重新生成候选，使绝对图标地址和运行配置一致，不能将当前候选直接视为可上线成品。未修改原版素材或旧图标镜像。

## 操作入口与配置衔接

### 仓库内验证与工具

从项目根目录执行维护工具；完整测试在 `source/webos/ddli-lite` 中执行：

```text
node --test "tests/*.test.mjs"
```

项目根目录的入口：

```text
node tools/check-layout.mjs
node tools/cloud-database.mjs --help
node tools/cloud-catalog.mjs export --config runtime/<显式配置>.json --out artifacts/<新归档>.json
node tools/cloud-catalog.mjs import --config runtime/<显式API配置>.json --file artifacts/<归档>.json
node tools/cloud-backup.mjs --config runtime/<显式备份配置>.json
```

`tools/test-cloud-readiness.mjs` 是本轮真实数据库集成脚本，只接受项目中本轮带专用标签的隔离 fixture；其容器现已停止。私密 fixture、连接配置和测试账号仅留在 `runtime/cloud-check-20261104043334-775560/`，不要复制进源码、报告或候选。

### 新服务器的配置对应关系

以下为后续经确认部署时的准备说明，本轮未在真实服务器执行。

`deploy/provision-remote-pg18.sh` 只允许新专用目录、容器、卷和空闲端口，默认库名 `ddli_lite_cloud`、owner `ddli_owner`、运行角色 `ddli_runtime`、回环端口 15439。它要求准备 PG18.6 镜像、Node 24+、Docker、OpenSSL 和 `ss`，随后调用完整版本化迁移工具。这个 Linux provision 脚本做过语法检查，尚未在真实目标服务器运行。

provision 输出的 `secrets/runtime-database.json` 不是 API 配置，必须做字段映射：

| 来源/含义 | API 配置项 |
| --- | --- |
| `runtime-database.json.databaseUrl` | `DDLI_LITE_DATABASE_URL` |
| `runtime-database.json.ca`，证书文本 | `DDLI_LITE_DB_CA` |
| 实际前端 HTTPS Origin | `DDLI_LITE_ORIGIN` |
| 实际独立 API HTTPS Origin | `DDLI_API_ORIGIN` |
| 独立随机 CSRF secret | `DDLI_LITE_CSRF_SECRET` |
| 64 位小写十六进制服务签名密钥，API 与 Makers 对应一致 | `DDLI_SERVICE_KEY` |
| 模式 | `DDLI_LITE_MODE=api` |
| 本机 API 监听端口 | `DDLI_API_PORT=38283` |
| 包内图标目录 | `DDLI_ICON_DIRECTORY=/opt/ddlitab/current/itab-icons` |

`api.config.example.json` 和 `backup.config.example.json` 使用的 preview 库名/角色只是示例，须替换成 provision 的实际参数。数据库 CA 为 API 内联证书文本；备份的 `caFile` 则为文件路径，两者不要混用。实际 API、Makers、备份配置均应放在私密配置位置，不能把示例占位符作为有效配置。

候选根目录含 `tools/cloud-database.mjs`。在已批准的新专用库中，迁移/状态/首管入口分别为：

```text
node tools/cloud-database.mjs migrate --database <库名> --owner-role <owner> --runtime-role <runtime> --config-file <管理连接配置>
node tools/cloud-database.mjs status --database <库名> --config-file <管理连接配置>
node tools/cloud-database.mjs bootstrap-admin --database <库名> --owner-role <owner> --username <管理员名> --password-file <私密密码文件> --config-file <管理连接配置>
```

管理连接 JSON 使用 `{databaseUrl, ca}`。owner 是独立 NOLOGIN 角色，运行账号没有管理角色继承。首管密码仅从文件读取；POSIX 文件权限为 0600，Windows 使用受限 ACL。已有数据但没有本工具账本的 schema 不会被自动接管；需要先核对来源和迁移记录。

### systemd 与 Caddy 路线

当前可审部署模板以宿主机 systemd 启动 Node API 为主，目录约定为：

- 交付目录：`/opt/ddlitab/current`
- API 显式配置：`/etc/ddlitab/api.config.json`
- 备份显式配置：`/etc/ddlitab/backup.config.json`
- 运行账号：`ddlitab`
- API Node：`/usr/bin/node`，需满足 Node 24+
- 备份工具：`/usr/lib/postgresql/18/bin/pg_dump` 和 `pg_restore`
- 持久工作目录：`/var/lib/ddlitab`
- 备份目录：`/var/lib/ddlitab/backups/scheduled`

需预建目录，确认服务账号可读 API 配置/CA、独占拥有 0600 的 pgpass，并可写备份目录。provision 只检查 PATH 中的 Node 和 PG18 容器，不代替这些宿主机路径与权限准备。

API 仅监听回环；Caddy 的域名必须与 `DDLI_API_ORIGIN` 对应，默认示例为 `tabapi.ddli.cn`，代理到 `127.0.0.1:38283`。`/healthz` 只用于本机监督，Caddy 对外返回 404；日志只记录事件、方法、状态和耗时，不记录请求正文、Cookie 或连接凭据。

旧 `Dockerfile.api` 保留为既有备选，其复制范围与回环网络语义尚未在本轮验收，不应按本轮已验证的部署路线使用。

### 备份与恢复边界

`ddli-backup.timer` 模板安排每日 03:30 UTC，并带最多 300 秒随机延迟与补触发。模板已准备，不代表真实服务器定时器已安装或执行。

备份采用运行账号读取专用 schema，保存为 custom 格式并排除 ACL。custom 归档不会因 `pg_dump --no-owner` 而移除所有者信息；恢复时使用 `pg_restore --no-owner --no-acl`，由具有相应 `SET ROLE` 权限的管理连接通过 `--role=<目标owner>` 创建对象，目标数据库须归属该 NOLOGIN owner。恢复完成后运行迁移命令，核验账本并重新授予运行角色权限。依据：[PostgreSQL 18 pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html)、[pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html)。

补充恢复验证已按上述角色处理方式，在同一专用测试容器的新空库实际执行：16 表内容摘要一致、schema/表归属 NOLOGIN owner、9 条迁移账本无需重放，运行角色 TLS/结构/权限预检通过，源测试库未变。证据为 `artifacts/cloud-recovery-ownership-20261104-final.json`；验证后再次停止了该测试容器，保留卷和归档。

默认配置没有 `copyDirectory`。若之后增加异地挂载，先核对挂载点和服务写权限，再添加复制配置；本轮第二本地目录的摘要一致仅证明复制成功，不能证明异地容灾。当前不自动删除历史归档，尚未启用保留周期和空间告警。

要在后台展示云端归档，显式配置成对且不同的 `DDLI_BACKUP_SCHEDULED_DIRECTORY`、`DDLI_BACKUP_MANUAL_DIRECTORY`。未配置时能力接口准确返回归档查看未启用，后台展示对应状态；不为显示“已启用”而创建虚构归档。

## 下一阶段的实际验收门槛

1. 确认 EdgeOne 项目、地域、真实前端与 API 域名，以及独立服务器和数据库资源。用真实 Origin 重建 Makers 候选。
2. 按根 `AGENTS.md` 的“云端部署需用户确认”规则，在完成可审配置和发布清单后取得云端部署确认；本轮目录访问及继续完善授权未被扩大成远程发布。
3. 在确认的新服务器准备依赖、路径和权限，运行专用库迁移及首管初始化，安装 API/Caddy，验证证书、Host、健康检查和重启恢复。
4. 实际测量 Makers → API HTTPS → 回环 PG TLS；临时诊断端点需令牌和到期时间，不加入普通候选。运行固定上游探测，并确认天气、定位等真实服务可用性。
5. 在真实域名浏览器验证登录、退出、CSRF、后台管理、公共目录、便签冲突/同步、历史恢复和图标资源；必要时观察平台实际提供的客户端 IP/地理字段。
6. 完成真实定时备份、独立目标恢复、异地目标可达性和告警；确定归档保留策略。
7. 确认仓库归属及 CI 流程。当前根目录不是 Git 仓库，本轮没有创建仓库、提交、推送或更改主分支。

客户端 IP、会话时长与限流策略本轮没有改变；需要平台证据后再决定。严格 CSP 也未直接强制到原版前端，现阶段只加入已检查的基础安全响应头。原审查中涉及素材授权、第三方服务适用范围的待办仍参见 `CLOUD_GAPS.md`，本轮自动化结果不替代这些确认。

相关进度入口：`PLAN.md`、`CLOUD_GAPS.md`、`FIRST_EDITION_STATUS.md`。原审查条目保留为历史，新旧状态通过日期明确区分。
