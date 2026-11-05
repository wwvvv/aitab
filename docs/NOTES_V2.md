# iTab 2.3.31 便签 V2（已接通，整体验收未完成）

## 已确认目标
2026-11-01用户明确要求第一版实现V2增量同步和迁移，不关闭升级入口缩小范围。仅在本项目专用本地库开发验证，不改原包、其他数据库或云端。

## 实际原包协议
来源：source/vendor/itab-2.3.31/chunks/sync-c56rjk-T.js 与 store-CuC1e9UV.js。
- POST /itab/notes/sync：`{probe:true}`获取empty；`{since}`获取updates、deletes、serverTime。
- POST /itab/notes/push：`{deviceId,notes}`；原版每批最多30条、按JSON字符数716800切块。
- 每条操作含action、id、clientSeq、version、conflictOf；add还有title/content/fixed/ct，update不发送ct，delete只发标识与版本字段。
- 迁移可能同批发送同一id的add(version0)及delete(version0)，不能按id去重或一概拒绝version0删除。
- 客户端识别ok/noop/discarded/conflict；ok/discarded回执通过顶层ct/ut/version/clientSeq/deleted更新本地，conflict读取note与replica。
- sync返回的deletes必须是含id的对象；serverTime是递增游标，不能用客户端时间或允许提交顺序导致漏读的裸序列高水位。
- 升级先读旧/itab/config便签，再同步/推送；启动时probe决定是否提示迁移。必须保留旧快照并使重复升级可重试。

## 已实施（尚未挂到服务路由）
source/webos/ddli-lite/src/notes-v2-protocol.mjs已实现请求边界验证，测试4项通过。覆盖增量游标、probe、字段白名单、禁止传入owner、数字旧id归一化、add/delete迁移顺序、每批数量及中文载荷大小。
已新增notes-v2-merge.mjs合并规则、notes-v2.mjs事务存储与004-notes-v2.sql三个表。documents.mjs抽出同一会话事务方法复用，保持成员→会话锁序与锁后过期检查。服务按账号状态行锁串行推进游标，写入与设备操作回执原子提交；首次push锁定旧apps快照、保留完整JSON并迁移服务端已有便签。尚未接HTTP和浏览器，运行中的Docker仍是上一版。

tools/test-notes-v2-service.mjs在本项目专用PG容器内新建ddli_lite_v2_1793511323977_3f1876，实际应用schema及004迁移，使用受限ddlitab_runtime测试。8组断言通过：旧快照迁移、两设备并发保留副本、重复回执幂等、序号复用整批回滚、过期删除保护与墓碑、旧add/delete迁移顺序、账号隔离/未知会话/超前游标拒绝、停用与撤销会话拒绝。当前网页所用ddli_lite_2331未迁移；测试库保留不删除。报告artifacts/itab-2.3.31/notes-v2-service.json。

输入与合并规则11项测试通过，最新全套178项170通过/3旧流程失败/5跳过。这不等于V2端到端通过；新表尚未加入备份恢复清单、旧整份写入互斥尚未接入，禁止将该存储服务直接接到现有页面后宣称完成。

后续进展：新增共享notes-v2-state账号锁。createDocuments在显式notesV2模式下读取账号升级标记，并拒绝升级后改变旧notes数组的整份写入；notes不变的待办写入仍可按原修订号提交。与迁移共享同一账号锁，避免快照和升级标记之间插入旧写入。当前runtime仍未启用该模式，须在正式本地迁移与路由接入时一起启用，不能只开放V2接口。

新增notes-v2-handler同源POST接口处理器，独立限制3MB请求体、CSRF、客户端头、会话cookie、路由及方法；错误不泄漏数据库信息。处理器已连真实隔离库测试，但未注册到运行中的HTTP服务器。定向23项测试通过（首次缺cookie返回403，与预期401不一致，已改为先检查cookie并复测）；最新隔离库ddli_lite_v2_1793511487073_5555f6共11组验证通过，包括旧整份覆盖拒绝、待办保存、迁移与旧写并发竞争和真实存储上的HTTP处理器。没有修改网页正在使用的库。

