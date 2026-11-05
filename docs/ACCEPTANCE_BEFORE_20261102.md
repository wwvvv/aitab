# 第一版本地验收清单（尚未全部完成）

唯一工作目录：`D:\opt\ddlitab`。不涉及旧目录、其他数据库、dalios、推送或发布。

## 本地入口
- 桌面：`http://127.0.0.1:18148/`
- 后台：`http://127.0.0.1:18148/admin/`
- 专用测试账号：`D:\opt\ddlitab\runtime\local2331\accounts.json`。不要把密码复制到聊天或截图。
- 启停和备份说明：`D:\opt\ddlitab\docs\LOCAL_RUN.md`。

## 已有实际证据
以下表示对应路径已经测试，不表示用户已经验收，也不表示该功能所有异常情况都覆盖。

| 要求 | 当前证据 | 边界 |
|---|---|---|
| 保留 iTab 2.3.31 原件、不重画 | 593 文件摘要一致；内存适配原 HTML/JS；资源测试 | 原包缺失的touch图标引用已改用其自带PNG，移除无文件的SVG mask引用；原件仍未改 |
| 本机独立 Docker 与 PG18 | web/PG/backup 实际停止再启动；端口仅回环；标签检查 | 没有云端部署 |
| 用户名密码登录与退出 | 原版表单实际登录、退出、刷新和换账号 | 自助注册完整提交需要用户输入新密码 |
| 账号隔离 | HTTP核对、跨标签退出清理；V2升级后实际管理员→朋友→管理员切换，朋友无管理员便签、管理员清缓存后重登录恢复内容和删除状态 | 天气城市目前只证明当前浏览器刷新保留 |
| 便签、待办 | 原版V2升级、旧文保留、增量编辑、断网编辑重连自动补传、获准测试删除及刷新通过；HTTP读取与账号隔离 | 两独立浏览器、真实断网期间的双端竞争及崩溃恢复未完整验证 |
| 网址与分组编辑 | 新建网址、改名/改 URL、分组改名、新增空分组均写入服务端；新增分组刷新仍在且账号隔离 | 删除尚缺完整 UI 验收 |
| 位置调整 | 原版分组拖动、待办组件拖动、HTTP读取及刷新位置一致 | 自动布局路径；没有把一次拖动泛化为所有布局模式 |
| 搜索、壁纸、天气 | 搜索实际跳转；官方图片壁纸保存/隔离/刷新；天气详情、选城/刷新 | 自定义上传、动态壁纸与气象准确性未作通过声明 |
| 管理员权限 | 无会话401、普通用户403、CSRF拒绝、修订冲突409 | 后台按钮不是权限边界 |
| 停用和恢复 | Vben 实际点击；旧会话失效；恢复后旧会话不复活；文档摘要不变 | 测试账号已恢复正常 |
| 默认桌面 | Vben读取/修改/保存，游客显示测试分组；老用户版本不变；null恢复通过 | 新用户快照由真实服务集成测试证明；UI创建待手工验收 |
| 备份恢复 | 最新十表含实际V2便签/冲突副本/删除墓碑/回执恢复、PG重启保持；定期归档恢复也已测试 | 不包含角色/ACL灾难重建；24小时间隔未等待完整一天 |
| 桌面/待办整份保存的断网重试 | 当前浏览器标签模拟断网，原界面提示失败；服务端版本不变；联网手动重试后版本增加，原数据及隔离验证通过 | 此行仅指整份保存，不包含V2便签；V2重连自动补传已实测，但关闭页面/崩溃恢复未验证 |

证据根目录：`D:\opt\ddlitab\artifacts\itab-2.3.31`。
主要报告：`browser-apps-server.json`、`browser-desktop-server.json`、`admin-ui-disable.json`、`defaults-http.json`、`backup-restore.json`、`scheduled-backup-restore.json`。过程与局限见 `D:\opt\ddlitab\docs\WORK_STATE.md`。

## 用户手工验收（等待安排）
1. 后台添加一个本项目测试用户：由用户亲自输入新密码并提交；随后检查真实列表及登录。
2. 后台重置该测试用户密码：由用户亲自输入并提交；核对旧密码、旧会话失效，新密码有效，数据保留。
3. 暂时开启自行注册，由用户在原版登录表单中亲自注册并提交；核对新用户默认桌面，然后恢复关闭注册。
4. 检查桌面和后台外观、搜索、壁纸、便签待办以及网址/分组/位置编辑体验。

不要使用真实线上账号、真实个人资料或已有业务库进行这些测试。

