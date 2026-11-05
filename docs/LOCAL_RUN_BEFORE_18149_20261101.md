# 本地运行与验收（进行中）

唯一目录：`D:\opt\ddlitab`。这些命令仅管理本项目专用容器，不部署。

## 打开页面
- 原版适配桌面：http://127.0.0.1:18148/
- 管理后台：http://127.0.0.1:18148/admin/
- 测试用户名及密码存放 `D:\opt\ddlitab\runtime\local2331\accounts.json`，不要复制到文档或提交仓库。localadmin是管理员，localfriend是普通用户。

## 启动、停止
先打开Docker Desktop，在PowerShell中执行：
```powershell
Set-Location D:\opt\ddlitab
node tools/start-docker.mjs
```
停止（先停备份服务，再停网站和数据库，保留全部文件和数据卷）：
```powershell
node tools/stop-docker.mjs
```
再次运行start-docker即可启动。不要使用volume prune、down -v或删除数据库。启动器会检查本项目标签，拒绝接管其他资源。首次资源已建立，不要重复运行setup-local2331。

仅绑定127.0.0.1，网站18148，PG15439；数据库只供本机专用测试使用。

## 本地定期备份
启动器会同时启动专用容器 `ddlitab-2331-backup`，它不开放端口、不挂载 Docker 控制接口，只连接本项目数据库。使用现有受限运行账号读取数据，不使用数据库管理员密码。

- 启动时备份一次，成功后每隔24小时再备份；失败5分钟后重试。
- 电脑/Docker未运行时不会备份；再次启动容器会立即备份。停止项目也会停止备份。
- 文件保存在 `D:\opt\ddlitab\runtime\local2331\scheduled-backups`，包含账号数据，不要提交或公开。
- `.dump` 是已完成归档，旁边有摘要及目录清单；`.part` 是未完成文件，不算成功备份。
- 不自动删除历史备份。需要留意本机剩余空间；本地副本不能替代异地备份。
- 超过25小时没有成功记录，备份容器会显示 unhealthy。查看日志：`docker logs ddlitab-2331-backup --tail 20`。
- 实际恢复验证：`node tools/verify-scheduled-backup.mjs`。只新建独立恢复测试库，不覆盖源库；如果备份后业务数据已变化，当前数据摘要比对会如实失败。

当前恢复验收覆盖全部10张表，含notes_state、notes_v2、notes_receipts；已有实际V2便签、冲突副本、获准删除后的墓碑及操作回执，真实恢复与PG重启摘要一致。数据库角色、所有权和ACL仍未纳入灾难重建，不要将本地恢复通过理解为云端重建也已完成。

## 已验证与未完成
已实际停止web和PG，再由启动器启动；之后用户隔离、旧版本冲突拒绝、停用会话失效、恢复不复活旧会话及数据保留测试通过。后台登录、真实用户列表、三栏目读取、退出后不能直接进入管理页已浏览器检查。

仍在开发，不能算最终验收。当前便签待办、网址编辑、分组新增/改名/排序、组件位置拖动、官方壁纸、搜索跳转、天气城市选择、后台停用恢复和默认模板已经做过对应路径的实际检查。断网保存失败提示与联网手动重试已实测，不代表持久离线队列或崩溃恢复。详细证据见 `D:\opt\ddlitab\docs\WORK_STATE.md` 和 `D:\opt\ddlitab\docs\ACCEPTANCE.md`。V2范围已确定且增量同步/迁移已实现，旧回归已迁到2.3.31并通过最近一次全套308项测试。分组删除、两独立浏览器V2竞争与多页验收、历史恢复接入原18148站点、实际桌面重置及后台新密码相关手工提交仍未完成；局部通过不能代替完整验收。后台添加用户及改密码的浏览器操作应由用户输入新凭据，服务端已有独立测试。

当前不能推送、部署或合并main。测试与用户本地验收完成后仍需另行明确批准。

