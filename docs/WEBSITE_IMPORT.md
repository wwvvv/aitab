# 原版网址导航一次性转入：本地已完成

## 最新实际结果（2026-11-02）

已按用户确认把后台分类改为多选，并迁入4420个普通网站。789站多分类、全部分类成员关系、原顺序、图标地址和背景色保留；8个浏览器/iTab功能入口未迁入，原始快照保留。原有3条公共测试记录未覆盖或删除，个人桌面及其他10张稳定业务表逐表数量/SHA不变。本地页面和程序验证完成，未推送、未部署，不冒充用户对新版本的体验验收。

## 用户本轮要求

把原版网址导航数据转入DDLI本地公共网站库。仅处理公共库，不改个人桌面、旧目录、18148或dalios，不推送、不部署。不新增后台批量导入系统；计划使用一次性维护脚本。

## 已实际读取（2026-11-02）

- 从原版公共接口`https://base.itab.link/website/list`读取“热门”及16个非空分类的全部分页，每页100条，不带账号、Cookie或令牌。
- 原版总数4428，全部原始ID已读取且总表无跨页重复；原始响应、各分类顺序及每站分类成员关系完整保存在`D:\opt\ddlitab\artifacts\itab-2.3.31\website-import\snapshot-20261102052857762\snapshot.json`及同目录逐页文件。
- 4420条普通网站，其中1条缺少网址协议，需补`https://`；另8条为浏览器或iTab功能入口，不属于普通HTTP网址。
- 789个普通网站同时属于多个分类，已按用户选择完整迁入多分类数组，不复制成重复的网站记录。
- 数据最长名称128字符、最长简介843字符；本站输入长度已调整为160/1200，不截断。展示文本整理空白，1条缺协议补https、1条空名称使用网址主机名，全部355项格式整理逐条记录在导入报告；原文完整留在快照中。
- 普通网站的图标地址均可按现有HTTP/HTTPS规则保存，没有发现需下载或替换的非HTTP图标。

## 用户决定与实现

用户明确选择“改为多选，保留原版全部分类”和“先迁入4420个普通网站，8个功能入口暂不迁入”。已有个人桌面中的这些入口不受影响。

只对当前18149公共表增加categories数组及background_color字段，不新增表或分类平台；旧category字段同步保留以兼容原单分类调用。后台编辑器支持多选；不选分类表示只在热门总表中出现，不擅自塞入“其他”。原版前端17个分类标签、卡片、搜索、添加按钮和布局未改。

8个功能入口为：添加图标、书签、组件商城、历史记录、下载管理、设置、扩展管理、iTab新手引导。浏览器分类因此为0条，应用分类为590条，其余分类数量与原数据一致；热门共4420条。去掉这8条后，各分类顺序均与原版一致。

导入前完整备份到runtime/history2331/backups/before-original-websites-*.dump。所有导入记录使用由原ID生成的稳定UUID，重复执行仅补缺，不覆盖已有记录或手工修改；未设置自动同步任务。图标保留原图片地址及背景色，没有镜像下载图片文件，也没有逐个访问4420个外站检查可达性。

## 实际验证

- 数据库：首次插入4420条，原有3条公共记录保留；789站多分类完整。
- 真实HTTP：逐页读取热门及16分类，核对全部原始记录的名称、网址、图标、简介、背景色和排序，均通过；实际公开4420条。
- 页面：后台虎牙直播显示“影音、游戏”，编辑表单完整带入并原值保存成功；原版影音/游戏两个标签均出现同一网站，原版搜索DeepSeek正常。未点击添加按钮写入个人桌面。
- 数据隔离：导入及页面验证后，10张原有稳定业务表摘要与导入前一致。
- 回归：385项通过、0失败/跳过；Vben后台构建完成；593原件/599公开资源复核通过。
- 备份恢复：导入后681053字节归档实际恢复到全新校验库，13表摘要一致，源库不变。
- 首次预校验曾因原数据背景色`#fffff`停止，发生于写库前；已改为保留原十六进制值（包括浏览器会忽略的原站拼写错误），没有改颜色或放宽网址协议。原失败日志保留在artifacts/website-original-import-before-color-fix.log。

## 证据与操作

导入脚本：`D:\opt\ddlitab\tools\import-original-websites.mjs`；只读全量核对：`D:\opt\ddlitab\tools\verify-original-websites.mjs`。

证据目录`D:\opt\ddlitab\artifacts\itab-2.3.31\`：`website-import-result.json`、`website-import-verification.json`、`website-import-browser.json`、`history-backup-restore.json`。截图：`website-import-admin.png`、`website-import-multicategory.png`、`website-import-native.png`、`website-import-search.png`。

迁移SQL是`D:\opt\ddlitab\source\webos\ddli-lite\migrations\007-website-categories.sql`，已在当前18149测试库执行，不手工重复运行。旧后台构建保存在`D:\opt\ddlitab\artifacts\admin-public-before-original-import-20261102\`。日常启停沿用已有history命令。

读取脚本：`D:\opt\ddlitab\tools\fetch-original-websites.mjs`。
当前快照索引：`D:\opt\ddlitab\artifacts\itab-2.3.31\website-import\current-snapshot.json`。
格式核查：同目录`preflight.json`、`format-issues.json`保留的是导入前记录。112条未直接通过当时字段校验，现已通过上述格式整理及长度调整全部迁入，不是112个网站丢失或无法迁移；字段校验不是网站可访问性验证。