## 未完成项与决策
- 旧构建、会话及原生组件测试已按用户决定迁到2.3.31，保留原包与适配字节严格校验。最近一次全套日志为308项通过、0失败、0跳过；见 `D:\opt\ddlitab\artifacts\full-tests-current.txt`。这是本地代码测试，不代表Makers平台构建或浏览器全部验收通过。
- 本期工具免费，不接原站会员或支付；后续DDLI套餐另议。PDF已有7项实际引擎能力及Docker测试，不能据此宣称OCR、Office转PDF或加解密已实现。扩展管理、历史记录和书签管理已按逐项确认保留图标并显示操作说明，实际弹窗及关闭已验；DDLI历史恢复已按用户确认实现三类分项恢复、手动最近5点；仅独立18149测试站启用，未接旧iTab云端。
- 分组删除尚需单独确认；V2增量同步及迁移已实现，仍待双独立浏览器竞争、实际浏览器多页同步、立即关页和崩溃后的未同步编辑恢复验收；离线编辑约半分钟后普通关页再打开自动补传已实测。
- 双会话/不同设备编号真实HTTP竞争及重试通过，原版页面显示双方内容；当前工具只有一个浏览器，不能算两套独立浏览器通过。用户已允许删除新增专用冲突主记录，页面删除及服务端墓碑验证完成，副本和原验收便签保留。
- 用户已确认V2增量同步及迁移纳入第一版，不能以关闭升级入口替代。原版升级/编辑/刷新、重连补传、获准删除和账号切换均已实测；两套独立浏览器的并发冲突完整页面验收仍未完成，细节见D:\opt\ddlitab\docs\NOTES_V2.md。
- 当前目录尚未完成全部独立运行验收，旧目录继续保留。

最终目标是提交完整本地待验收版本，不是发布。即使本地验收通过，更新 `wwvvv/ddlitab` 的 `main` 仍需用户另行明确批准。

## 两个独立浏览器的手工验收步骤（尚未执行）
1. 使用 Chrome 和 Edge（或两个真正独立的浏览器配置），分别打开 http://127.0.0.1:18148/，登录本项目同一个 localadmin 测试账号。普通同浏览器双标签不算此项。
2. A 新建一条标题为“双浏览器手工验收”的专用便签，输入“初始内容”；等 B 能看到同一条记录后，两边都打开它。
3. 只在 A 标签的开发者工具网络面板切为 Offline。A 写入“A 离线修改”，B 保持联网写入“B 联网修改”并等待保存。
4. 将 A 恢复 Online，不手动覆盖或删除记录。等待同步后，两边刷新检查：A、B 两份修改都应保留，冲突副本能打开，其他原有便签不受影响。
5. 记录两边看到的标题/正文及是否出现错误；失败时保留现场，不反复覆盖。结束后确认 A 网络面板恢复正常。新建测试便签暂时保留，删除需另行确认。

这是待执行步骤，不是通过证明。密码只在本机输入，不发到聊天。手工结果需与服务端只读核对一起记录。

## 报告解释
- backup-restore.json 中历史字段 scheduledBackupConfigured:false 来自手动恢复脚本，不代表当前定期备份不存在；定期服务应以 scheduled-backup-restore.json 和容器状态单独核对。旧报告保留，不改写历史测试结果。

## 2026-11-01 补充验收边界
- V2大数据：新建隔离PG测试库内235条合成记录，经当前handler、签名代理和浏览器客户端代码分4页读取；234条可见、1条墓碑无遗漏，第二页失败后完整重试通过。传输在进程内模拟，不是浏览器网络验收。报告：`D:\opt\ddlitab\artifacts\itab-2.3.31\notes-v2-service.json`。
- 桌面重置：原版游客设置中已实际打开本站预览并取消；没有确认重置。游客/登录用户真正重置、图标重置和便签待办保留的完整页面路径还未验收，不应拿现有个人桌面直接试。
- 手动备份：07:23:48 UTC报告10张表恢复一致，PG重启后源库一致；67436字节归档只恢复到新建库，未覆盖原库。定时备份与24小时运行证明另行判断。
- Vben：后续发现旧登录标记/失效cookie导致空白，已修复并重新构建215文件；更新前完整备份旧后台，旧额外文件未删除。新后台正常登录、三个栏目读取、退出后路由保护与失效标记回登录页已浏览器复验；新凭据提交及本次构建的写入路径仍待手工验收。
- Makers：2.3.31组装、后台静态文件复制、默认模板和第一版API签名代理已本地测试；本地检查包明确禁止发布。没有官方平台构建、路由或云端验收，不代表可发布。
- PDF真实浏览器下载验收须先解决下载目录限制；不要再次让文件落到项目目录外。此前外部下载文件未读取、搬移或删除。


