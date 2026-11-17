# GoTab 完整同步机制研究

研究日期：2026-11-16。对象：[gotab-personal 固定提交 feb0902e0d4b8f317487c213b09cdc7728dfb353](https://github.com/dengxiwang/gotab-personal/tree/feb0902e0d4b8f317487c213b09cdc7728dfb353)。本次只研究，未修改 AiTab 产品代码、数据库或运行配置，未部署云端。

## 1. 结论

GoTab 的同步不是一个登录选择框，而是 **本地状态持久化 + 自动保存 + 模块级增量上传 + 乐观版本检查 + 事件触发条件拉取 + 冲突解决 + 本地/云端历史恢复**。

它不是逐字段实时协同或 CRDT。合并以某一端为准，补入另一端独有项目；单端删除的项目可能重新出现。不能把这种合并直接套到 AiTab 的 notesV2 增量协议。

它也并非“所有不一致都询问”“覆盖前一定备份”：部分时间戳分支直接采用云端，并传入 `skipBackup:true`。借鉴时应保留 AiTab 已有的显式确认、取消和覆盖前恢复副本，不应照搬这一行为。

证据分级：
- **静态事实**：固定发布 JS 的实际调用与条件分支；未在浏览器执行第三方前端。
- **运行事实**：原版 Linux amd64 后端在独立、无网络 Docker 容器中的接口实测。
- **未知**：当前线上部署、后端完整源码、数据库内部事务实现、未执行的浏览器故障场景。REA MCP 未挂载；以下是本地原包锚点，不是 REA Evidence ID。

## 2. 正常同步链

### 本地修改 → 自动上传

1. Redux 中间件识别需要保存的状态变化，通过 `Wd`/`Mf` 提取可保存数据；不是把整个运行时 store、token 或任意页面内存一股脑上传。
2. 500 ms 防抖；数据没有实际变化时不重复生成相同保存操作。
3. 已初始化、有 token、未设置站点默认数据、没有同步暂停/冲突锁时，调用自动上传 `ad`。本地快照也由该保存链生成。
4. 已有可信同步基线时，按模块计算哈希，构造 `modules` 与 `removedModules`。这是**模块整体替换**，不是 JSON 字段补丁。
5. 无可用基线或几乎全部模块变化时走完整 `/api/user/push`；增量走 `/api/user/pushModules`。增量接口 HTTP 404/405/501 时清除增量基线，回退完整上传。
6. 只有成功确认后才更新已确认版本/哈希；请求仍须属于同一 token、账号和服务端。旧自动请求会被中止，但中止不代表服务端没有执行，因此代码保留少量未确认候选，后续可拉取核对。

证据：`backupDataUtils-BJVD2Tfe.js` 的 `Cf=Zt({delay:500}`、`ku`、`Zu`、`td`、`ad`、`Mf`；精确锚点见第 8 节。

### 云端变化 → 本机拉取

首页控制器 `Vq` 有 `idle / initializing / awaiting-decision / ready / pulling` 状态。

初始化后，以及窗口 focus、网络 online、页面恢复 pageshow、visibilitychange 和同步通知事件发生时，合并为 120 ms 延迟的检查。只在适当状态、页面可见及有有效会话时发起拉取。不是固定周期高频下载整份数据。

`pullWT` 可以携带 `knownTimestamp`、`knownDataHash`。服务器返回 `notModified:true` 时无需完整数据；本地基线不足以接受该结果时，客户端还有重新取完整数据的路径。返回期间本地 revision、账号、token、服务地址变化时，不能无条件把旧响应应用到当前状态。

在所查首页控制器与同步核心中未发现 WebSocket/EventSource；这不等于证明整个发布包不存在其他用途的连接。

## 3. 版本与并发协议

| 接口 | 主要请求 | 用途 |
| --- | --- | --- |
| `POST /api/user/push` | `data, timestamp, baseTimestamp` | 完整数据保存 |
| `POST /api/user/pushModules` | `modules, removedModules, timestamp, baseTimestamp, baseDataHash` | 模块增量保存 |
| `GET /api/user/pullMeta` | Authorization token | 只读当前版本与整体哈希 |
| `GET /api/user/pullWT` | 可选 `knownTimestamp, knownDataHash` | 完整或条件拉取 |
| `GET /api/user/getBackupList` | Authorization token | 云端历史列表 |
| `POST /api/user/getBackupData` | `backupId` | 取某个云端历史的数据 |

这里的路径来自该固定包；服务地址可配置，不能推定为某个固定在线域名。请求 `Authorization` 直接携带该应用 token，不应擅自加 Bearer 前缀。

`timestamp` 同时承担版本标记作用；客户端确保新值大于基线，不能把客户端时钟较新直接理解为数据必然正确。`baseTimestamp` 是预期云端版本，增量还带 `baseDataHash`。

**实测冲突为 HTTP 200 + JSON `code:409`；未登录也可为 HTTP 200 + `code:401`。** 只检查 HTTP 成功会误判保存或鉴权成功。客户端包装器同时检查业务码。

增量发生版本冲突时，客户端可查询元数据；若只有时间戳改变、内容哈希仍与基线一致，可以使用新版本重试。内容不同不能这样跳过冲突。

HTTP 503 维护响应有专门的 `Retry-After` 等待逻辑，默认 5 秒，受 abort、会话与本地版本约束。这不是所有网络错误的通用无限重试保证。

## 4. 登录与冲突解决

### 登录顺序

登录成功 → 暂停自动推送 → 记录账号 key 和 token → 更新用户信息 → 比较本机与云端。

登录比较传入 `allowAutoPush:false`、`includeEmptyRemote:true`、`keepLockOnFailure:true`：空云端也参与比较，失败不应正常解锁自动上传。

### 并非总是弹选择框

`kl` 按本地 revision、等价数据和两端时间戳分支处理：
- 请求期间本地发生变化时，不等价数据在禁止自动上传的登录路径进入冲突。
- 云端时间戳小于本地且内容不同，可进入冲突。
- 其他部分分支直接恢复云端，使用 `skipBackup:true`。

因此，不能宣称 GoTab 登录时始终先询问，也不能宣称直接采用云端之前必定保留恢复点。

### 三种解决方式

- **上传本地**：把当前本地作为要提交的版本。关闭弹窗与上传不是同一原子动作，不能把弹窗消失当作云端保存成功。
- **使用云端**：恢复云端并记录基线；该路径也存在跳过备份的调用。
- **合并数据**：明确选择本机或云端作为优先版本，再补充另一端独有内容。

主冲突框禁止关闭图标、遮罩关闭和键盘关闭；所查主界面未发现取消按钮。合并子界面的返回只是返回选项页。可合并时“合并数据”为 primary 按钮，不可把视觉优先级说成已自动选择某端；合并方向起初未选。

### 合并规则和失败边界

优先端决定设置、顺序及同 ID 内容。另一端独有分组、卡片、Dock、股票、符合条件的笔记补入；卡片递归处理文件夹，股票按 code、笔记按 id。部分自由拖拽坐标会移除，恢复默认位置。

这是双版本并集式合并，没有证明以共同祖先计算删除墓碑：**单边删除可能复活**。

笔记云同步标志未定义或 true 视为开启；优先版本关闭时合并结果笔记数组为空。界面声明本机私有笔记不上传，但这段逻辑不能单独证明所有本地笔记存储路径的完整保留行为。

合并前检查本地 revision/内容并写入本地 IndexedDB 备份，备份失败不继续。随后带 `baseTimestamp` 上传；确认成功且本地没有再变化，才应用合并结果。云端已成功而本地变化/恢复失败时，可能暂时两端不一致，要求重新获取。前端并不构成跨浏览器、网络及本地数据库的分布式事务。

## 5. 离线、账号与跨标签

- 本地可继续持久化；重新 online、focus 或显示页面会触发同步检查。所查代码不足以证明存在可重启恢复、逐条确认的离线操作日志；不要把本地存储等同于“离线每个操作最终恰好上传一次”。
- 账号 key 取 `userId ?? id ?? user_id ?? username ?? token`。版本/暂停状态有账号关联，请求也检查 token 与账号归属；这不等于完整的按账号物理分库。
- 会话失效处理会清理 token、用户信息、部分同步状态，之后可能恢复默认数据。未逐一执行所有主动退出/切换账号界面，不能据此断言每个入口的服务端撤销行为。
- 历史使用 `BroadcastChannel('gotab-history-sync')`，不可用时退回 localStorage 事件；维护 entries、删除墓碑、reset 时间等来抑制旧消息。这是**本地历史元数据同步**，不是云端全量数据实时广播。
- 未证明所有标签的登录过程有全局互斥，也未证明任何历史记录都能作为账号安全边界。

## 6. 备份、恢复与导入导出

本地快照位于 IndexedDB `gotab-history-snapshots` / `snapshots`，记录含 `snapshotId,timestamp,userId,data,version:1`。列表最多 21 条，界面区分当前节点与历史节点，并写“20 条数据节点”。被移出列表的快照异步清理，不能保证失败时已经物理删除。

数据库、store 和通道名称固定，并非按账号建库。恢复界面对非空且不同的 userId 拒绝操作；空 userId 不触发该检查。这是前端防误操作，不是存储访问控制。

另有短时撤销机制，保留操作前模块数据，约 8 秒窗口；不同于持久历史。所查范围未发现 redo，不据此声称全包绝无 redo。

云端回退：读取历史列表 → 按 backupId 获取数据 → 通用恢复函数 → 状态变化触发后续同步。界面称云端保留 10 条，本次仅实测少量写入后出现 3 个历史项，**没有验证 10 条上限或过期删除策略**。恢复进入同步链不等于最终上传一定成功。

迁移界面支持 JSON、可选 `.gotabpack` 图标随行包、外部格式合并、书签 HTML 导出。图标随行界面注明单个最大 10 MiB，无法读取/过大/不支持时保留原地址。导入经通用恢复入口，可能触发云同步，不是天然只改本地。

## 7. 原版后端隔离实测

运行原版 `gotab-server-linux-amd64`，SHA-256：
`5dd81fc9f7b0592d5a6d62f1989ccbeddada2d0414251d123c8093f74f26a552`。

资源按原仓库 `web/hash-manifest.json` 验证：312 个文件，共 7,075,800 字节。研究容器无外网、无映射端口、不挂宿主业务数据；使用新建独立 Docker 数据卷和研究账号。初次无数据卷及 tmpfs 启动均被原版持久化检查拒绝，随后改用独立命名卷，未绕过校验。

实际观察：
- 空云端 `pullMeta/pullWT` 返回业务码 500，信息为云端数据不存在。
- 首次完整写入与正确基线更新成功。
- 过期 `baseTimestamp` 返回业务 409，读取确认没有覆盖新数据。
- 条件拉取命中返回 `notModified:true`。
- 模块更新与 `removedModules` 删除成功，读取结果与预期一致。
- 错误 `baseDataHash` 返回业务 409。
- 同一基线同时提交两个不同完整版本，结果为一个 200、一个 409。
- 写入后云历史列表存在记录；未登录拉取返回业务 401。

这些证明该样本的上述接口场景，不是数据库内部锁策略的源码证明，也不是线上所有部署、PostgreSQL/MySQL 后端或高压并发的验收。

原始请求路径/状态/响应保存在 [backend-protocol-results.json](../artifacts/gotab-sync-research/feb0902e0d4b8f317487c213b09cdc7728dfb353/backend-protocol-results.json)，不含登录 token。

## 8. 可复核静态锚点

文件均相对 `web/assets/`，偏移为从 0 开始的 UTF-8 字节；下载原文未格式化。哈希与短原文另存 [evidence-index.json](../artifacts/gotab-sync-research/feb0902e0d4b8f317487c213b09cdc7728dfb353/evidence-index.json)。

| 文件 | 字节偏移/符号 | 证明范围 |
| --- | --- | --- |
| `main-lVmk-hX4.js` | `Vq`；1118993 附近状态表；1121493–1122493 事件 | 首页拉取状态机与触发时机 |
| `noLogin-Di_LZSH7.js` | 9951、10193 | 登录后禁自动推送并比较 |
| `backupDataUtils-BJVD2Tfe.js` | 101386 `kl` | 时间戳/本地修改分支 |
| 同上 | 94919 `_l`、100614 | 冲突 UI、关闭限制 |
| 同上 | 89147 `Rc`、89770 `zc`、90652 | 内容合并与笔记开关 |
| 同上 | 96403 附近 `pf`、96658 | 合并前本地备份及版本提交 |
| 同上 | 112672 `ku`、115816 `Zu` | 模块哈希差分与协议回退 |
| 同上 | 117846 `td`、118870 `ad` | 并发确认、自动上传有效性 |
| 同上 | 120418 后 `od` | 条件拉取 |
| 同上 | 135931 `Cf=Zt` | 500 ms 防抖与本地快照 |
| 同上 | 1325、4568、127226 | IndexedDB、21 条上限、跨标签历史 |
| 同上 | 84121 `K`、86550、106959 `Ll` | 会话检查、401、清理 |
| `myErrorPage-1dcoThbt.js` | 367555–369592；428265 `nO` | API 配置、账号 key |
| `reset-DCI3aLN_.js` | 1575、1772、2229、6178 | 云历史、保留文案、恢复归属检查 |
| `backup-CYiDtyOZ.js` | 17595、19809、24085 | JSON、图标随行、导入格式 |

上游入口：[同步核心](https://github.com/dengxiwang/gotab-personal/blob/feb0902e0d4b8f317487c213b09cdc7728dfb353/web/assets/backupDataUtils-BJVD2Tfe.js)、[首页](https://github.com/dengxiwang/gotab-personal/blob/feb0902e0d4b8f317487c213b09cdc7728dfb353/web/assets/main-lVmk-hX4.js)、[Dockerfile](https://github.com/dengxiwang/gotab-personal/blob/feb0902e0d4b8f317487c213b09cdc7728dfb353/Dockerfile)。

## 9. 与当前 AiTab 的差异和建议

比较基于当前 `source/webos/ddli-lite/src/browser/login-selection.mjs` 及此前本地验收记录；本次没有再次运行或改动 AiTab。

| 项目 | GoTab 固定版本 | AiTab 当前已实现的登录选择链 |
| --- | --- | --- |
| 不一致决策 | 时间戳等条件决定是否询问，部分直接采用云端 | 比较内容；不一致要求选择，默认云端并可取消 |
| 选项 | 本地、云端、双端合并 | 本地或云端，没有双端内容合并 |
| 覆盖前本地备份 | 合并前明确备份，部分云端恢复跳过 | 确认后先保存本机恢复副本 |
| 防覆盖协议 | timestamp + 整体哈希；模块补丁 | 桌面/apps revision 与 notesV2 cursor 等 expected 条件 |
| 冲突再确认 | 同步暂停并重新获取/解决 | replace 收到 409 后重新读取并重新选择 |
| 数据模型 | 多个 Redux 数据模块 | desktop、apps、notes；便签/待办与桌面一并选择 |
| 其他账号缓存 | 部分 userId/会话 guard，非独立分库证明 | owner 不匹配时禁止选本机上传 |

**可借鉴的是同步协议和状态机，不是原样搬 GoTab 数据结构。**

建议顺序：
1. 明确每类数据的 owner、版本、已确认基线及本地 dirty 状态，统一“保存中/已保存/离线/冲突”的真实状态；不能只用时间戳判断谁应覆盖谁。
2. 在现有 revision/notesV2 协议上设计条件拉取与非便签模块增量，避免另建与 notesV2 竞争的保存链。
3. 明确后台标签、重新联网和账号切换的暂停/恢复规则；继续保留取消与覆盖前恢复点。
4. 若新增“合并”，先定义同 ID 内容、排序、删除墓碑、便签冲突副本的语义。不要直接采用并集让已删内容复活。

本报告不代表已实现上述建议，也不代表 AiTab 已采用 GoTab 完整同步方案。
