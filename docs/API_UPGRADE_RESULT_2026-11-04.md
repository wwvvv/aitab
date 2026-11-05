# 原 API 受控升级结果（2026-11-04）

> 阶段说明：下文保存前端发布前、北京时间约17:06图标兼容收尾后的API升级快照。后续新前端已于19:50发布，首管ddliadmin已初始化并通过登录/7页读取/鼠标注销；19:55同一API镜像重新启用图标，20:00最终游客浏览器验证通过。当前状态、最新备份与证据以[新前端生产交付报告](FRONTEND_RELEASE_2026-11-04.md)为准。本文正文中的“尚未发布、首管为0、图标关闭”等仅指该阶段，不再作为最新状态。

## API升级阶段结论（前端发布前）

已按用户“继续”的授权，把原 `tabapi.ddli.cn` API 升级到当前版本。成功切换发生于北京时间约16:40，维护窗口5秒。继续使用原 Docker/1Panel 入口、原 `ddli-remote-pg18` 实例和 `ddli_lite_preview` 数据库；原五张表的数据摘要在停写后的迁移前后完全一致。

生产 API 与数据库已升级；Makers 新前端尚未发布，首个生产管理员尚未初始化。不能把本次后端升级当作新版网站已经完整上线或新增量已获用户体验验收。以下是实际完成状态，取代此前“需要新域名、新永久PG、新Makers项目”的实施建议。

## API升级阶段部署快照

| 项目 | 阶段完成时的值 |
| --- | --- |
| API域名 | `https://tabapi.ddli.cn` |
| 站点Origin | `https://web.ddli.cn` |
| API容器 | `ddli-independent-api`，running / healthy；图标兼容配置收尾后启动于2026-11-04 17:06:23北京时间 |
| API镜像 | `ddli-independent-api:upgrade-20261104080938428` |
| Image ID | `sha256:dc445d60c88238dcdecabc402ef9b48646015241678224c8cf6cfea6237b2e45` |
| Node | v24.19.0 |
| API监听 | `127.0.0.1:38283`，保留原反向代理上游 |
| PG | 原 `ddli-remote-pg18`，PostgreSQL18.6；API通过回环15439连接 |
| 旧容器 | `ddli-independent-api-rollback-20261104`，已停止并保留 |
| 旧镜像 | `ddli-independent-api:20261029` 和额外 rollback 标签保留 |

保留原运行角色密码、HMAC服务密钥、CSRF密钥及精确站点Origin。新增可选 `DDLI_LITE_DB_TLS_NAME`，用于校验现有证书的原DNS/IP身份；TCP仍强制回环，CA链与SAN验证始终开启。维护CLI使用对应的 `tlsName`。没有轮换证书或关闭TLS校验。

容器继续使用非root node用户、只读文件系统、256MiB内存、删除能力集与 no-new-privileges。新增健康检查及Docker日志轮转（10MiB×3）。公网 `/healthz` 在此站点的反向代理中精确返回404，本机健康接口200；其他API路径的上游保持原值。

另发现并修复原有的服务器校时问题：原服务器比调用方慢约55秒，超过HMAC的30秒窗口。安装并启用标准 `systemd-timesyncd` 后，同步状态为yes，旧站请求由空403恢复为正常未登录401；没有放宽签名时间窗口。

### 旧前端图标兼容收尾

最终跨层检查发现：新API启用图标镜像时，会把桌面、默认模板及部分公共JSON的图标改为 `https://web.ddli.cn/itab-assets/…`，而旧Makers发布尚未带这些静态文件。默认模板中的一个实际图标严格HTTPS检查为404；API网站目录中80处地址已被改写。这是本轮发现并实际修正的配置顺序问题，不能把图标文件已在镜像中当成旧前端已可访问。

已从生产私密配置中删除唯一的 `DDLI_ICON_DIRECTORY` 键，并在17:06对同一新版镜像做一次受控重启；其余配置逐项保持相同，未做数据库写入。容器重新healthy，4项API读取复验通过，网站目录80处及组件12处恢复原图标地址、镜像地址为0；原样例图标严格HTTPS为200。本机health200/ready、公网health404保持。上述最初升级的5秒维护窗口不包含这次后续配置重启；此次重启命令到验证完成为6秒，不将该时长直接当作用户请求中断时长。

只读检查确认生产documents为0、已存桌面/站点设置/网站/组件中未发现该镜像前缀；现有两条会话均在本轮升级开始前已到期。关闭图标配置也会关闭桌面PUT的反向地址归一化，因此只用于旧前端过渡期；4,480份图标仍保留在镜像和新Makers候选中，应在新前端静态资源实际可达后再启用映射。未宣称或操作客户端缓存清除。

启用/关闭图标的私密配置均已保留；最新关闭版本额外复制到本机 `runtime/remote-api-upgrade-20261104/api-config.after-icons-disabled.private.json`，远近SHA一致且Windows ACL仅允许当前用户与SYSTEM。证据为 `artifacts/old-api-icon-compatibility-fix-20261104.json` 与 `artifacts/old-api-current-config-off-server-copy-20261104.json`。

