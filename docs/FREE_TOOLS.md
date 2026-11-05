# 免费工具缺口核查（2026-11-01）

## 用户已确认的边界

第一版免费使用，后面再讨论DDLI自己的付费套餐。不接原站会员或支付；不因尚未实现而把原功能静默删出范围。保留2.3.31原包及原界面。当前不能声称全部原工具已经可用。

## 从当前代码核实的事实

- 原入口：`D:\opt\ddlitab\source\vendor\itab-2.3.31\chunks\Content-B_zHcnaO.js`，本轮只读。
- 原OCR是**上传一张图片、显示识别文字**：接受 `.jpg,.jpeg,.png,.bmp`，提交 `/api/ocr-tool/ocrImage`，得到任务ID，再通过原轮询和“OCR结果”弹窗展示文字。不是扫描PDF整本OCR，也不是自动还原Word版式。
- 原Office转PDF明确有Word（doc/docx）、Excel（xls/xlsx）、PPT（ppt/pptx）三个入口。不能只实现其中一种却称Office转PDF完成。
- 当前引擎：`D:\opt\ddlitab\source\webos\ddli-lite\tools\pdf-engine\engine.mjs`。Worker有60秒上限、输入字节/像素/页数限制；当前约定不接受路径/URL，不写用户文件到磁盘。
- 当前服务：`D:\opt\ddlitab\source\webos\ddli-lite\src\component-handler.mjs`。能力白名单现为8种（7项PDF＋图片OCR）；底层引擎另列compress-pdf，不据此宣称网站提供第9种。能力状态应继续按实际服务端白名单交集报告。
- 当前18149 Docker含构建时校验的中英文OCR模型，运行时不下载；没有Office转换程序。现有PDF文字导出不具备OCR能力；扫描件无文字时明确失败，不可伪造空白成功。

## 尚未完成

| 项目 | 现状 | 下一步验收要求 |
| --- | --- | --- |
| 图片OCR | 18149原版页面合成PNG中英文识别已通过，JPG/BMP已有Docker引擎证据 | JPG/PNG/BMP实际图像识别、原任务轮询/文本弹窗、中文与英文样例、错误/取消/超时、账号隔离、临时数据到期清理 |
| Office转PDF | 三类原入口存在，本站无引擎 | 六种原输入格式逐项实际转换并核对页内容；不能用PDF转Office的反方向测试充数 |
| PDF加密/解密 | 原入口存在，本站未实现 | 密码错误与正确、输出可打开与权限语义；禁止把移除入口当已完成 |
| 浏览器下载 | 引擎及HTTP内容已有证据，页面落盘目录受限 | 先确保下载落在项目内，再验证完整上传→转换→下载；不得再次写出工作目录 |

## 下一项实施顺序（计划，不是完成声明）

先补**原版图片OCR**，其输入和输出契约已从原包查明。优先保持现有Node Worker、账号隔离、内存临时数据和超时取消机制，不能直接把用户图片交给原站或第三方服务。依赖和语言模型须先确认来源、大小、加载方式与许可证；运行时不能临时从外网拉模型。若所选实现需要改变现有无文件落盘/隔离方案，先说明差异再决定，不悄悄换方案。

实施必须同时覆盖引擎、服务端任务与结果、原轮询/结果弹窗、能力列表和实际Docker样例。仅安装依赖、写接口或通过替身测试都不能算OCR完成。之后再处理Office和加解密，不将它们的缺口隐藏在“免费”说明后。

本轮仅完成契约核查。未安装依赖、未下载模型、未修改产品源码/镜像、未上传用户文件、未调用原站转换服务。


