# 独立云测试交接（2026-11-04）

## 执行更新

**本轮预检已完成。** API 包已暂存到 `/opt/ddlitab-preview/releases/api-20261104061845579`，摘要核验通过，未启动新服务。当前 CLI 的新项目 preview 需要生产基线，原 API 域名也已由旧服务使用；一次最小初始化 production 与改用 `tabapi-preview.ddli.cn` 的具体修正等待补充确认。详见 [云测试预检与暂存](CLOUD_TEST_PREFLIGHT_2026-11-04.md)。

用户已在审阅下方具体方案后回复“继续下一步”，确认开展独立云测试。目标为 `ddlitab-preview / preview / global`、`tabapi.ddli.cn` 与 `dalios-shanghai`；当前先进行只读项目、服务器和 DNS 盘点。production 发布、Git 推送和既有业务资源变更仍不在本次范围内。以下交接正文保留为确认前的准备快照；“待确认”状态以上述执行更新和 `PLAN.md` 的新记录为准。

## 准备阶段结论（历史快照）

本轮已完成本地云测试候选、官方 CLI 本地构建核验和定向浏览器验证，**尚未部署 EdgeOne 或真实 VPS，也未批准具体云目标**。下一步缺的是对下面这组云测试目标的确认，不是再次申请 `D:\opt\ddlitab` 目录访问权限。

本轮最终证据统一收录到[后续聚合报告](../artifacts/cloud-readiness-followup-20261104.json)。数据库初始化、首管、配置及恢复的详细入口见[云端准备记录](CLOUD_READINESS_2026-11-04.md)。

## 1. 可审交付与验证边界

以下路径均相对于项目根目录：

| 交付 | 当前路径 |
| --- | --- |
| 最新 API 候选 | `artifacts/cloud-ready-api-20261104061845579` |
| 最新 Makers 候选 | `artifacts/cloud-ready-makers-20261104062146342` |
| 最新后台构建 | `artifacts/cloud-admin-build-20261104-round2/apps/web-antd/dist` |
| 独立 HTTPS 探针候选 | `artifacts/cloud-https-probe-20261104062034248` |

本轮新增完成项：

- 部署脚本明确等待 PostgreSQL 的回环 TCP 服务；API 失败后每 10 秒继续重试；备份 oneshot 失败后每 5 分钟重试，两者关闭启动次数限流。Bash 语法及目录检查通过。隔离 Linux 的 systemd 静态检查返回 1，原因是检查环境缺少 `/usr/bin/node`，**不计为 systemd 整体验证通过，真实生命周期仍未验证**。[部署修复证据](../artifacts/cloud-deployment-units-20261104.json)
- 独立探针复用当前 `createApiProbe/onRequest` 与完整最小依赖闭包。3 项定向测试通过，实际装配与导入成功，候选未配置秘密，空配置返回 404；没有访问真实 API 或数据库。[探针证据](../artifacts/cloud-https-probe-20261104062034248.verification.json)
- 真实浏览器发现普通用户登录后台遇到 403 时没有可见提示，已修复 `authLogin` 通知处理。新后台的正常登录、刷新恢复、实际退出，以及普通用户 403 中文提示和无后台数据等 6 项定向检查通过。[浏览器证据](../artifacts/cloud-browser-auth-20261104062312324-6d77f5/report.json)
- 最新全量测试 489/489 通过。最新 Makers 的官方 CLI 本地构建副本核验通过，运行秘密未注入；其范围是本地构建产物，并非平台部署或公网 HTTPS 验证。[官方 CLI 构建证据](../artifacts/cloud-makers-official-build-20261104062254280.verification.json)

旧候选的主浏览器报告虽然已有 15 项通过，但整体 `passed=false`，原因是退出菜单定位超时；退出行为已由后续定向检查补验，不能把旧报告改称整体通过。新浏览器检查使用本地隔离 API/PG 链路，不替代真实 EdgeOne、VPS 或公开证书验证。

既有 18149 首页和后台保持 200、容器 healthy，原启动时间未变化；测试 fixture 已停止，卷保留。本轮未重启既有服务、未写入既有业务数据库。[保全证据](../artifacts/cloud-followup-preservation-20261104.json)

## 2. 已核对的入口

| 项目 | 本轮确认的事实 | 边界 |
| --- | --- | --- |
| EdgeOne CLI | 本机登录工作室为 **D3idea创意工作室**；全局 CLI 版本 **1.6.40**；已核对 `makers deploy --help` | 登录状态不代表目标项目、环境或部署动作已获批准 |
| 部署工具 | WebCodex 的 `edgeone-tools` 插件中 `edgeone_deploy_makers` 工具只接受 path，不能明确指定 env；本轮未用它发布 | 预览发布优先使用能明确指定环境的已核实 CLI |
| Pages MCP | 项目列表初始化失败：`provider_initialize_invalid / not_started` | 没有把失败当作“没有项目”，也没有据此创建资源 |
| GitHub | 只读确认 `wwvvv/ddlitab` 存在且为 private；元数据 default branch 为 main、size 为 0；main 分支搜索返回 0 项 | 未 push；本地没有 `.git`；不能据此宣称仓库已完成代码或 CI 初始化 |
| SSH | 仅执行 `ssh -G dalios-shanghai` 核对本机已有 alias 配置 | 未联系服务器、未读取密钥；该连接尚未确认为本项目云目标 |
| 域名 | 前端仍为 `preview.ddli.test` 占位；API 模板默认 `tabapi.ddli.cn` | API 的实际 DNS/绑定尚未验证；旧兼容记录中的 `web.ddli.cn` 不自动继承为新目标 |

## 3. 执行前待确认的云测试目标

以下是**待确认方案，不是用户已经批准的资源清单**。可确认整组，也可替换相应值。

