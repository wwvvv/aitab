# 独立云测试预检与暂存（2026-11-04）

## 后续方案评估

用户进一步询问为什么不能复用或替换旧 API。只读核查已确认：旧域名、容器部署与独立 PG 实例具备受控升级基础；本报告中的新域名/新 PG 方案属于可选隔离路线，不是技术必需。推荐先验证旧库接管迁移和原调用方兼容，再决定受控替换。该提问不是线上切换批准，最小生产初始化与新域名方案也尚未执行。详见 [旧 API 升级评估](API_UPGRADE_ASSESSMENT_2026-11-04.md)。

## 当前结果

用户在审阅具体目标后回复“继续下一步”，已授权执行独立云测试。本轮已连接真实服务器、完成项目与入口核对，并把最新 API 包暂存到新的隔离目录。**新 API/数据库尚未启动，Makers 尚未发布。** 原方案遇到两项实测限制，下面的修正方案等待用户确认。

## 已完成

| 工作 | 实测结果 |
| --- | --- |
| SSH 与资源盘点 | 严格主机密钥校验连接成功；Debian 12、4 CPU，盘点时约 1.9 GiB 可用内存、30 GiB 可用磁盘 |
| 新 API 文件暂存 | 4,577 文件、80,638,607 字节压缩包上传成功；远端归档和 assembly manifest SHA256 均一致 |
| 远端交付目录 | `/opt/ddlitab-preview/releases/api-20261104061845579` |
| 当前云项目 | 已登录账户的 china 站点精确查询 `ddlitab-preview` 为 0 个；未创建项目 |
| 最小初始化页 | 已生成且官方 CLI 本地 build/routes 通过；实际输出仅 3 文件、1,125 bytes |
| 既有服务保全 | 旧 DDLI API、旧 PG、dalios API 和 OpenResty 均仍运行，启动时间早于本轮；本地 18149 首页和后台均 200、healthy，启动时间未变 |

暂存仅新建了本项目目录并上传、解包代码，没有安装依赖、创建服务账号/数据库/容器、修改代理或 DNS。源代码本轮未改；此前 489/489 回归仍作为本地实现基线，本轮没有重复执行整套源码测试。

## 两项需要调整的实际约束

### 1. 首次 preview 发布被当前 CLI 的生产基线检查阻止

本机官方 CLI 1.6.40 的实现明确按以下顺序执行：查找/创建项目 → 预览环境检查已有部署 → 要求存在 `UsedInProd === true` 的部署 → 才继续构建上传。新项目会先被创建，再因缺少生产基线退出，因此不能把 deploy 命令用作只读探测。

已登录账户站点是 china，精确同名项目查询成功且为 0 个。另一次 global API 站点查询业务失败，其项目状态仍未知；账户站点与项目加速区域 `--area global` 是不同概念。

该约束来自已安装版本的实际代码，不据此宣称整个平台不存在其他受支持流程。[官方 CLI 文档](https://pages.edgeone.ai/document/edgeone-cli)确认 production/preview 参数及默认 production；具体前置检查见本地审计证据。

### 2. 原 API 域名和默认端口已被旧服务使用

`/opt/1panel/www/conf.d/tabapi.ddli.cn.conf` 已声明该域名并监听 80/443，经 `/opt/1panel/www/sites/tabapi.ddli.cn/proxy/root.conf` 转发到回环 38283。旧 DDLI API、PG18、卷及目录均在使用，默认 38283/15439 已占用。

新 API 可使用盘点时空闲的 38284，新 PG 可使用 15440；创建前仍需复查。80/443 已由现有 1Panel/OpenResty 提供服务，后续应为独立域名新增单独站点，保留原站点和上游，不能直接启动另一套 Caddy 占用端口。

宿主 PATH 和模板固定路径均缺少 Node、PG18 客户端。新服务启用前需准备专用运行时、客户端和实际路径；本轮未修改宿主软件或现有服务。

## DNS 结论更正

Windows 本地解析返回了基准测试/Fake-IP 范围地址，早先的本地地址比较不能作为公网归属或冲突证据。保留原报告，并新增公共 DoH 核对：

- 2026-11-04 14:54（北京时间），Google Public DNS 经验证的 HTTPS 返回 `tabapi.ddli.cn` 一条公网 A，AAAA 为 NOERROR/空。
- `tabapi-preview.ddli.cn` 的 A/AAAA 均为 NXDOMAIN，可作为待确认的独立测试域名候选；这不是已创建 DNS 或获得使用批准的记录。
- 原 API 的公网 IPv4 与 SSH IPv6 字面不同，不证明它们属于不同服务器。服务器侧现有反向代理配置已另行核实。
- `ddli.cn` 的 NS 为 DNSPod 名称服务器。本轮未访问 DNS 账户或修改解析。

## 待确认的修正方案

| 项目 | 具体范围 |
| --- | --- |
| Makers 首次初始化 | 仅在全新 `ddlitab-preview` 项目执行一次 production 初始化；页面只有“DDLI Tab 测试站正在准备” |
| 初始化内容 | 无业务应用、浏览器脚本、函数、API、登录、第三方资源、业务数据或秘密 |
| 完整应用 | 初始化后，完整 DDLI 候选仍仅发布到 preview；加速区域保持 global，Git/main 不变 |
| 独立 API 域名 | 改为 `tabapi-preview.ddli.cn`；核对 DNSPod 权限后新建解析、单独站点及证书 |
| 新服务与数据 | API 回环端口 38284；PG 回环端口 15440；专用账号、配置、容器和卷，保留旧 `tabapi.ddli.cn` 与旧资源 |
| 后续验收 | 取得真实前端 Origin 后重组业务候选；实际验证 Linux 生命周期、公网 HTTPS、浏览器、备份与独立恢复 |

根 AGENTS.md 要求云部署确认。原“继续下一步”已授权原定 preview-only 方案；这里补充确认的是**一次最小 production 初始化和新 API 域名**两个具体变更。确认前不发布该初始化页、不改绑旧 API、不启动新数据库或服务。

待确认的官方初始化输出为 `artifacts/cloud-makers-initialization-official-build-20261104/.edgeone`；唯一公开页面为 `assets/index.html`，247 bytes，SHA256 为 `6b243b852d852fa0f71db85c6f002bf05519b6dc42f1fcd4d04f73491fc002cc`。

## 证据入口

- 聚合报告：`artifacts/cloud-test-preflight-20261104.json`
- 服务器盘点：`artifacts/cloud-server-inventory-20261104.json`
- 上传与远端校验：`artifacts/cloud-server-stage-20261104T0653.json`
- 既有远端服务状态：`artifacts/cloud-server-preservation-20261104.json`
- EdgeOne 查询与实际 CLI 代码：`artifacts/edgeone-preview-target-audit-20261104064700745/`
- DNS 更正：`artifacts/cloud-dns-fakeip-correction-20261104T065423Z.json`
- 初始化页核验：`artifacts/cloud-makers-initialization-20261104.verification.json`
- 本地服务保全：`artifacts/cloud-test-preflight-preservation-20261104.json`