## 独立历史测试站 Docker 验证（2026-11-01）
- 地址 http://127.0.0.1:18149/，临时账号 historyadmin。用户已允许使用现有凭据自动验证；未设置或修改密码。
- 原版页面实际创建恢复点、仅待办恢复、V2仅便签恢复已通过。V2恢复后正文回到第一版，版本4/游标6继续增加；桌面和待办未被覆盖，恢复前保护点保留第二版。列表保持最近5点。
- 新网页容器 ddlitab-history2331-web 已构建并健康运行，只绑定127.0.0.1:18149；重启该网页容器后，首页、后台静态入口、历史模块返回200，匿名历史请求401，数据库只读核对仍通过。本轮未重启共享PG，也未替换18148网站。
- 最新12表备份85416字节，恢复到新库 ddli_lite_hrestore_20261101083857245_0c25d4；逐表内容一致，源库未覆盖。包含本次V2历史恢复后的数据。角色/ACL灾难重建及定期历史库备份未验收。
- 全套302项通过、0失败、0跳过；目录检查通过。证据位于 D:\opt\ddlitab\artifacts\itab-2.3.31：history-docker-http.json、history-v2-browser-restore.json、history-backup-restore.json；全套日志为 D:\opt\ddlitab\artifacts\full-tests-current.txt。
- 页面操作证据来自切换Docker前同一测试库的独立服务；Docker切换后完成HTTP与数据库核对，不冒充又做了一次完整浏览器操作。两独立浏览器、立即关闭/崩溃、后台新密码手工提交仍待验收。18148尚未迁移历史表或启用历史功能。


### Docker切换后真实浏览器读取复验（2026-11-01）
重新连接保留tab38并实际reload当前18149 Docker站点。原备忘录打开“V2 历史恢复验收 1630”，仍显示“恢复点中的正文：第一版。”；设置页显示historyadmin，未重新输入密码。原备份恢复页显示桌面版本7，历史弹窗真实读取5个点（16:32:35、16:31:29、16:28:12、16:26:10、16:21:31）。仅读取，没有再次创建/恢复或更改测试内容。
截图history-docker-note.png、history-docker-list.png，报告history-docker-browser.json均在D:\opt\ddlitab\artifacts\itab-2.3.31。此证据补足前轮仅HTTP/数据库核对，但不算Docker下重新执行完整写入恢复流程，也不替代双浏览器验收。18148、原包和数据库结构未改，无推送部署。tab38保留，目录检查通过。本轮无源码修改，未重跑全套；最新源码全套仍为302项通过。


### 独立Docker站点全量资源逐字节核验（2026-11-01）
维护脚本tools/verify-live-assets.mjs新增唯一可选参数--history，默认仍固定18148，显式参数固定18149，不接受任意地址或额外参数。新增参数在任何文件读取/网络请求前校验；--unknown已实际拒绝，日志artifacts/live-assets-invalid-argument.txt。未改变原18148实例。
实际运行node tools/verify-live-assets.mjs --history，退出0：原包593文件严格校验通过，599个公开资源及首页别名与当前源码生成内容逐字节一致，cache-control/no-sniff响应头符合要求，8个私有路径404，首页和session-client的HEAD无响应体。报告artifacts/itab-2.3.31/live-assets-history.json。node --check与目录检查通过。本轮仅改维护脚本，未改运行源码/容器/数据库，也未重复跑业务全套。该结果不替代页面交互或云端部署验收。


### 独立历史库定期备份与实际归档恢复（2026-11-01）
新增维护脚本tools/history-backup-loop.sh、start-history-backup.mjs、verify-history-scheduled-backup.mjs及源码source/container/compose.history-backup.yaml。新容器ddlitab-history2331-backup归独立compose项目ddlitabhistory2331backup，无发布端口、非root、只读根文件系统、cap_drop ALL；只连接项目网络。启动器严格核对PG标签/卷/网络、实例与配置同一historyui库，私密pgpass/database和归档仅放runtime/history2331；不迁移、不恢复源库、不重启web/PG。
首次启动失败是脚本生成时JS replacement对$后单引号的特殊替换导致shell引号损坏；已改用replacement函数重新生成。旧进程日志保留失败痕迹；修正后专用备份容器重新启动，sh -n通过、当前running healthy。再次执行启动器退出0，不创建第二份容器。此失败未影响网页或数据库，未清理失败产物。
实际调度器产生scheduled-20261101T084339Z-1.dump，85416字节，SHA256校验通过；恢复到新建ddli_lite_hsched_1793522637723_6f13a7并保留。12张表均存在，10张稳定业务表逐行摘要与当前源库一致（包含V2和history两表）；sessions/login_buckets恢复但不与实时表比较。报告artifacts/itab-2.3.31/history-scheduled-backup-restore.json，不覆盖源库，未恢复角色/ACL。启动即备份一次，成功后86400秒再次执行；失败300秒重试，超过25小时无成功标记健康检查失败。不自动删除归档，24小时完整周期尚未观察，不能宣称一天运行验收通过。
原18148备份配置和服务不变。原包无修改，无推送部署。目录检查通过；本轮维护/compose变更未重跑业务全套，现有302项测试不当作新备份脚本测试。实际启动、shell语法、归档恢复为本轮直接证据。