前端后续：itab-2331-notes.mjs对原版固定摘要store内存适配。直接抽取原函数测试复现旧回执清dirty；适配后较新clientSeq保留dirty和内容、仅推进基版本，旧删除不purge新编辑，旧冲突/noop不覆盖新编辑，正常回执仍清理dirty。4项测试通过并已加入资源loader，原包未改。

session-client已新增同源CSRF notes操作与请求前后会话代次检查；native-bridge接原版sync/push路径，排队及切换epoch保护覆盖V2。读取apps.notesV2后恢复账号升级状态，登录时在缓存清理之后/原版hydrate之前设置对应模式；启动时先读apps确认模式，保留本机未完成的升级标记。4项V2浏览器逻辑测试通过（非真实浏览器验收），既有会话/启动/桥接9项也通过。当前Docker未重建，运行页面仍没有V2 HTTP路由，不可宣称已可用。

## 最新运行状态（取代以上阶段性“未接运行”记录）
2026-11-01 runtime增加显式notesV2选项；启用时只读校验三表字段，缺表启动失败，不自动建表。容器入口启用V2路由与旧写保护，打包显式源码清单补齐5个V2模块。运行时/打包21项定向通过，随后新增2项缺表/启用测试；全套191项183通过、3旧流程失败、5跳过。

tools/migrate-notes-v2-local.mjs核对项目容器/卷/端口，仅对新项目测试库ddli_lite_2331执行添加三表及受限权限。迁移前归档58,143字节，路径及摘要见notes-v2-local-migration.json。没有迁移任何账号的旧便签，升级由页面首次push触发。Docker重建并健康。

verify-notes-v2-http实测两账号apps.notesV2=false、probe empty=true、cursor1、无增量内容；错误CSRF push返回403。当前桌面/apps修订仍管理员5/5、朋友21/2，各测试内容和隔离验证不变。

备份清单已加入三表。完整十表真实恢复到ddli_lite_restore_20261101054344460_2c11fe，PG重启逐表摘要一致；重启专用备份容器生成scheduled-20261101T054440Z-1.dump，恢复到ddli_lite_sched_1793511886234_f0d4c6，全部十表及稳定表摘要通过。当前notes_v2/notes_receipts尚空，只验证新表结构与notes_state数据；含实际便签/冲突/回执的恢复仍须在页面升级后重测。未宣称原版升级页面已验收。

## 接下来必须落地和验证
1. 独立表保存每条便签、删除记录、按账号串行递增游标、设备操作回执。账号来自会话事务锁，不能来自请求字段。保存重试回执，重复请求不得重复产生冲突副本。
2. 增量读取与写入处于一致的账号事务边界。并发编辑保存双方内容，删除冲突不得静默丢弃较新内容；跨设备、同设备重试均要测试。
3. 升级与旧整份保存的并发边界：V2启用后旧页面不能用过时整份notes覆盖V2；todo/folder仍可更新。新登录要保留账号级V2状态，不能只依赖本地notesEnableV2。
4. 原版较早回执会无条件清is_dirty，甚至删除较新编辑：内存适配必须识别clientSeq和仍在飞行中的编辑，测试先复现再修。原包摘要继续校验。
5. 接通同源CSRF会话路由和browser bridge，更新打包显式清单；不得把客户端token标记当鉴权。
6. 扩展备份/恢复验证表清单，真实迁移、两设备增删改、冲突副本、重试、停用会话、账号切换、原版UI升级、Docker重启后增量游标全套验收。

## 当前不能声称
不能声称V2所有路径完成：独立设备同步、断网冲突/删除的真实页面操作及相应恢复仍未完成。旧测试分流与原站其他入口处理仍待用户另行回复。

## 原版页面升级实测（2026-11-01）
首次真实页面没有升级入口。查明原站statistics返回noteV2控制协议可用性，与账号迁移状态不同。修正startup和bridge：服务返回notesV2布尔字段代表本站支持V2（false代表未迁移而非不支持）；据此启用原版模式，再由probe显示原版升级提示。不直接把账号标成已迁移。8项桥接/模式测试通过并重建Docker。

localadmin通过原版“升级云端备忘录”按钮实际迁移，旧测试便签保留。原富文本编辑器追加“V2 增量编辑验收：升级后新增这一行。”，自动增量保存后刷新仍显示。HTTP只读核对note id EZJnfrdqmsLsOgvUOniD7、version2、cursor3；旧apps快照没有新行且保留原文，localfriend未升级且无该内容。证据browser-notes-v2.json与notes-v2-upgrade-refresh.png。此为单浏览器升级与编辑路径，尚不能当成两独立设备验收。

