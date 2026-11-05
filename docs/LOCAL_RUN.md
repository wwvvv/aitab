# 本地运行与验收：18149 统一站

**最新：网站基本设置已实现并通过本地验证，待用户体验。** 入口：[网站设置](http://127.0.0.1:18149/admin/#/settings)。支持名称、图标地址、简介、帮助／联系链接，保留注册开关；保存后刷新前台生效，不改个人桌面。说明见`D:\opt\ddlitab\docs\SITE_SETTINGS.md`。当前008迁移已执行，日常启动不重复执行迁移；仅本地，不推送部署。

**公共网站库最新增量：已实现并本地验证，待用户体验确认。** 后台现新增第四栏[公共网站库](http://127.0.0.1:18149/admin/#/websites)，使用方法见`D:\opt\ddlitab\docs\PUBLIC_WEBSITES.md`。仍只运行18149，不推送、不部署。以下第一版通过记录是增量前基线，不自动覆盖新代码。

原版4420个普通网站已一次性迁入并上架，后台分类支持多选；8个内部入口按用户决定暂不迁入，原3条测试记录保留下架。迁入及备份验证记录见`D:\opt\ddlitab\docs\WEBSITE_IMPORT.md`，日常启动命令不变，不手工重复执行006/007迁移。

**18149第一版已由用户于2026-11-02自行验收并明确确认通过；18148保留不动。未推送、未更新main、未部署，后续仍需另行明确批准。**

唯一工作目录：`D:\opt\ddlitab`。原版 iTab 2.3.31 文件保留，界面不重画。

**2026-11-02最新：按用户批准从07:48归档恢复的新测试环境。** 当前18149及其备份healthy，PG18运行；新PG/新卷/新库，不是找回原Docker资源。账号文件未改。当前引擎未重建18148网页/备份，原数据盘未删除。恢复前的离线退出阻止和补传已有证据，新站正常退出/重登也已复验；08点新增测试便签不在07:48归档，当前不补写该记录。

## 打开页面

- 用户桌面：[18149 桌面](http://127.0.0.1:18149/)
- Vben 管理：[18149 后台](http://127.0.0.1:18149/admin/)
- 当前临时账号是 historyadmin（管理员）、historyfriend（普通用户）。凭据只在本机 `D:\opt\ddlitab\runtime\history2331\accounts.json`，不要发到聊天或复制进源码。
- demo、demo2是用户自行创建的测试账号，其新密码未由代理收集或加入上述账号文件。
- historyfriend 已经恢复正常；停用前的旧会话不会复活，需要重新登录。

## 启动 18149

先打开 Docker Desktop，然后在 PowerShell 执行：

```powershell
Set-Location D:\opt\ddlitab
node tools/start-history-docker.mjs
node tools/start-history-backup.mjs
```

第一个命令会在本项目共享PG已停止时先启动它，等数据库可连接后再启动18149；PG已运行则不重启。第二个命令管理18149备份容器。不迁移数据、不更换账号、不启动或停止18148网页。

**共享PG随18149启动的逻辑已经实现并实际跑通。** 只启动现有项目PG，沿用原数据卷，不创建替代数据库，不更改Docker自动启动策略。2026-11-02从Docker未运行、PG和两站网页均停止的状态恢复；18149恢复，18148网页未被启动。这是恢复前的启动记录。之后当前引擎的原资源不可见，经用户批准已重建PG和18149并恢复07:48归档；当前只运行18149备份，不重建18148备份。

可单独运行只读自检：

```powershell
node tools/check-history-startup.mjs
```

它只检查当前PG连接和必要表结构，不启动、停止或重建容器，也不改业务数据；PG停止时，这个诊断命令会报未运行，实际启动请用start-history-docker.mjs。实际启动证据见D:\opt\ddlitab\artifacts\itab-2.3.31\history-startup-actual.json；启动后、登录前12张表与上次手动归档摘要完全一致，两个后台修复文件与运行容器一致。

## 只停止 18149

```powershell
Set-Location D:\opt\ddlitab
node tools/stop-history-docker.mjs
```

先停 18149 备份，再停 18149 网页；容器、归档和数据卷都保留。共享 PG、18148 网页和 18148 备份不停止。重新启动仍用上面的两个 history 启动命令。

不要执行旧站的 `start-docker.mjs`、`stop-docker.mjs`，不要执行 `down -v`、`volume prune` 或删除数据库。

## 查看当前状态

```powershell
docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' ddlitab-history2331-web
docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' ddlitab-history2331-backup
docker logs ddlitab-history2331-backup --tail 10
```

18149 网页和备份应为 running/healthy。当前共3个项目容器：这两者及PG；不是原来5个容器都存在。PG 目前没有 Docker healthcheck，不能把它的 running 写成 healthy。网页只发布在 127.0.0.1:18149，PG 在 127.0.0.1:15439，不开放公网。

当前两容器停止/启动、原会话仍有效、十张稳定业务表一致已有实际证据：`D:\opt\ddlitab\artifacts\itab-2.3.31\history-lifecycle.json`。另见上述history-startup-actual.json：本次确实从Docker未运行状态恢复了共享PG及18149；不是主动关闭Docker或模拟整机断电的测试。

## 备份与恢复

- 定时归档：`D:\opt\ddlitab\runtime\history2331\scheduled-backups`。启动备份容器时做一次，成功后每 24 小时再做；失败 5 分钟后重试。不自动删除旧归档。
- 手工验收归档：`D:\opt\ddlitab\runtime\history2331\backups`。归档含账号数据，只留本机，不提交或公开。
- `.dump` 才是完成归档，`.part` 不是成功备份。电脑/Docker 关闭时不运行备份。
- 最新十二表真实恢复证据：`D:\opt\ddlitab\artifacts\itab-2.3.31\history-backup-restore.json`。只恢复到全新校验库，源库没有被覆盖。
- 角色、所有权和 ACL 灾难重建不在已通过范围；完整 24 小时周期仍未观察。

不要盲目重跑旧场景校验脚本。备份早于后续编辑时，不能要求它与当前数据相等，更不能回写源库或删除断言来让检查变绿。

## 只读核对原包及运行资源

```powershell
Set-Location D:\opt\ddlitab
node tools/verify-live-assets.mjs --history
node tools/check-layout.mjs
```

前者严格核对 593 个原包文件与 599 个公开资源，不读取密码、不改数据库、不重启服务。报告：`D:\opt\ddlitab\artifacts\itab-2.3.31\live-assets-history.json`。

## 下一步验收

手工步骤见 `D:\opt\ddlitab\docs\MANUAL_ACCEPTANCE.md`，当前状态见 `D:\opt\ddlitab\docs\FIRST_EDITION_STATUS.md`。新用户名、新密码及提交由用户亲自操作；不发到聊天。双独立浏览器不是同一浏览器的两个页签。

PDF 组件按用户最新决定暂缓；已有代码、入口和历史证据保留，不把未完成能力算通过。当前也不推送、不合并 main、不部署；以后仍需单独明确批准。

旧运行说明完整副本保留在 `D:\opt\ddlitab\docs\LOCAL_RUN_BEFORE_18149_20261101.md`，仅作历史参考，不能照旧命令操作当前验收站。


## 本次归档恢复的记录

恢复报告：D:\opt\ddlitab\artifacts\itab-2.3.31\history-recovery-current.json；新站页面：history-recovery-browser.json；新站最新90215字节归档的12表真实恢复：history-backup-restore.json。旧私密配置保存在D:\opt\ddlitab\runtime\history2331\recovery-1793589150352_5e9589\，原归档及账号文件未动。

tools/recover-history-docker.mjs是本次明确批准的一次性恢复脚本，现有目标存在时会拒绝；日常启停只用上面的start/stop-history命令，不重复运行恢复脚本。旧场景脚本绑定旧数据库/历史快照，不直接重跑来凑通过。

当前新环境的3容器停启及数据/原会话保留也已实际通过，见D:\opt\ddlitab\artifacts\itab-2.3.31\history-recovery-restart.json。stop-history-docker.mjs已兼容当前未重建18148的恢复模式；日常该命令仍只停18149网页/备份，不停PG或18148。