### 历史测试站后台只读权限复核（2026-11-01）
新增tools/verify-history-admin-read.mjs，固定18149和history实例命名，仅用已有临时账号新会话核对后台GET；finally退出本脚本会话，不影响浏览器已有会话。实际HTTP验证users/settings两接口：匿名401，普通historyfriend为403，historyadmin为200；用户列表仅返回id/username/nickname/disabled/administrator，不含凭据。注册保持关闭，设置版本是合法安全范围十进制数。首次测试误将PG bigint版本当JS number严格判断导致失败；修正测试接受现有十进制字符串协议后通过，未改产品接口或放宽权限。
报告artifacts/itab-2.3.31/history-admin-read.json。只改变登录相关会话/限流记账，无用户、设置、默认桌面、便签或历史写入；不当后台浏览器或新增密码写入验收。目录检查通过。
已询问最终本地统一验收站点：继续18149且保留18148，或另行允许备份后迁移本项目18148测试库。尚未得到选择，不自行迁移18148；此边界不阻碍当前18149只读核查。


### 历史点保存期间新编辑的提示补齐（2026-11-01）
检查发现history-controller已返回changedDuringSave，但原入口忽略结果，用户不能得知保存期间新编辑可能未包含。history-ui现先结束loading；已提交且检测到新编辑时使用原ElementPlus警告提示“恢复点已保存，但新编辑不一定包含”，建议同步后手动另存。关闭提示或提示失败不重新提交创建，创建失败也不显示成功提示。未改原版渲染树或原包。
新增UI两项测试覆盖提示/关闭/失败/无变化，控制器一项真实逻辑测试覆盖请求中编辑只提交一次。定向UI6项、控制器5项通过；最终全套305项通过、0失败、0跳过（首次304全套未包含最后追加控制器测试，随后已完整重跑305）。仅重建18149网页容器并健康启动，599公开资源逐字节一致；V2历史只读核对仍为version4/cursor6和5点。日志history-docker-warning-start.txt、full-tests-current.txt，未实际浏览器制造保存中的编辑竞争，不声称该弹窗已完成真实交互验收。18148、数据库结构和备份容器不变；无推送部署，目录检查通过。最终验收站点选择仍待回复。


### Docker下仅恢复桌面真实页面验收（2026-11-01）
在18149的historyadmin重新加载当前代码，原侧边栏右键编辑“编程”分组为“桌面恢复验收1650”，原页面提示备份成功，设置显示桌面版本8。进入历史列表选择16:32:35点，取消便签与待办，仅勾选桌面并确认。页面实际自动重载，侧边栏重新显示“编程”，未删除分组或新增账号。
只读tools/verify-history-desktop-browser核对最新恢复回执scopes=[desktop]、整份桌面等于目标、整份apps与保护点相等、V2可见便签正文和游标不变、桌面版本递增；保护点包含临时改名，列表保持5点。回执a2054feb-b12b-4df9-80e4-f6f92f31ca88。报告history-desktop-browser-restore.json，截图history-desktop-confirm.png和history-desktop-restored.png，均位于artifacts/itab-2.3.31。三种分项已有各自实际页面证据，但仅桌面这次是在Docker切换后实际提交，其他两类先前操作后另做Docker读取复验。
注意：旧verify-history-browser与verify-history-v2-browser为当时最后一次恢复的固定场景检查；本次最新回执已是desktop，直接重跑旧脚本将按其严格断言失败，不能删断言伪造通过。旧报告作为带时间的历史证据保留，新场景用新脚本。定期归档早于本次桌面操作，也不能拿旧归档与当前全部业务表相等当要求。
本轮仅新增只读验证脚本和文档/截图；未改产品源码、18148、原包或库结构，无推送部署。目录检查通过；最新全套仍305项，未把页面验证冒充额外代码测试。tab38保留在恢复后的主页。最终统一验收站点仍待选择。

## 18149公共内容及OCR页面补充（2026-11-01）
统一验收18149公共接口origin遗漏已修复；目录真实HTTP200及原页面全部列表、PDF搜索/添加通过。原OCR上传项目内合成PNG、立即识别、轮询后中英文结果显示通过，报告ocr-browser.json、截图ocr-browser-result.png。主套最新309通过，0失败/跳过；原593文件和599公开资源校验通过。18148不动。此为单PNG页面流程，不冒充下载、Office转换、所有OCR格式页面验证或用户最终验收。

## 18149后台页面读取（2026-11-01）
Vben现有historyadmin实际登录，用户管理两行及管理员保护、网站设置注册关闭、默认桌面页读取当前账号桌面均验证。读取我的桌面后没有保存，刷新恢复未设置模板的null；没有改默认模板。证据history-admin-browser-read.json及history-admin-users/settings/default-desktop.png。后台GET权限同时复验401/403/200。停用/恢复、添加用户、新密码、设置写入不在本次通过范围；已询问临时historyfriend停用恢复操作，等待确认。

## 18149公共内容统一复验（2026-11-01）
verify-history-public.mjs实际8条GET及2条拒绝请求通过：天气固定示例、热搜、壁纸和组件目录恢复。浏览器tab40实际显示主页天气/热搜/电影/一言，官方壁纸缩略图显示；未更换壁纸、未下载，不能替代保存/重启验收。报告history-public-http.json及history-public-browser.json，截图history-public-home.png、history-public-wallpapers.png。该tab本次error日志为空，不代表整个系统无错。未改产品源码，无新全套，最新仍309。