## 数据库与公共数据

显式 `adopt-v2` 首先验证PG18、专用schema、角色、完整五表结构、默认表达式、约束、索引、触发器与权限，才在同一事务内建立v2账本、执行003–010并授予最小运行权限。默认迁移仍拒绝没有账本的未知旧库。

标准基线结构SHA256：`98b6471c7e4306622ca6014476b403ab4b089000875204e51d2f003e480bd6ff`。原库与备份恢复出的克隆均匹配这一独立生成的基线。

当前为15张业务表加1张迁移账本。`schema_version` 继续为2；`schema_migrations` 记录2–10共9条，待执行迁移为空。原members、sessions、documents、login_buckets、schema_version五表的数据摘要完全保持。原用户没有被自动提升为管理员，也没有改密码或写入生产测试内容。

仅从本地导入已批准的公共数据和网站设置：

| 数据 | 入库条数 | 已上架 |
| --- | ---: | ---: |
| 公共网站 | 4,423 | 4,420（3条原测试记录保持下架） |
| 公共壁纸 | 1,328 | 1,328 |
| 公共组件 | 45 | 25（其余20条保持下架） |
| 网站设置 | 1 | 注册保持关闭 |

没有从本地复制个人账号、会话、桌面或便签到生产库。现有生产库原成员为1、会话记录为2；这是记录数量，不是活跃用户数。生产 `administrators` 仍为0，首管配置属于下一步网站交付。

## 实际验证

| 验证 | 结果与边界 |
| --- | --- |
| 完整源码回归 | 500/500通过，fail/skip/todo均0；相关API源码哈希在验证期间稳定 |
| 真实PG18接管 | 12/12通过，包括非标准旧库拒绝、失败事务回滚、旧账号登录及权限 |
| 新API克隆业务验收 | 9组、79次请求通过，覆盖旧协议、便签V2、历史恢复、幂等、冲突、隔离、改密/停用与退出 |
| 最终镜像重启续验 | 5组、17次请求通过；已保存便签、待办和历史保留，同值写入与revision回读通过 |
| 旧runtime回退兼容 | 5组、20次请求通过；原成员/文档/会话与账本保持；只使用克隆专用连接适配器，未直接运行硬编码旧入口 |
| Linux镜像 | 非root、无网络、只读环境核验4576个运行时payload、4480图标、9迁移及依赖版本 |
| 最终公网API | 9/9通过；TLS1.3、证书链及主机名严格验证；3个目录200、4个未登录入口401、无签名403、公网health404 |
| 旧前端图标兼容 | 关闭尚无静态资源支撑的API图标改写；同镜像重启后4项API读取、原图标及内外health复验通过，无数据库写入 |
| 服务器真实上游出站 | 4/4已执行目标通过：Open-Meteo预报、空气质量、城市搜索和iTab天气图标均200；第五个IP定位目标未请求，不构成访客定位验证 |
| 备份恢复 | 实际升级库归档恢复到隔离PG，16表数据摘要、数据库/schema/table所有权和表/列权限全部一致 |
| 保全 | 原PG、dalios和其他业务容器启动时间未变；18149首页/后台200、容器healthy；演练容器已停止、卷保留 |

生产公网验证没有登录用户账号或做业务写操作。真实登录与保存操作在隔离克隆完成。原Makers前端的三个旧读取入口仍返回正确的未登录401JSON。

上游检查直接在原上海服务器以最终镜像、host网络、只读临时容器执行，未挂私密配置或访问数据库；固定合成坐标，7秒单项超时、64KiB响应上限、禁止重定向、严格TLS且没有重试。4项通过不能外推为所有原站工具或平台geo/IP已经验收。

## 备份与恢复安排

- 服务器保存了升级前配置、原容器参数、原镜像、初始备份和停写后的最终备份。
- 已通过systemd服务实际执行备份，并启用 `ddlitab-api-backup.timer`：每天北京时间03:30，最多延后120秒。当前观测的下一次为2026-11-05 03:30:55。
- 已验证的升级后归档为 `scheduled-20261104T084422Z-3108028.dump`，657,946字节，SHA256 `d3fddf1dd2558c020134cf84543c307380f92251aad40913c9d80eb77f26bae0`。
- 该归档已实际恢复，16表数据和访问权限一致。恢复发生在临时克隆中，没有覆盖生产库。
- 升级前后数据库备份和API配置另存于 `D:\opt\ddlitab\runtime\remote-api-upgrade-20261104`，Windows ACL已限制，并核对数据库归档SHA。
- API的实际UID1000已成功读取备份目录、归档清单和校验过的归档文件。HTTP权限仍由管理员检查控制。

当前每日自动任务保存在服务器；本次异地副本是已完成的人工受控复制，不代表已配置每日异地复制。自动异地同步、留存策略和失败告警尚待后续落实。

