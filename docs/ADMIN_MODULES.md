# 后台管理最小增量（2026-11-02）

## 当前结果

用户已批准本批方案；已在本地18149实现并完成下述程序和页面检查，**仍待用户体验确认**。旧第一版本地验收不自动覆盖本增量；不重开已结束的持续目标，不推送、不更新main、不部署。

后台保留原Vben界面和四个已有栏目，新增第五栏“备份记录”。原版用户前端没有重画，个人桌面、便签、待办和恢复点不交给管理员编辑。

## 已实现

### 公共网站库

- 关键词匹配名称、网址、简介，不区分大小写，百分号和下划线按普通文字匹配。
- 分类单选：全部、原16类、仅热门（categories为空）；网站本身多分类保留。状态为全部、已上架、已下架。
- 服务端分页：默认20条，最多100条；仍按数字排序、名称、ID排列。查询／重置回第一页，编辑／上下架后保留已提交的筛选条件；超出最后一页时服务端返回有效页码。
- `GET /dtab/admin/websites` 参数为q、category、status、page、pageSize；category空串表示全部，popular-only表示仅热门，status为all／published／unpublished。
- 成功仍用code/data外层，data现为items、total、page、pageSize。旧全量数组调用方已随本批后台调整。无效查询400；写接口及原版公开`/website/list`契约不变。
- 不增加删除、批量操作、分类编辑、图标上传。

### 用户管理

- 用户名／昵称关键词与全部／正常／停用状态组合过滤；包含正常管理员，保留其受保护提示。
- 沿用已有最多500条用户列表，只在浏览器过滤，不新增用户接口、时间字段或权限体系。
- 添加账号、重置密码、停用恢复的原服务端规则保持；本轮真实18149不进行这些写操作。

### 备份记录

- `/admin/#/backups`显示两个固定来源：定时备份与手动归档，列文件名、修改时间、大小和下载链接。
- `GET /dtab/admin/backups`返回items、sources、scheduledLastSuccess；普通文件且名称为`.dump`才列出。未完成文件、校验附属文件、符号链接和配置不列出。
- `GET /dtab/admin/backups/{scheduled|manual}/{filename}`管理员鉴权后流式下载，不经公共静态目录，不生成公开下载令牌。来源和文件名不能越出固定目录。
- 无文件、目录不可读取、尚无成功记录、成功记录不可读取分别显示；最近成功时间来自原定时任务last-success，不表示每份旧归档都已做过恢复校验。
- 仅本地18149容器入口提供归档服务；其他入口未自动启用。没有创建、恢复、删除、上传按钮，也未改变定时任务或保留规则。
- 只读挂载`D:\opt\ddlitab\runtime\history2331\scheduled-backups`与`D:\opt\ddlitab\runtime\history2331\backups`，不挂载整个runtime或Docker控制接口。
- 初次实测定时文件权限600／UID999导致下载503，日志保存在`D:\opt\ddlitab\artifacts\admin-modules-http-before-permissions.txt`。18149改用999:999非root用户后通过；没有改原归档权限、备份容器、18148或数据库权限。

## 实际验证

1. 源码400项全通过，0失败／跳过；后台构建及类型检查通过。原包593文件与运行599公开资源严格核对通过，目录检查通过。
2. 新建独立测试库`ddli_lite_admincheck_1793609407159_36737d`，仅合成网站与账号：真实PG＋内存Request处理器验证查询、组合条件、多分类、分页、编辑、上下架，以及原账号停用／恢复／重置和权限。测试库保留，不使用当前业务库，不是浏览器写操作证明。
3. 真实18149接口：11组查询、分页和越界修正；匿名401、普通账号403、越界／附属文件404、备份POST405。
4. 实际列18份归档（定时6、手动12）。定时90446字节、手动681468字节各读取一份，下载流的字节数和SHA256与磁盘原件一致，不另存含账号数据的下载副本；没有执行整库恢复。
5. 页面实际检查五菜单、20条分页、DeepSeek关键词、虎牙＋影音＋已上架组合、空结果／重置、demo用户关键词＋停用筛选／重置及管理员保护。备份页时间／大小／两来源和18下载链接可见，页面错误日志为空。**未点击浏览器下载按钮**，精确文件下载由上述真实HTTP单独验证。
6. 页面操作后11张稳定业务表（含账号、个人内容、网站库及网站设置）数量与完整摘要均与更新前一致；仅正常登录／退出改变会话和登录计数。私密配置、账号文件摘要不变。PG、备份及其他既有容器ID／启动时间／运行状态不变，仅替换18149网页容器。

证据位于`D:\opt\ddlitab\artifacts\itab-2.3.31`：admin-modules-before.json、admin-modules-isolated.json、admin-modules-http.json、admin-modules-browser.json及三张admin-modules-*.png。旧后台生成物和旧测试日志另存artifacts，未删除。原版个人桌面页未重载。

## 后续路线，不属于本批完成项

已实现网站基本设置／默认桌面模板继续保留；公共壁纸与素材、组件目录与推荐、天气／热榜等数据来源管理，须分别确认后再开发，不摆空菜单。不接管个人界面偏好、浏览器书签／历史／扩展；PDF、付费套餐和搜索引擎管理继续暂缓。

复验命令（均从D:\opt\ddlitab执行）：

```powershell
node --test source/webos/ddli-lite/tests/*.test.mjs
node tools/verify-admin-modules.mjs verify
node tools/verify-live-assets.mjs --history
node tools/check-layout.mjs
```

`verify`需要本轮捕获的before报告；不会重置基线。隔离写测试使用`node tools/test-admin-modules-isolated.mjs`，每次创建新的合成测试库，不自动删除数据库。