## 分组删除竞态回归（2026-11-01）
固定原包SHA的内存适配补齐确认提交时按ID及对象身份找目标、重新检查至少一组。真实函数VM测试先失败后通过；完整主套310项通过，18149已更新并通过公开资源与原包校验。未执行真实页面删除，不将此项算用户删除验收；浏览器删除/取消仍待完成。

## 18149网页重启验收（2026-11-01）
node D:\opt\ddlitab\tools\verify-history-web-restart.mjs实际成功：只重启history网页容器，10张稳定业务表前后逐行摘要/数量一致；专用同一会话重启后仍为同用户，首页200。18148网页、PG及两备份容器ID/StartedAt/running未变。证据history-web-restart.json。不算PG重启、浏览器重载或内存转换任务持久化；脚本退出自己的会话，不动浏览器登录。

## 分组删除取消页面验收（2026-11-01）
取消Promise处理补齐，主套311项通过。18149原界面实际右键编程→移除→Cancel，确认框关闭、分组保留且本页无捕获error；证据history-group-cancel-browser.json及history-group-cancel.png。未点击OK，不代表删除提交或重排竞争页面验收。

## BMP图片转PDF真实接口与页面（2026-11-01）
test-bmp-http实际通过上传/轮询/受限下载/跨账号404，得到1页101x60 PDF并渲染核对红蓝方向。原页面上传同一合成BMP并点击转换，100%和立即下载按钮出现。证据bmp-http.json、bmp-browser.json及bmp-browser-complete.png。HTTP下载仅存项目artifacts，未点击浏览器下载；浏览器完整落盘链路仍未完成。

## 最新数据的实际备份恢复（2026-11-01 17:47）
重新备份当前18149测试库，归档87737字节，恢复到新库ddli_lite_hrestore_20261101094725732_d8a2cd。十二表逐行摘要/数量完全一致，源库恢复后仍未变。报告history-backup-restore.json。归档仅runtime/history2331/backups，既有归档/库保留；不覆盖源库、不重启PG、不恢复角色/ACL，不算24小时调度周期验收。

### OCR超时补充（2026-11-01）
实际独立断网容器、0.05 CPU资源限制下，先验证合成小图中英文识别，再运行1600万像素平铺图；真实61096ms返回TIMEOUT并自然退出0、无OOM。报告D:\opt\ddlitab\artifacts\itab-2.3.31\ocr-real-timeout.json。限于真实引擎超时/退出，不是页面超时验收或正常性能指标；此前0.5 CPU样例正常完成、未触发超时的失败断言日志仍保留。

### 双页标题同步（2026-11-01）
修复已接受远端标题未更新当前编辑框的问题；固定SHA内存适配，原包不改。18149 tab43/44同一测试便签双向顺序改名，列表与标题框均自动同步，正文未变。notes-title-fixed-browser.json为本轮证据；不是双独立浏览器或同时冲突验收。主套312通过，严格资源校验通过。

### 18149桌面编辑组合（2026-11-01）
原版tab47新增专用分组/文字网址图标→改名和改URL→保存→刷新→重新打开编辑框，名称/URL仍在；未访问示例网址，无删除。实际DB revision11→15；其他账号和apps、便签V2及历史数据不变。原有布局和网址保持，3个旧图标使用计数补写另行记录，因此不宣称桌面字节级完全不变。证据：D:\opt\ddlitab\artifacts\itab-2.3.31\history-desktop-edit-browser.json、history-desktop-edit-db.json及history-desktop-edit-deltas.json；可视截图history-desktop-edit-url.png。只覆盖此创建/编辑/保存/刷新流程，不是删除、重置、拖动或壁纸修改验收。

### 18149自由布局组内单图标拖动（2026-11-01）
首轮开启原自由布局、拖动1,1→3,3，意外引擎URL覆盖和size默认字段导致严格核对失败，初始失败证据保留。修复统计初始化对已有搜索URL的覆盖后，另建retry基线，实际3,3→4,2、刷新仍4,2；DB revision18→19，除目标pos/revision外全量documents严格一致，便签/历史摘要一致。D:\opt\ddlitab\artifacts\itab-2.3.31\history-desktop-drag-db.json、history-desktop-drag-browser.json及history-desktop-drag-reloaded.png。只覆盖组内单图标；historyadmin原自由布局保持开启，首轮搜索旧值未自动恢复。315主套及593/599严格资源检查通过。

### PDF组件范围调整（2026-11-01）
用户明确暂缓PDF组件，不再推进后续实现/专项验收；原件、已有代码和历史证据保留。未实现项仍未完成，不作为当前非PDF主目标的推进内容；无安装Office引擎、推送或部署许可。

