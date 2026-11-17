# 公共网站库：本地最小版

> 2026-11-09：本地 18139 后台已增加二次确认删除，`DELETE /dtab/admin/websites/{id}` 永久移除公共目录记录，不改用户已保存的个人桌面。当前入口 `http://127.0.0.1:18139/admin/#/websites`；验证与权限见 [后台列表删除](ADMIN_MODULES.md)。以下保留 18149 阶段记录。

## 当前结果（2026-11-02）

已实现并在18149实际验证；最新已按用户确认迁入4420个原版普通网站，789站多分类完整保留，后台支持多选分类。此前第一版的“验收通过”保留，不自动套到新代码上。只在本地，无推送、main更新或部署。迁入结果及原始快照见`D:\opt\ddlitab\docs\WEBSITE_IMPORT.md`。

## 怎么用

1. 打开 [公共网站库](http://127.0.0.1:18149/admin/#/websites)，使用管理员账号。
2. 点“添加网站”，填写名称和完整网址。图标填写图片地址，可留空使用原包图标；简介也可留空。
3. 后台分类可多选，沿用原版16个具体分类，不新增分类系统。“热门”是原版总表，显示全部已上架网站；不选分类则只出现在热门。
4. 排序数字越小越靠前。同数字按名称、ID稳定排序。
5. 打开“上架”并保存，原版桌面右键→添加图标→网址导航即可看到；也可用原搜索框搜索名称、网址或简介。
6. 后台“编辑”可修改内容；“下架”只从公共列表移除，不删记录，也不修改已保存到用户个人桌面的网址。

用户随后明确要求转入原版数据，已一次性导入4420个普通网站并上架；8个内部功能入口按用户选择暂不导入。原3条合成测试记录仍下架保留。没有后台批量导入平台或自动同步任务，不做图标上传、任意新分类、推荐广告管理、审核、套餐或支付。

## 原界面及个人数据

- 593个原包文件不变；内存适配给原网址列表增加`cache:false`，避免原版长时间缓存掩盖后台修改，并去掉本站不使用的网址使用次数统计请求。不清浏览器缓存，不改其他组件或卡片添加逻辑。
- 公共列表沿用`/website/list`、原卡片字段及`count`分页契约；仍用原版分类、搜索、卡片和添加按钮。
- 只有新表`itab_lite.public_websites`参与公共库编辑。用户桌面、便签、待办、历史恢复等表没有回写逻辑。
- 列表为公开读取，只有通过现有服务端管理员检查的账号能新增或修改；普通账号与匿名写入被拒。18149 初版未提供删除；18139 后续删除能力见页首说明。
- 已打开的列表不会主动推送更新，重新搜索、切分类或刷新会读取最新内容；不预做推送系统。

## 实际验证与证据

证据目录：`D:\opt\ddlitab\artifacts\itab-2.3.31\`。

| 范围 | 实际结果 | 证据 |
| --- | --- | --- |
| 新表迁移 | 先备份，再只新增表并授权当前测试运行账号；原10张稳定业务表摘要不变 | `websites-migration.json` |
| 接口 | 创建、编辑、分类、搜索、数字排序、分页、上下架；匿名401、普通账号403、缺CSRF403、非法URL400 | `websites-http.json` |
| 后台及原版页面 | 真实添加/编辑/下架；原版学习分类显示、科技分类隐藏、搜索命中、下架后原列表新请求隐藏 | `websites-browser.json`、`websites-admin.png`、`websites-native-published.png`、`websites-native-unpublished.png` |
| 个人数据 | 迁移前到全部HTTP/页面操作后，原10张业务表数量与逐表SHA一致 | `websites-personal-data.json` |
| 原件及公开资源 | 593原件、599公开资源严格核对 | `live-assets-history.json` |
| 含原版导入数据的真实备份恢复 | 681053字节归档恢复至全新校验库，13表摘要一致，源库不变 | `history-backup-restore.json` |
| 原版数据完整迁入 | 4420普通网站、789多分类，所有分类及顺序、字段逐页对应原快照；个人数据不变 | `website-import-result.json`、`website-import-verification.json` |
| 多分类及导入后页面 | 后台多选完整带入并保存，原版两类出现同站、搜索正常 | `website-import-browser.json` |
| 最新源码回归 | 385通过，0失败、0跳过 | `D:\opt\ddlitab\artifacts\website-import-source-tests.txt` |
| 后台构建 | Vben构建完成并由18149实际加载 | `D:\opt\ddlitab\artifacts\websites-admin-build.log` |

首轮源码回归的3项失败是公共模块新增依赖未进入组装清单，已补齐独立契约模块的确切清单后重跑通过；失败日志保留在`D:\opt\ddlitab\artifacts\websites-source-tests-before-assembly-fix.txt`，没有删校验或放宽闭包要求。

为不改用户已有个人桌面，本次没有点击原“添加”按钮提交新网址到现有账号桌面；该按钮和原版复制字段逻辑保持不变。公共库的页面显示、筛选、搜索及后台操作已有上述实测，不将其冒充新用户逐项体验确认。云端公共库接线及Makers发布未执行、未验收。

## 保留及日常启动

- 原12表备份验证报告另存`history-backup-restore-before-websites.json`；13表空库/合成测试阶段报告另存`history-backup-restore-before-original-import.json`。
- 原已验收审计索引另存`local-handoff-before-websites.json`；当前索引区分旧验收与这次新代码，`userAcceptanceComplete=false`、`releaseAllowed=false`。
- 新表前完整备份保存在`D:\opt\ddlitab\runtime\history2331\backups\before-websites-*.dump`，文件名见迁移报告。
- 原后台构建保存在`D:\opt\ddlitab\artifacts\admin-public-before-websites-20261102\`。
- 日常仍使用`node tools/start-history-docker.mjs`，不重复执行一次性的`node tools/migrate-history-websites.mjs`。
- PDF继续暂缓；不操作18148、旧目录或dalios。