再次完整备份64,845字节并恢复至ddli_lite_restore_20261101054922025_e80005，十表摘要一致，含notes_v2 1行、notes_receipts 2行、notes_state 2行；PG重启后V2内容、版本和账号隔离核对通过。删除/冲突用例及其恢复仍未完成。原包593文件摘要未变。

## 独立会话真实HTTP竞争与原版显示
浏览器工具当前只提供一套IAB和MCP Apps，没有第二套独立浏览器配置；没有把两个同源标签页算成两台设备。新增test-notes-v2-live-devices维护脚本，实际登录两套不同cookie会话，使用不同deviceId对本机HTTP接口操作一条新增专用便签。第二会话读到初始版本；两者同时修改version1，结果一条ok、一条conflict；增量查询返回A/B两份完整内容，重试返回完全相同回执且游标不再增加。报告notes-v2-live-devices.json明确twoBrowserProfilesVerified=false。

原版页面实际同步并显示“V2 双设备冲突验收”和“副本: V2 双设备冲突验收”，分别打开确认A/B内容。截图notes-v2-conflict-main.png、notes-v2-conflict-replica.png。测试主记录id 9ec82355-f21b-48c7-8a78-2936e0ecb219，副本08971e10-159d-4240-9f51-476213dd51d4，均保留。已询问用户允许通过页面删除该新增主记录来验收墓碑同步，尚未获回复，未删除。

含实际冲突主记录/副本/回执的十表备份65,780字节，恢复至ddli_lite_restore_20261101055158914_0c5d8a并PG重启，逐表摘要一致；原测试笔记及隔离验证继续通过。独立浏览器双端、UI断网冲突和删除仍未完成，不将此HTTP竞争测试扩大宣称为两浏览器全流程。

## 断网自动补传与获准删除实测
原版新增“V2 断网重连验收”（P7edo3-k9LVkZvzMY_aRC），联网基线version2。仅该标签模拟离线后添加“断网新增：恢复网络后应自动补传。”，独立HTTP确认服务端仍version2且无新行。恢复网络后未点手动保存，原版自动补传到version3；刷新保留正文。网络模拟已恢复并关闭。报告notes-v2-offline.json、截图notes-v2-offline-reconnected.png。这不证明关闭页面/浏览器崩溃后恢复。

用户回复允许删除专用冲突主记录。按确切data-note-id通过原版删除按钮和确认框执行，HTTP新会话读取到version3墓碑，主记录不在updates，副本及原笔记保留。PG重启刷新后列表无主记录，副本仍显示设备B正文。截图notes-v2-delete-refresh.png。没有删除其他便签。

含新离线便签与删除墓碑的十表备份66,504字节，恢复到ddli_lite_restore_20261101055514824_3c499f并重启PG，逐表摘要通过。验收脚本verify-browser-notes-v2现包含该次获准删除断言；专用fixture信息保存在runtime/local2331/v2-device-probe.json。不能重新运行创建脚本覆盖此fixture后仍假定删除断言对应同一条记录。

## 升级后账号切换与清缓存恢复
真实原版菜单退出localadmin（清个人缓存）→登录localfriend：显示朋友桌面，便签仅有原版帮助内容，不含管理员原验收笔记、离线笔记或冲突副本；朋友仍显示升级提示，未替其升级。随后退出朋友再登录管理员，无需再次升级，三个可见便签及离线新增正文恢复，已删除主记录未复活。截图notes-v2-switch-friend.png、notes-v2-login-restored.png。
切换后HTTP核对管理员cursor10、3条updates/1条deletes，原验收便签version2、离线笔记version3和删除墓碑version3均不变；朋友仍enabled=false/cursor1/无V2内容，证明清缓存与重新登录没有额外迁移或写入。此为同一浏览器账号切换测试，不能替代独立浏览器双端并发验收。