### 18149管理默认桌面写入与写权限（2026-11-01）
Vben真实保存当前账号桌面为默认模板、刷新核对，再填写null保存并刷新恢复初始未设置状态。site_settings revision1→2→3，注册全程关闭；9张稳定业务表完全一致，未覆盖老用户。报告D:\opt\ddlitab\artifacts\itab-2.3.31\history-default-template-saved.json、history-default-template-restored.json、history-default-template-browser.json。只验证模板保存/恢复，不验证新账号继承（未新建账号）。
实际settings PUT拒绝矩阵：匿名401、普通用户即使有效CSRF也403、管理员缺CSRF或错误Origin/client均403；前后完整settings和revision一致。报告history-admin-write-guards.json；仅清理脚本自有会话。账号停用/恢复和注册开启仍未操作，不把本项当停用失效验证。

### 管理认证等锁后过期（2026-11-01）
新建隔离PG最小样例库，实际观察认证查询等在会话行锁上，PG时钟确认等锁期间过期；修复前错误放行且样例设置版本增长，修复后401并保持版本，未过期控制组正常。前后报告D:\opt\ddlitab\artifacts\itab-2.3.31\admin-lock-expiry-before.json、admin-lock-expiry-after.json；两个新样例库保留，现有业务库未用于复现。317主套通过，18149运行源码SHA匹配after探针，5项HTTP写权限拒绝复验通过，原包/资源严格核对通过。不是用户账号停用/恢复或浏览器会话过期验收。

### 18149账号停用会话失效与恢复（2026-11-01，用户本次明确授权）
Vben tab51实际停用historyfriend，独立HTTP旧会话session/desktop/apps均401，正确凭据新登录401；全部该用户会话已撤销。完成检查后立即在Vben恢复，页面状态正常；旧会话仍401，新登录和文档读取均200。恢复后10张稳定业务表完整摘要一致，密码/原桌面/便签/待办/历史点未改。没有删除数据、改密码或碰18148。
证据D:\opt\ddlitab\artifacts\itab-2.3.31\history-disable-browser.json、history-disable-ui-http-db.json、historyfriend-disabled.png和historyfriend-restored.png。自动恢复兜底未使用；helper已退出0且自己的临时会话均退出，浏览器管理会话保留。不是新账号/新密码流程或双独立浏览器手工验收。

### 18149官方静态壁纸（2026-11-01）
原壁纸图标→官方壁纸→草地蓝天图→切换→关闭→刷新，画面仍在；DB19→20，保存图片与原列表缩略图同origin/path，其他桌面字段、他人文档、便签及历史数据不变。证据D:\opt\ddlitab\artifacts\itab-2.3.31\history-wallpaper-db.json、history-wallpaper-browser.json、history-wallpaper-reloaded.png。未上传私人文件或下载，不泛化为动态/自动轮换/所有来源。
必应4k链接初载曾含undefined，等待数据加载后已显示完整href；history-bing-link-read.json记录此更正，未验证下载，不列为已复现的持续故障。Ctrl+G工具动作失败，快捷键未验收。

### 当前18149网页/备份停启和最新数据恢复（2026-11-01）
新增专用停止器实际只停18149网页和备份，再用既有history启动器启动；端口停止响应、两个容器再healthy、原cookie仍有效、十张业务表一致，18148和共享PG未停止。报告D:\opt\ddlitab\artifacts\itab-2.3.31\history-lifecycle.json。不是Docker Desktop或PG冷启动证明。
当前88913字节手工归档真实恢复到新库ddli_lite_hrestore_20261101111032132_e7be84，12表数量及摘要一致，源库未变；history-backup-restore.json为最新证据。317主套及593/599严格资源核对实际重跑通过。local-handoff-current.json核对当前状态及13份分范围报告，整体/用户验收和发布许可仍为false。
LOCAL_RUN已改为18149专用命令，原说明完整副本保留；MANUAL_ACCEPTANCE是未执行的用户手工清单，不把文档存在当验收通过。

### 重置预览取消（2026-11-01）
游客与现有historyadmin两种状态，各自实际打开设置/图标重置预览再取消，共4次。预览显示默认版本和分项范围，未点确认重置；十张稳定业务表摘要一致。证据D:\opt\ddlitab\artifacts\itab-2.3.31\history-reset-cancel-browser.json及history-reset-cancel-db.json。此项不是实际重置提交通过，游客缓存全量等值未测。

### 获准的新建测试分组删除提交（2026-11-01）
取得用户本次明确确认后，只删除DDLI 桌面组合验收已编辑分组及其中1个示例网址。提交前重新确认数据未漂移；原确认框OK后备份成功，DB20→21，刷新仍为原6组。其余桌面/账号/apps、便签待办和历史数据严格不变；不动18148。报告history-group-delete-db.json、history-group-delete-browser.json、history-group-delete-reloaded.png。新建/拖动该组的旧证据仅为历史，不代表该组当前仍在。