## 2.3.31本地交付导出（仅本地校验，不部署）
在D:\opt\ddlitab运行：
```powershell
npm --prefix source/webos/ddli-lite run prepare:native -- native-2331-my-check
```
输出到D:\opt\ddlitab\artifacts\native-2331-my-check，名称须唯一；已有目录会明确拒绝覆盖。命令已迁到2.3.31，不再调用旧583文件准备脚本。清单schemaVersion为2，根路径应使用newtab.html，不要把原index.html当桌面入口。
新读取器source/webos/ddli-lite/src/itab-2331-delivery.mjs依赖当前原包与适配源码做独立逐字节校验，尚非独立云端读取器；Makers组装命令已支持此格式，包含当前后台静态产物，并严格核对原包及适配字节；本地检查模式输出仍拒绝发布，官方平台构建/路由未验收，不可把此输出当可发布包。命令不启动或重建Docker、不连接数据库、不读取账号配置。

## 本期免费范围
本期不接支付、不要求购买会员，后续DDLI付费套餐另议。免费不等于所有原版工具已经接通，具体已测能力和缺项见验收清单。运行后台仍使用 `D:\opt\ddlitab\artifacts\admin-public`；已更新为会话失效恢复修复构建；旧后台完整保留在 `D:\opt\ddlitab\artifacts\admin-public-before-session-recovery-20261101`，不要删除旧文件。

## 核对运行网站是否使用当前源码（只读）
```powershell
Set-Location D:\opt\ddlitab
node tools/verify-live-assets.mjs
```
固定访问本机18148，不读取凭据、不连接数据库。先严格验证593个原包文件，再逐一比对当前适配生成的公开资源与实际HTTP响应，以及首页别名、缓存/类型保护头、私有扩展文件404和关键HEAD响应。报告在 `D:\opt\ddlitab\artifacts\itab-2.3.31\live-assets-current.json`；文件一致不等于界面操作和数据同步验收通过。


## 独立历史恢复 Docker 测试站（2026-11-01）
在 D:\opt\ddlitab 运行：
```powershell
node tools/start-history-docker.mjs
```
使用已经建立的 runtime/history2331 私密配置与新测试库，只构建/启动 ddlitab-history2331-web，不创建或迁移数据库，不替换18148。不要重复运行首次建库脚本，不复制现有业务数据。
访问 http://127.0.0.1:18149/；后台静态入口为 http://127.0.0.1:18149/admin/。后台本轮只验证HTTP可读，不能替代管理员交互验收。现有临时凭据仅在本地runtime，不发到聊天。
查看状态：`docker inspect --format '{{.State.Status}} {{.State.Health.Status}}' ddlitab-history2331-web`。网页容器重启验证已完成；共享PG未在本轮重启。最新十二表独立备份恢复通过，详情见验收清单。
原18148保持原状态，尚未启用历史恢复；当前源码新增适配因此可能与18148公开资源不同，原18148资源核验脚本出现差异时不要直接覆盖或自动迁移。


独立18149站点全量资源只读核验：在D:\opt\ddlitab运行 `node tools/verify-live-assets.mjs --history`。只允许这个固定选项，不接受任意URL；报告为D:\opt\ddlitab\artifacts\itab-2.3.31\live-assets-history.json。当前599个公开资源已逐字节匹配，8个私有路径被拒绝；此命令不读密码、不连接数据库、不重启服务。


## 独立18149历史库定期备份
在D:\opt\ddlitab执行：
```powershell
node tools/start-history-backup.mjs
docker logs ddlitab-history2331-backup --tail 10
node tools/verify-history-scheduled-backup.mjs
```
启动器只管理专用备份容器，不启动/重启网页或PG。已有runtime/history2331配置和实例必须匹配。启动即备份，之后每24小时；失败5分钟重试，超过25小时未成功显示不健康。归档保留于D:\opt\ddlitab\runtime\history2331\scheduled-backups，不自动清理，需关注空间。
验证命令把最新完成归档恢复到新建库，绝不覆盖源库；备份后源数据已变化时会如实报告摘要差异，不要为通过测试覆盖源数据。包含12张表，sessions/login_buckets不与实时值比对，角色/ACL不覆盖。报告D:\opt\ddlitab\artifacts\itab-2.3.31\history-scheduled-backup-restore.json。首次备份和真实恢复已通过，完整24小时周期尚未观察。