## 本机持久化代码核查（2026-11-01）
当前原包store-CuC1e9UV的H函数在IndexedDB事务中写入完整便签行和同步游标，包含is_dirty/clientSeq/version/deleted等字段；不能仅看localStorage里仅供展示的前三条摘要判断正文丢失。deep watch触发500毫秒防抖，pagehide或visibilitychange隐藏时调用flush；flush最终仍包含异步数据库操作，不能保证页面被强制终止前已经提交。
新增notes-local-persistence.test.mjs，提取经摘要校验后的真实原版H/E等函数执行：写入再解码保留离线正文、待上传状态、删除元数据和游标；模拟事务失败不发成功变更标记，后续队列重试可继续。2项通过。数据库对象是内存事务替身，因此不是IndexedDB实现/浏览器关闭/断电的验收证据。真实浏览器关页恢复与强制崩溃边界仍未验证，不能声称已有持久离线队列完整保障。

## 普通关页后恢复与自动补传实测（2026-11-01）
重置浏览器控制会话后成功重新连接tab33；当前标签清单仅剩该页，无其他同源后台标签。对专用便签“V2 关页恢复验收 1539”单标签模拟离线，追加“离线关页后重新打开，应自动补传这行。”。独立HTTP证实服务端version2/cursor12且无新行。约半分钟后仍离线直接关闭唯一标签，标签清单为空，再次HTTP确认仍version2且无新行。
新建联网tab35，原版页面恢复新行，无手动保存；HTTP确认version3/cursor13并含新行。网络模拟属于已关闭标签，不保留全局断网设置。新测试记录保留；原始便签、冲突副本、获准删除墓碑及账号隔离仍通过。报告notes-close-recovery.json含offline/closed/reopened三个时间点；截图notes-close-offline.png、notes-close-reopened.png。
这证明离线内容已获得本机保存时间后的普通关页/新标签恢复路径，不证明刚输入就关闭、强制进程终止、断电或两独立浏览器竞争。不能把本次扩展为崩溃零丢失承诺。

## 18149同时编辑与立即关页最新结论（2026-11-01）
当前版本原件593文件及公开资源599严格核对通过，主套327通过。原版同浏览器双页同时输入确实复现一次缓存盖字：B尚未push就被A快照替换。已有回执保护不能替代本机缓存竞争保护。已在固定摘要适配H/tt加同事务的三方合并，两个实际页面复测保留A主记录和B副本，刷新后分别读取；证据D:\opt\ddlitab\artifacts\itab-2.3.31\history-notes-race-after.json及history-notes-race-fixed-browser.json。只算同浏览器双页，不算用户暂缓的双独立浏览器。
紧接着真实“离线输入后立即普通关页”失败：唯一页193ms内关闭，重开丢最后一行，服务器仍基线version2/cursor21。证据history-notes-immediate-browser.json及history-notes-immediate-reopened.json均明确失败；不能将先前等半分钟保存后关页通过扩大为本项通过。下一步优先修此异步本机保存窗口，再复测原场景。当前没有强制崩溃或断电保证，整体V2未完成。

## 立即关页当前已通过的准确范围（2026-11-01）
上述立即关页失败证据保留。只在H入口留恢复记录的第一轮也真实失败；前移到原版本地mutator完成后留同步检查点，再按原唯一页离线输入→341ms内关页→新页联网重开复测，新行恢复并入库到version3/cursor22，刷新仍在。D:\opt\ddlitab\artifacts\itab-2.3.31\history-notes-immediate-browser.json及history-notes-immediate-reopened.json当前为通过；before-fix和h-only文件保留各自失败。
恢复记录按账号/标签分开，只含dirty便签及这些便签的三方合并基线；恢复前校验账号与结构，成功IndexedDB事务后才按精确raw清理，失败不清。退出/切换清缓存清除本项目检查点前缀，旧页不得在新owner下留副本；这些异常/切换边界有当前单元测试，尚需原页面组合复验。普通保存遇到同步区配额不足仍尝试原IndexedDB路径，不据此承诺空间耗尽时立即关闭可恢复；损坏/配额没有实际在浏览器破坏测试。
主338项通过，原件593/资源599严格匹配。实际富文本用双LF分隔两段；验证精确完整匹配该原生格式，没有仅查新增marker。当前不再把本例列为已知丢字缺陷，但仍不能扩大到强制崩溃、断电、所有载荷/配额或独立浏览器验收；第一版V2整体仍未验收完成。