### 同浏览器双页同时改便签（2026-11-01）
原版UI两页对新测试便签同时输入，修复前B被另一页缓存盖掉，DB仅A；失败证据保留。固定SHA内存适配加入每页基线三方合并和事务内读写后，实际两页复测留下A主记录/version4及B副本/version1，刷新后分别读取仍在；原有便签、其他账号、回执及七张其他业务表不变。证据D:\opt\ddlitab\artifacts\itab-2.3.31\history-notes-race-after.json、history-notes-race-fixed-browser.json及fixed-main/replica截图。主327通过，593/599严格核对通过；这仍不是双独立浏览器验收。

### 立即关页：真实失败，优先修复（2026-11-01）
在新建专用便签中，只有一个页面参与，标签级离线后输入新行并立即普通关页，输入调用开始到关页完成193ms，无额外等待。关闭后服务端仍基线；新联网tab56重开只见基线，新行未恢复，PG仍version2/cursor21。history-notes-immediate-browser.json reopenVerified=false、history-notes-immediate-reopened.json passed=false；不是待补证据或已通过。原5条便签及七张其他业务表未变，没有通过API补写丢失行。下一步修复此窗口并复测，不能用旧等半分钟关页路径替代。不是崩溃或断电测试。

### 立即关页修复后的同场景复测（2026-11-01）
先把同步恢复记录放到H入口，真实复测仍丢行，失败已另存H-only证据；随后前移到本地编辑操作完成后，避免只依赖关页事件。唯一页离线输入、341ms内普通关页、无额外等待；关闭后服务端仍基线，tab58新联网页恢复新行并自动同步到version3/cursor22，再次刷新仍在。原5条便签、其他账号和七张其他业务表不变。D:\opt\ddlitab\artifacts\itab-2.3.31\history-notes-immediate-browser.json、history-notes-immediate-reopened.json及history-notes-immediate-reloaded.png为当前通过证据，before-fix与h-only历史失败保留。
原版富文本用双LF表达两个段落，验证器已由错误单LF预期改为完整原生Markdown精确匹配；格式误差的原始报告单独保留，不仅用marker存在判断通过。338主套及593/599严格资源核对通过。这只证明本次普通立即关页；不是强制崩溃、断电、空间耗尽或双独立浏览器。新检查点账号/缓存切换组合仍需页面复验，用户手工项仍未执行。

### 已保存便签的退出、游客与重登（2026-11-01）
当前页起始已是游客，先用经批准的historyadmin临时账号登录，在原版UI新建V2 重登写入验收 2032并确认服务端version2/cursor24。退出框明确提示清测试浏览器个人缓存，用户当次批准后才确认退出；游客页不显示测试账号便签，DB业务表不变。重登并刷新后正文仍在。证据D:\opt\ddlitab\artifacts\itab-2.3.31\history-account-cycle-created.json、history-account-cycle-guest.json、history-account-cycle-reload.json、history-account-cycle-browser.json及history-account-cycle-reloaded.png。
此项仅一浏览器一临时账号、退出前已同步的场景；未同步时退出、不同账号及用户暂缓的双独立浏览器不能据此算通过。sessions/login_buckets正常会变动，不称全部12张表不变；没有改密码、创建账号或删除任何便签。

### 未同步退出：隔离模拟失败及修复（待真实页面复测）
对真实保存调度器和退出桥使用无网络、无真实账号/数据库的夹具：模拟队列尚有待发送待办时退出，旧路径先撤销会话、清缓存，随后保存失败；logout-unsynced-before-fix.json记录失败。已增加退出前本地持久化、配置队列和V2同步检查，失败保留页面不撤销；撤销前再次核对，保留旧版便签不强制升级。修复后隔离模拟先保存后退出，logout-unsynced-probe.json通过；主350通过及593/599校验通过。此前真实退出针对已同步内容且是旧运行版，不能代替新保护的实际页面或未同步验收。

### 最新已同步数据的真实备份恢复（2026-11-01）
等待未同步退出许可时，对18149执行实际归档90013字节并恢复到新库ddli_lite_hrestore_20261101125242961_e6302e；12表数量/SHA均与当时源库一致、源库未覆盖，7条V2便签和5个历史恢复点均包含。报告D:\opt\ddlitab\artifacts\itab-2.3.31\history-backup-restore.json，先前报告另存before-logout-pending。
目标便签新添的离线测试行尚未上服务器，所以不在此归档里；旧正文已包含。此验收不证明本机未同步数据进备份、PG冷启动、24小时完整周期或角色/ACL恢复。

