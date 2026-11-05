# 公共组件管理最小版（2026-11-02）

## 范围
仅本地18149。后台管理原版现有目录：名称、简介、图标地址、分类多选、排序、上下架、今日推荐。支持关键词、分类和上下架筛选及分页。不开放上传、任意新增组件代码或删除。原版界面不重画，不改个人桌面已有组件；旧桌面上的PDF图标也不会被强删。

## 数据和展示
原版 /widget/list 的45项、7类分类及完整原始字段保存快照；010-public-widgets.sql 新增独立公共表，原始组件配置不允许后台改写。导入前完整备份，45项先下架迁入、逐项核对原字段和分类。

25个原生组件入口和实际卡片预览通过后上架并加入推荐。20项保持下架：PDF按用户决定暂缓，其余外部网页工具及专项功能待核对。后台显示核对说明。此处通过仅指入口/卡片预览，不代表25个组件全部业务流程已重新验收。

今日推荐、换一批从已上架且推荐的目录随机选最多6项，不重复；最近更新沿用管理员排序（首次为原版快照顺序），最受欢迎使用原版下载计数快照，不新增统计系统。公共目录不再读取原站旧缓存，不清除个人缓存。原推广横幅不属于本次组件目录管理。

## 接口和文件
- 管理：GET /dtab/admin/widgets，PUT /dtab/admin/widgets/{id}，复用管理员鉴权和CSRF。
- 原前端：/widget/list、/widget/random 返回原格式；PDF禁止上架。
- 源码：source/webos/ddli-lite/src/widget-contract.mjs、widgets.mjs；后台组件页面；固定原件SHA的共享添加面板适配。
- 工具：tools/fetch-original-widgets.mjs、import-original-widgets.mjs、publish-reviewed-widgets.mjs、test-widgets-isolated.mjs、verify-original-widgets.mjs。
- 原数据：artifacts/itab-2.3.31/widget-import/current-snapshot.json 指向完整快照。

## 验证与边界
写操作只在新隔离测试库验证；实际18149仅迁入和核对后发布公共目录。迁移前后12张既有稳定表数量和摘要一致，账号配置与受保护容器未变。15表完整归档恢复到新校验库通过，不覆盖现有库。

浏览器发现适配删除原统计表达式造成语法错误、添加面板打不开；已修正为保留占位表达式，并新增适配后ESM语法回归，不以接口成功替代页面检查。

证据位于 artifacts/itab-2.3.31：widget-import-result.json、widgets-publication.json、widgets-original-preview.json、widgets-isolated.json、widgets-http.json、widgets-browser.json、history-backup-restore.json、live-assets-history.json、local-handoff-current.json。最终状态以这些报告及WORK_STATE为准，历史失败不删除。

仅更新18149网页；18148、旧目录、dalios及其他项目不动，无推送、main更新或部署。用户对本增量的体验验收仍待确认。
