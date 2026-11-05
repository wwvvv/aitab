# 本轮剩余完善与生产交付（2026-11-04）

本轮按用户“继续完善剩余、避免过度设计”的授权，在原 API、PG18 和 Makers 项目内完成三项增量：管理员自助改密、最近备份结果展示、原版历史恢复按钮的加载状态修复。未新建服务、数据库表或通知渠道，未推送 Git、未更新 main。证据总索引：[remaining-improvements-result-20261104.json](../artifacts/remaining-improvements-result-20261104.json)。

## 当前运行版本

| 对象 | 当前结果 |
| --- | --- |
| 前台 / 后台 | [web.ddli.cn](https://web.ddli.cn/) / [web.ddli.cn/admin/](https://web.ddli.cn/admin/) |
| Makers | 原项目 `ddli-web-mvuxg4ch` / `makers-zowchig94sck`；`mainland` / `ap-shanghai`；唯一生产 `dpyir9uw8fo1` 为 `Production / Success`，项目指针及域名一致 |
| API | `ddli-independent-api:remaining-20261104t125207876z`；镜像 `sha256:c801ca52be86eb542566a0086586e3f7b555cd50b84d15f05bfd9f1f66675f3a`；13:08:06 UTC 启动，healthy；本次切换维护 1 秒 |
| 数据与服务 | 本次没有执行数据库迁移；生产配置字节未变，严格 loopback 数据库 TLS 和图标映射保留；原 PG 及其他 4 个服务的镜像、启动时间未变 |

API 切换证据：[remaining-api-cutover-20261104.json](../artifacts/remaining-api-cutover-20261104.json)。[当前部署控制台](https://console.cloud.tencent.com/edgeone/pages/project/makers-zowchig94sck/deployment/dpyir9uw8fo1)。

## 完成内容与验收边界

| 改动 | 已完成的验证 |
| --- | --- |
| 管理员自助改密 | 后端定向 33/33、隔离真实 PG 4/4；新后台类型检查及真实浏览器 6/6，涵盖确认不符、旧密码错误、成功改密、旧会话失效、新密码登录及空表单重新打开。生产另验路由 2/2、后台只读 UI 4/4：登录后打开三个空密码字段并取消，备份页读取成功，鼠标退出后 session 401。**生产首管密码未修改，未填或提交改密表单。** |
| 最近备份结果 | 保留 `last-success`，新增简短 `last-run.json`（状态、时间、固定阶段、退出码），不记录原始错误或秘密。后台在最近执行失败时显示“最近备份失败”和时间；缺失标记兼容旧环境。6/6 定向测试及隔离脚本成功/失败各一次通过，后一次失败没有覆盖旧成功记录。宿主真实备份成功，状态文件 UID 1000 可读、权限 600。 |
| 历史恢复加载按钮 | 复用原有加载状态禁用保存/恢复，避免列表已显示但会话刷新尚未完成时误点。14/14 定向测试通过；新 native 与上轮相比仅 `chunks/backup-BCGNMKgB.js` 变化，593 份原版输入未改。隔离浏览器已完成创建和三范围恢复；最终生产原版 UI **5/5**，完成创建、确认恢复、自动重载及再次刷新后的桌面、便签和待办保留，四项清理均为 true。 |

原生产组合报告已有 **6 项业务检查成功**，涵盖普通账号权限、桌面/待办持久化、Notes V2、三范围历史恢复、后台新建网站到前台可见后下架、原版登录重载。该报告随后在历史 UI 控件超时，**整体仍保留 `passed:false`**；缺口由最终部署的独立 5/5 历史 UI 报告补齐。隔离历史续验也保留此前因测试名称超过原版 20 字符裁剪规则产生的失败，不改写旧结果。生产最终保全为 3 个成员、1 个管理员、注册关闭；专用验收成员已禁用且未撤销会话数为 0。

公网后台 4/4 验证读取的是 **13:04:27 UTC** 的成功备份标记；没有把它算作下述 13:42 最终归档的浏览器验证。前一发布的 7 页后台、4480 个包内图标和 6 个公网图标抽样继续按原报告范围保留，不外推为本轮逐页或逐图重测。

## 备份与保全

每日北京时间 03:30 的现有 systemd timer 保持 enabled/active。最终服务实跑及运行 UID 读取确认 `last-run = success / complete / 0`，时间为 **2026-11-04 13:42:24 UTC**。归档：

- 文件：`scheduled-20261104T134224Z-3186016.dump`，**706,092 字节**。
- SHA-256：`32f85822bfd32d6e14364df38648c847a3c633b8281df179d33227b28981caa2`。
- dump、校验文件及当前配置私密副本已复制至 `D:\opt\ddlitab\runtime\frontend-release-20261104\remaining-20261104`，SHA 匹配，ACL 仅当前用户与 SYSTEM；未删除任何归档。

**这个最新归档没有重复做恢复演练。** 16 表数据、所有权及 ACL 一致的真实恢复属于此前 API 阶段归档 `scheduled-20261104T084422Z-3108028.dump`，证据独立保留。当前离机复制为一次实际操作；每日自动异地目标、留存/清理策略与外部失败通知仍未配置。后台失败提示已完成，不等同于外部告警。见[最终备份保全报告](../artifacts/remaining-final-backup-preservation-20261104.json)。

## 平台历史与回退边界

最终完整平台回读 **21/22，`passed:false`** 保留原样：最早的 `dpbk49hqjhy0` 记录仍在，但已变为 **Invalid**，不能再称为可直接回退的 Success 版本。当前生产、项目指针、mainland、域名和紧邻回退点均正确，另立的当前发布门禁 **9/9 通过**。

当前确认的直接回退参考为 **`dp01d7o628ou`（Success、非当前生产）**；前一 API 容器 `ddli-independent-api-before-remaining-20261104` 已保留为停止状态、restart=no。此次未实际执行回退。若以后恢复不含 `/itab-assets/` 的更早前端包，须同时关闭 API 图标映射，不能只回退前端。

最终 Makers 官方候选为 `artifacts/remaining-makers-history-official-20261104-web`，已按官方构建重建静态元数据及函数；源 manifest SHA 为 `87ae9056106d81af239d9525e7c5b8ee2b34410066fd263386d4f680b4abd4f8`，函数 bundle SHA 为 `43094f13d874ab12f61aaa8208a68d0fe161e8bcb86f59b43df8cf64ef08b902`。新改密路由在交付函数内。历史按钮适配器不属于 API 运行输入，因此该静态修复没有重复构建 API。构建报告中的“尚未部署/待浏览器验收”为构建时快照，实际结果以本报告及发布后证据为准。

## 证据入口与后续

| 证据 | 范围 |
| --- | --- |
| [最终候选核验](../artifacts/remaining-history-release-candidates-20261104.json) | API、native、Admin、Makers 输入及逐文件摘要 |
| [后端改密](../artifacts/admin-self-password-backend-20261104124940515.json)、[隔离改密 UI](../artifacts/cloud-browser-password-20261104125613812-7a536d/report.json) | 33/33、真实 PG 4/4、真实浏览器 6/6 |
| [备份状态验证](../artifacts/backup-last-run-validation-20261104.json)、[宿主实跑](../artifacts/remaining-backup-host-validation-20261104.json) | 隔离成功/失败及生产成功状态 |
| [原生产业务记录](../artifacts/production-business-20261104-20261104T124358127Z/report.json)、[生产历史补验](../artifacts/production-history-ui-followup-20261104-ready-buttons-20261104T133956895Z/report.json) | 原 6 项成功且整体 false 保留；最终历史 5/5 |
| [改密公网路由](../artifacts/remaining-password-public-route-20261104.json)、[生产后台只读 UI](../artifacts/remaining-production-admin-readonly-20261104133936120/report.json) | 2/2、4/4；首管未改密 |
| [完整平台回读](../artifacts/remaining-frontend-platform-readback-20261104.json)、[当前发布门禁](../artifacts/remaining-frontend-current-release-gate-20261104.json) | 21/22 的历史边界与当前 9/9 分开记录 |

现有旧标签页可刷新一次后使用新的历史控件；全新浏览器验证不证明旧页内已加载的脚本自动替换。剩余优先项为选择常驻异地备份目标、落实原定 Git/main 发布流程，以及单独验证访客定位；手动城市选择可继续使用，PDF 仍按用户决定暂缓。来源 IP 限流、会话时长决策、外部监控及其他故障场景仍保留在[缺口清单](CLOUD_GAPS.md)。

本次是已授权的增量维护和现有 Upload 项目发布，**不把此前一次手动发布例外改为永久规则**；原计划的开发分支、用户验收后合并 main、Makers 跟随 main 发布仍待配置执行。工程验收范围按上表证据记录，用户整体体验确认另行保留。