### 图片OCR依赖与中英文合成样例验证（2026-11-01）
查阅Tesseract.js官方本地加载/API文档（https://github.com/naptha/tesseract.js/blob/master/docs/api.md），并核对npm：tesseract.js 7.0.0，eng/chi_sim数据包1.0.0，均精确写入现有pdf-engine package/lock；安装禁用生命周期脚本，npm缓存限定artifacts/npm-cache。registry标注引擎Apache-2.0、数据包装MIT，最终分发许可仍需随实际依赖资料核查，不凭此声称所有数据来源权利已审完。npm提示若干现有传递依赖弃用，没有擅自升级其他依赖。
新增tools/probe-ocr.mjs，在artifacts生成纯合成中英文图片及本地模型目录；输入不是用户文件。直接提供语言data对象首试失败，检查7.0.0实际代码发现初始化把对象data当语言名；没有修改node_modules或向网络回退，改为官方标准字符串语言+本地langPath，cacheMethod=none。再次实际识别得到DDLI OCR 2331和“历史 恢复 测试”，断言英文及中文去空格后相等通过，约948ms。脚本另加60秒进程看门狗，正常路径finally释放worker。
模型gzip英文2952873字节、简中1718768字节，SHA256写入artifacts/itab-2.3.31/ocr-probe.json；输出日志artifacts/ocr-probe-output.txt，合成图ocr-probe.png。未将模型放根目录或复制旧node_modules。目录检查通过。此为Windows宿主合成样例，networkIsolationTested=false、siteIntegrated=false；尚未构建无网络Docker验证、加入服务端/原版UI或能力列表，不能称OCR已交付。两网站镜像与数据库均未改，未推送部署。


### OCR无网络Docker验证（2026-11-01）
以当前Dockerfile和已锁定OCR依赖构建新标签ddlitab-ocr-probe:local，不替换18148/18149镜像。新增tools/ocr-docker-probe-entry.mjs；一次性容器network none、readonly、cap_drop ALL、no-new-privileges、1GiB内存、64进程上限、64MiB /tmp，仅只读挂载项目内合成PNG与脚本，无端口或数据库配置。实际uid1000，中英文模型SHA校验后在/tmp整理本地langPath，禁用缓存；英文DDLI OCR 2331及中文历史恢复测试识别通过，约1260ms。退出后只移除本次临时容器，测试镜像保留。
报告artifacts/itab-2.3.31/ocr-docker-probe.json记录imageId和限制，构建日志ocr-probe-build.txt，输出ocr-docker-probe-output.txt。同一新镜像无网络只读运行原PDF引擎28项测试，全部通过，日志pdf-engine-ocr-deps-tests.txt。此为合成PNG可行性与旧引擎回归，不涵盖JPG/BMP、错误输入、取消/超时、服务端任务或原版页面。本站能力列表仍只有既有7项，OCR尚未接入，不标可用。没有修改两个网站、数据库或原包，无推送部署，目录检查通过。下一步应将模型准备移入镜像构建并实现受限OCR worker，不能让正式请求临时写模型或下载模型。


### 受限图片OCR引擎实现与回归（2026-11-01）
新增ocr.mjs和ocr-models.mjs；image-ocr在原convertPdf独立Worker中识别单张PNG/JPEG/BMP，格式头和1600万像素先验，15MiB总输入及60秒/取消机制沿用，文字输出限1MiB。空白NO_RECOGNIZED_TEXT、模型缺失/漂移OCR_MODELS_UNAVAILABLE；运行不写模型、不缓存、不联网下载。构建准备模型函数只用于Docker构建/测试，默认镜像内models；操作者测试环境变量只允许绝对本地路径，不向API暴露。
本地及API Dockerfile增加模型构建步骤。首次主回归因严格API闭包缺两个新文件失败，按确切文件名扩展apiSources；动态包名解析改为两个固定require.resolve，未放宽闭包检查。API组装测试13项通过；最终主服务全套305项通过。引擎manifest新增第9项，测试由原8项计数改为明确9项完整列表，网站白名单仍7项未开OCR。
新OCR4组覆盖PNG/JPEG/BMP实际识别、非图像、超像素、非法选项/多文件、模型缺失、空白及取消。初版默认字体把DDLI识别为DOLI（真实精度问题，不改识别输出），改用先前已核实字体的确定性样例通过；不能承诺所有字体准确。Docker用只读挂载合成中英文图避免依赖宿主字体，三格式均检查中英文结果。新一次性无网络、只读、非root、1GiB限制镜像共32项通过，日志ocr-engine-docker-tests.txt；主日志full-tests-current.txt，构建ocr-engine-build.txt。
仅更新ddlitab-ocr-probe:local测试镜像，未重建两个网站或改变数据库。未接OCR HTTP任务/结果/原版轮询弹窗，未完成实际OCR超时强制终止专门测试；原60秒边界沿用，不把取消测试当超时测试。原包未改，无推送部署，目录检查通过。


