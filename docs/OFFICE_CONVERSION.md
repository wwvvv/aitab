# Office 转 PDF：隔离样例方案（待用户确认，2026-11-01）

## 已核实，不是已实现
- 原2.3.31 Content-B_zHcnaO.js提供Word doc/docx、Excel xls/xlsx、PPT ppt/pptx三个入口，上传路径分别wordConversion/excelConversion/pptConversion；原件不改。
- 当前Node Worker引擎没有这六种输入的转换实现。其15MiB输入、60秒任务上限和50页输出约束不能因增加Office而自动取消。
- 当前网页容器只有Node/PDF/OCR依赖，/tmp为32MiB；不把已有/tmp当Office运行能力证明。
- LibreOffice官方说明要求可写用户profile，支持headless及convert-to/outdir；因此候选方案不同于现有纯Node内存Worker。需要先确认，不能悄悄更换。

## 提议的第一步（尚未执行）
只构建独立样例镜像；不更换18149/18148、不挂数据库或账号配置。一次性容器禁网、非root、只读根目录、丢弃capabilities，有进程/内存/CPU和时间上限。只读挂载项目内合成样例；任务输入副本、profile和输出仅在有容量上限的tmpfs。用唯一任务目录，成功、失败、超时都销毁本次容器；只将非私人合成样例的验证证据输出artifacts。
该表述保证不写应用持久卷/宿主上传目录，不声称已证明操作系统swap层绝不写物理磁盘。若需要该级别保证，须另核实Docker虚拟机内存/交换配置，不能偷换承诺。
正式接入如何隔离转换进程与网站/数据库、任务取消时终止整个子进程树、禁止宏和外部链接刷新、限流及排队等，均须样例验证后具体设计；不把headless等同沙箱，不向网页容器挂Docker socket。

## 当前已准备的验收材料
维护脚本 D:\opt\ddlitab\tools\prepare-office-fixtures.mjs 仅使用已安装的锁定依赖，生成 D:\opt\ddlitab\artifacts\office-fixtures 下三份纯合成OOXML输入及manifest：
- acceptance.docx：中英文、明确分页的两页内容。
- acceptance.xlsx：两工作表，中文项目与120+80=200公式/缓存结果。
- acceptance.pptx：两张中英文幻灯片。
实际写入后重新读取：DOCX XML文本与分页、XLSX两表与公式结果、PPTX两张slide文本均核对通过，记录字节数和SHA256。输入复验不是输出转换验收，manifest明确pdfConversionTested=false、legacyFormatsPrepared=false。
尚未准备真正二进制doc/xls/ppt，不允许把OOXML重命名后充数。后续旧格式样例需要真实导出并检查文件头与内容；同一引擎往返样例的局限需记录，不当作所有外部Office文档兼容证明。

## 转换通过标准
六格式分别核对PDF真实页数、文字内容、中文字体、表格/公式值和幻灯片顺序，并渲染检查布局。坏文件、伪扩展名、加密输入、超量解压、超时/取消、并发隔离、任务清理分别测试。不能把一个DOCX成功扩展为全部Office成功；界面保留原入口，能力列表只能在真实引擎可用时发布。

## 依据
- 当前源码：D:\opt\ddlitab\source\webos\ddli-lite\tools\pdf-engine\engine.mjs、worker.mjs、D:\opt\ddlitab\source\container\Dockerfile与compose.history.yaml。
- [LibreOffice启动参数](https://help.libreoffice.org/latest/en-US/text/shared/guide/start_parameters.html)，2026-11-01读取。
- [LibreOffice PDF导出参数](https://help.libreoffice.org/latest/en-US/text/shared/guide/pdf_params.html)，2026-11-01读取。
官方能力是候选技术依据，不是本项目已安装、已隔离或已通过转换的证明。

## 最新决定：继续讨论，不安装（2026-11-01）
用户明确回复“先继续讨论，不安装转换引擎”。因此上述独立LibreOffice样例仍未获准执行：不安装依赖、不构建Office转换镜像、不启动转换试验。现有三份合成输入可保留，不代表用户批准技术方案。下一步先讨论实际文档类型、版式要求和使用频率，再确定引擎及资源安排；六格式原需求不因讨论而自动删减。

## 效果要求已确认（2026-11-01）
用户选择“普通文档能阅读即可，允许一定排版差异”。因此第一版不以合同级逐像素复刻为验收目标；仍需检查内容完整、中文可读、表格与公式显示值、幻灯片顺序，不能因允许版式差异而允许漏页/缺字或返回损坏PDF。Word/Excel/PPT六格式范围没有删减。
这只是效果要求确认，不是安装许可。用户此前“先继续讨论，不安装转换引擎”继续有效；LibreOffice方案仍未批准实施，现状仍未实现Office转PDF。后续需结合使用频率讨论并发/排队，再由用户决定是否开始隔离样例验证。

## 最新优先级：PDF组件先不做（2026-11-01）
用户明确暂缓PDF组件。此前确认“普通文档可读、允许排版差异”和“先按少量使用设计，后续扩容”保留为以后讨论的偏好，不是安装许可；本期不再推进Office引擎、排队设计或专项测试，不安装/构建转换引擎。已有合成样例与代码保留，不当作Office已经实现。以后恢复该组件时再确认下一步。