### 全新隔离环境的网页与PG同时停启（2026-11-01）
等待未同步退出的单次许可时，使用与18149运行中完全相同的网页镜像、全新PG18容器、独立数据卷和internal网络，创建没有真实用户资料的样例库；不开放宿主端口，不复制已有数据库或账号。通过该隔离网页容器内部的真实HTTP登录样例账号，写入待办、V2便签及历史恢复点，然后实际先停网页再停PG，再先启动PG再启动网页。原样例会话仍可用；桌面、待办、便签、历史预览均与停启前一致，12张样例表的数量及SHA前后一致（其中管理员表为空）。先后两套全新隔离环境均通过，第二套报告同时保存逐表前后摘要：`D:\opt\ddlitab\artifacts\itab-2.3.31\isolated-coldprobe-current.json`。
两套探针容器已停止，容器、卷和internal网络保留。原18148/18149网页及备份和原项目共享PG共5个容器的ID、启动时间和运行状态未变；离线便签的数据库基线也仍未变。本项不是用户浏览器验收，不证明原18149共享PG、Docker Desktop或整机冷启动，不等于用户验收或发布许可。

### 隔离新用户默认桌面和异常设置（2026-11-01）
全新隔离库以假管理员、假注册用户和假后台创建用户，通过容器内部真实HTTP验证：关闭注册被拒绝、开启后可注册、再关闭；先后保存A/B默认桌面，新注册用户保留A、后来后台创建用户得到B，已存在的样例账号桌面不受后续改动覆盖；普通用户不能修改设置或创建用户。没有操作18149账号或其默认设置，也没有进行用户真实注册/浏览器验收。
原18149同镜像在独立样例中另发现：向后台提交`unionConfig`为对象的错误默认桌面时返回200，随后公共默认桌面接口返回503。修复前报告`D:\opt\ddlitab\artifacts\itab-2.3.31\isolated-admin-current.json`保留该实际失败。源码统一后台保存和模板读取的校验后，修复后隔离候选镜像对同样输入返回400，公共接口仍200；正常新用户继承和拒绝越权场景也再通过，报告`D:\opt\ddlitab\artifacts\itab-2.3.31\isolated-admin-fixed-current.json`。候选镜像由当前运行镜像叠加两个修复文件、禁止网络构建，未安装转换引擎；不是18149已更新的证据。
源码主套352通过，原包593文件/18149公开资源599项再次严格校验通过。为保留尚未同步的测试行，本轮未重启18149；运行容器的admin/template摘要与修复源码不同，此修复仍待更新18149并核对。离线退出的单次许可、用户手工账号操作和完整本地验收仍未完成。

### 18149启动前检查与模拟执行（2026-11-01）
新增启动前检查，核对确为本项目PG18容器、镜像、卷及网络别名，5432仅映射127.0.0.1:15439，并验证18149配置与独立测试库一致；使用只读事务检查schema版本及便签V2、历史、站点设置的必需字段。当前运行PG实际只读检查通过，报告`D:\opt\ddlitab\artifacts\itab-2.3.31\history-startup-readonly.json`。延迟/短暂连接错误会有上限重试，身份不符、库结构缺失或超时不执行网页启动；覆盖这些分支的是单元模拟，不是假称已实际停PG测试。
新版18149启动器先运行同一检查，再核对网页容器归属，最后才会写容器配置及执行compose；不会自行启动共享PG。结合当前真实PG和网页归属做了一次模拟启动，配置生成只在内存，compose没有执行；5个保护容器状态及现有容器配置文件未变。报告`D:\opt\ddlitab\artifacts\itab-2.3.31\history-startup-dryrun.json`。本轮主套363通过；实际新版启动器、共享PG停启及Docker Desktop冷启动尚未验收，等待离线便签数据安全及用户对共享PG启动方式的决定。

### 2026-11-02：实际启动及当前版正常退出重登
- 上轮收尾证据：独立假账号测试库中，真实HTTP的图标/设置重置及重试幂等、其他内容不变通过（D:\opt\ddlitab\artifacts\itab-2.3.31\isolated-desktop-reset-current.json）；独立PG实际从停止被同一启动状态函数拉起通过（isolated-pg-autostart-current.json）。均不是18149页面重置或真实共享PG验证。
- 本轮实际恢复：Docker原先不可用，正常退出一次错误启动再重开成功；实际新版启动器启动停止中的原共享PG和18149。原PG容器/卷不变，18148网页仍停止、ID/StartedAt不变；启动后、登录前12表与上次手动归档一致。后台admin/template修复已进入18149、SHA与源码相同。证据：D:\opt\ddlitab\artifacts\itab-2.3.31\history-startup-actual.json。
- 真实页面：当前版已保存内容正常退出后游客不显示个人便签，重登仍可读原正文；Vben三栏目正常。证据：D:\opt\ddlitab\artifacts\itab-2.3.31\history-current-saved-logout-browser.json及history-current-saved-relogin.png；只读便签校验仍通过，593原件/599公开资源通过。
- 原离线测试的两页已不存在，未上传测试行未在新浏览器恢复；旧未同步退出场景未完成，不算通过。没有直接写库补行。新账号/密码、双独立浏览器及18149页面重置仍留待实际验收。最新完整源码日志372通过来自上轮，未冒充本轮重新运行；本轮运行了真实启动、页面和只读校验。PDF继续暂缓，不推送部署，整体未通过。