切换脚本先确认公网503再停旧API、备份和迁移；验证新API后才恢复流量。切换前启动失败可以保留已升级schema、恢复原容器及其原配置。新版接受业务写入后，不承诺只换旧镜像即可无损回退；尤其Notes V2数据与旧apps便签快照可能分叉，届时需先停写保全并另行评估。

## 新前端的具体交付边界

现有Makers项目已确认，无需新建：

- 项目名：`ddli-web-mvuxg4ch`
- ProjectId：`makers-zowchig94sck`
- Area：`mainland`
- 当前production：`dpbk49hqjhy0`，仍为原发布
- 域名：`https://web.ddli.cn`

线上 `/admin/` 仍为404。新前端候选基于锁定的iTab2.3.31原包，包含Vben后台、4480图标和新增函数路由，已按真实Origin重建并通过官方CLI构建及逐文件检查：

`D:\opt\ddlitab\artifacts\cloud-existing-makers-official-20261104-web`

生成结果包含5300静态文件、52函数、48公共入口。源manifest SHA为 `b080794e6f94e4f0e7c2184576542ead121c4ee078530c5f7db6d4736fd9e99e`。平台实际新路由与公网浏览器完整验收须在新前端发布后完成，不能用本地构建通过替代。

现有项目为Upload类型，已有明确的prebuilt上传命令，尚未执行。用户原计划要求main发布流程，并要求正式发布/main变更单独批准；本轮没有Git推送或main更新。若选择把此候选直接上传到原项目，需要明确批准这一次手动生产发布；否则应先落实原定Git/main发布流程。首个生产管理员也需在该阶段配置，不能把原账号自动提权视为已完成。

## 主要改动文件

数据库：`source/webos/ddli-lite/src/cloud-database.mjs`、新增 `legacy-v2-schema.mjs` 及对应单元/真实PG测试和规范结构fixture。

容器与TLS：`source/webos/ddli-lite/deploy/Dockerfile.api`、`scripts/assemble-vps-api.mjs`、`src/config.mjs` 及交付/TLS测试。修复Docker交付遗漏维护工具与图标的问题。

维护工具：`tools/backup-existing-api.sh`、`ddlitab-api-backup.service`、`ddlitab-api-backup.timer`、`cutover-existing-api-20261104.sh`、`rehearse-existing-api.mjs`、`rehearse-legacy-api-rollback.mjs`、`verify-upgrade-image-persistence.mjs`、`verify-production-backup-restoration-20261104.mjs`。

所有配置和数据库归档均留在私有目录，未加入源码或公开候选。

## 证据索引与中间结果

主要证据（项目根下）：

汇总索引：`artifacts/old-api-upgrade-result-20261104.json`，引用16份成功门禁报告并固定各报告SHA256，明确区分backendUpgradeCompleted与wholeProjectProductionCompleted；历史失败诊断另行保留，不进入成功门禁集合。

- `artifacts/old-api-controlled-cutover-20261104-retry1.json`
- `artifacts/legacy-v2-adoption-unit-regression-20261104.json`
- `artifacts/legacy-v2-adoption-postgres-20261104.json`
- `artifacts/old-api-clone-callers-20261104.json`
- `artifacts/old-api-final-image-persistence-20261104.json`
- `artifacts/old-api-upgraded-clone-rollback-20261104-retry1.json`
- `artifacts/cloud-api-upgrade-20261104080938428.image-verification.json`
- `artifacts/old-api-production-public-readonly-20261104-final.json`
- `artifacts/old-api-post-upgrade-backup-restoration-20261104.json`
- `artifacts/old-api-daily-backup-finalization-20261104.json`
- `artifacts/old-api-upgrade-final-preservation-20261104.json`
- `artifacts/cloud-existing-makers-official-20261104-web.verification.json`
- `artifacts/old-api-production-makers-boundary-20261104.json`
- `artifacts/old-api-server-upstream-outbound-20261104.json`
- `artifacts/old-api-icon-public-precheck-20261104.json`
- `artifacts/old-api-icon-runtime-precheck-20261104-retry1.json`
- `artifacts/old-api-icon-compatibility-fix-20261104.json`
- `artifacts/old-api-current-config-off-server-copy-20261104.json`

保留了未通过的中间结果：首次维护探测在代理重载生效前退出，自动恢复且未停旧API/迁移数据库；增加有界等待后成功。旧runtime演练最初误把JSONB对象键重排当内容变化，修正语义比较后成功。公网health最初403，精确代理规则后最终404。备份恢复准备中的SQL断言错误发生在克隆库改名前，修正后完成真实16表恢复。没有将这些原始失败记录改写为通过。图标诊断初次在HTTPS响应结束后读取已释放socket的TLS状态而抛错，未执行任何配置变更；改为响应头到达时读取后，确认问题并完成修复，初次记录同样保留。