| 项目 | 待确认方案 |
| --- | --- |
| Makers 项目 | 独立测试项目 `ddlitab-preview`；发布前检查同名项目及本地绑定，确认不会更新其他项目 |
| 发布环境 | 仅 `preview`，不使用默认 production，不做 main 或正式发布 |
| 部署区域 | 方案采用 `global`；如需 `overseas`，先明确替换 |
| 前端域名 | 先取得平台分配的测试 HTTPS 域名，再用真实 Origin 重新组装静态候选 |
| API 域名 | `tabapi.ddli.cn`，确认可用于本项目并完成 DNS、绑定和证书核对；也可指定替代域名 |
| 服务器 | 候选 alias 为 `dalios-shanghai`；需确认可以承载本项目独立 API/PG18，或指定替代目标 |
| 隔离要求 | 上海 API 与独立 PG18；不复用 dalios 的业务数据库、现有服务凭据或已有数据卷；具体新名称、端口和目录先盘点后确定 |

根 `AGENTS.md` 明确要求“云端部署需用户确认”。当前目录访问和继续完善授权已经生效；这里需要确认的是实际云项目、环境、域名与服务器目标。确认前不创建账号、项目、容器、卷或数据库，不发布候选。

独立探针如果需要上线，应另列独立诊断项目及绑定，不得用它覆盖普通 Makers 测试站；当前只交付未配置秘密的探针包。

## 4. 参数来源与发布约束

| 参数 | 来源与衔接 |
| --- | --- |
| 前端 Origin | 平台实际分配并确认的测试域名；用于重新组装 Makers，以及 API/Makers 的 `DDLI_LITE_ORIGIN`。不能继续使用 `preview.ddli.test` |
| API Origin | 确认后的 API 域名；`DDLI_API_ORIGIN`、Caddy 域名和探针目标保持一致 |
| 数据库 URL / CA | 新专用 provision 生成的 `secrets/runtime-database.json`：`databaseUrl` 映射到 `DDLI_LITE_DATABASE_URL`，`ca` 映射到 `DDLI_LITE_DB_CA`。该 JSON 不能直接作为 API 配置 |
| 管理连接与首管 | 管理连接仅供维护命令；owner 为 NOLOGIN，运行角色受限。首管使用私密密码文件，不能覆盖已有管理员或同名账号 |
| 服务签名密钥 | 新生成的本项目专用 64 字符小写十六进制密钥，API 与 Makers 对应一致；不复用既有服务凭据 |
| CSRF secret | 独立随机值，写入 API 的 `DDLI_LITE_CSRF_SECRET`，与服务签名密钥分开 |
| 备份 | 使用同一新专用库和受限运行账号；CA 写入 `caFile` 指向的证书文件，密码放在由服务账号持有的 0600 pgpass 中 |
| 临时探针 | 除对应 Origin/服务签名配置外，需要独立 `DDLI_PROBE_TOKEN` 与 `DDLI_PROBE_EXPIRES_AT`；有效窗口不超过一小时，使用无请求体、无查询串的 POST |

秘密只进入批准目标的私密配置位置；不进入聊天、源码、静态文件、候选或报告。Makers 不接收数据库凭据。

发布命令采用已核实 CLI 的 `makers deploy` 子命令，执行前核对候选目录和项目绑定。必须明确审阅这些参数：

| 参数 | 要求 |
| --- | --- |
| `--name` | 待确认的独立项目名。它可能创建也可能更新项目；不能把指定一个名字当成必然新建 |
| `--env preview` | 必须显式传入；CLI 默认值是 production |
| `--area global` 或 `--area overseas` | 使用确认后的区域，避免依赖隐含默认值 |
| `--skip-ai-gateway-sync` | 必须显式传入，防止 CLI 自动拉取 AI key 并写入本地 `.env` |
| `--json` | 保留结构化部署结果，便于核对项目、环境、URL 和后续证据 |

## 5. 具体目标确认后的执行顺序

1. **先只读盘点目标服务器和云项目。** 核对系统、Node/Docker/PG18 客户端、已有项目绑定、监听端口、目录、容器和卷。发现名称、端口或目录冲突时采用新的独立值，不停改现有服务。
2. **再准备新专用资源与私密配置。** 仅使用确认后的全新目录、容器、卷、数据库和账号；执行完整迁移与首管初始化，并把实际库名、角色、端口和 CA 映射到 API/备份配置。模板默认值不代表服务器上已经存在对应资源。
3. **完成实际 Linux 服务验证。** 以 `ddlitab` 账号核对 `/usr/bin/node`、配置可读性、pgpass 权限和备份目录可写性；验证 systemd 启停、数据库延迟就绪后的 API 恢复、备份失败重试及 Caddy HTTPS。此次才产生真实生命周期证据。
4. **用真实测试域名重组并发布 preview。** 取得平台域名后重新生成 Makers 候选，确认 API/Makers 配置一致，再以明确的 preview 参数发布。必要的诊断探针保持独立、限时，不并入普通站点。
5. **做真实环境验收。** 验证 Makers → API HTTPS → 回环 PG TLS，公共数据、登录/退出、CSRF、普通用户后台拒绝及中文提示、便签/历史、图标；检查平台实际提供的上下文字段和上游可达性。
6. **补真实备份与恢复记录。** 实际执行备份并在另一新空库恢复，确认 owner、迁移账本、运行授权及内容一致。已有本地 16 表恢复证据可作为基线；真实服务器定时、异地目标、保留周期和告警仍需分别确认。

此阶段只做独立云测试，不触发 main/正式发布，不自动初始化或推送 Git 仓库。结果以真实执行日志、报告和浏览器证据更新，不能用本地构建或模拟请求替代云端验收。