### OCR任务、结果和原版契约接线（2026-11-01）
component-handler启用既有传输白名单/pdf/ocrImage，复用受限队列、multipart、会话/CSRF、owner、15分钟内存清理及取消。OCR记录type2/转换类型OCR识别；仅当前任务轮询返回UTF8文字，历史列表只返回元数据。文本须UTF8有效、非空，JSON编码后超过900000字节拒绝，不截断；避免通过代理1MiB响应上限时才失败。文字下载MIME固定text/plain;charset=utf-8。新增明确无文字/坏图/模型未就绪提示。record增加includeText后同时把map(record)改为显式lambda，避免数组下标误当布尔值让第二条起泄漏大段文字；两条OCR记录测试覆盖此点。
引擎新增availableOperations，核对本地模型齐全且hash正确才广告image-ocr；没有模型时保留其他能力而不显示OCR。原版OCR上传路由已有映射且轮询原本使用同一getCovertStatus；设置权益增加图片OCR中英文标签，轮询生成扩展名对type2固定txt，不用识别文字猜扩展名，原包与DOM不改。
新增3组handler测试，覆盖任务文本、跨账号404、列表不含正文、无效UTF8/空白/JSON膨胀、过期取消；handler共15项通过，主全套308项通过。引擎新增能力发现测试，无网络只读Docker总33项通过。仅更新18149网页容器，实际HTTP上传合成中英文PNG、真实OCR与轮询成功、朋友访问404及列表隔离通过，测试自身临时任务清理且专用会话退出，浏览器会话不动。报告ocr-http.json明确browserVerified=false；日志history-ocr-start.txt、ocr-handler-tests.txt、ocr-engine-docker-tests.txt。599公开资源与当前源码一致，原包593文件校验通过。
尚未实际点击原版OCR上传/结果弹窗，不能把HTTP代替UI验收；模型能力发现失败后的动态恢复需重启服务才刷新缓存。原18148、库结构和历史数据不改，无推送部署，目录检查通过。

## 当前页面验收更新（2026-11-01）
18149目录503由公共接口缺少确切本机origin引起，已补充且先红后绿回归通过。原搜索/添加PDF→上传合成PNG→识别→显示中英文结果已实际完成，证据见 D:\opt\ddlitab\artifacts\itab-2.3.31\ocr-browser.json 与 ocr-browser-result.png。没有执行下载或私人文件上传。主套309通过，仍不宣称Office和加解密完成。


## 图片转PDF的BMP补齐（2026-11-01）
原界面允许BMP，引擎此前却只收PNG/JPEG；现已用已有Canvas在Worker内解码BMP并转内存PNG嵌入PDF，无新增依赖或临时落盘。实际24位BMP正反行方向、补齐行、输出PDF尺寸和渲染红蓝像素通过；截断/超像素拒绝。独立无网Docker引擎34项通过，主套311通过，18149已更新。BMP HTTP/原版页面流程仍待验收，不将引擎成功当界面全部通过。

### BMP接口/页面补充
2026-11-01：18149实际HTTP上传BMP、轮询、授权取回PDF与朋友404通过，输出1页101x60且渲染红蓝方向正确。原页面BMP上传→转换100%通过。未点击浏览器下载，不将HTTP内容验证混成浏览器落盘验收；证据D:\opt\ddlitab\artifacts\itab-2.3.31\bmp-http.json和bmp-browser.json。

## 最新范围说明（2026-11-01）
用户明确“PDF组件先不做”：后续开发/专项验收暂停，Office和加解密不再作为当前推进项；历史实现和证据保留，原件及入口不擅自删除。本文前述结果仍为各自时间与范围的记录，不代表整个PDF组件交付完成。
