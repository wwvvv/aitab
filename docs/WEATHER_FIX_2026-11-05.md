# 天气组件问题修复（2026-11-05）

## 复现

在 `https://web.ddli.cn/` 全新游客浏览器，原版天气卡片先显示 `0° / AQI / / 最高° 最低°`；等待初始化后显示云端出口定位的“上海”。公网 `/api/getLocation` 实测返回上海，而 `/api/getWeather`、`/api/weather/24`、`/api/weather/city` 直接调用正常。定位是云端 API 代访客向 iTab 请求，得到的是服务器出口城市，不是访客所在城市。

## 最小修改

- `source/webos/ddli-lite/src/weather.mjs`：移除 iTab 服务器出口 IP 定位，`/api/getLocation` 直接返回默认南昌（`101240101`、`115.89,28.68`、不含访客 IP）。保留 Open-Meteo 天气/空气质量/城市搜索以及用户手动选城。
- `source/webos/ddli-lite/src/itab-2331-site.mjs`：复用原版摘要锁定的适配层，将尚未获取天气时的假 `0°` 和空 AQI 改为“加载中 / --° / AQI --/--”，有真实数据后保持原版天气布局。
- 更新 `tests/weather.test.mjs`、`tests/site-settings.test.mjs`。原始 2.3.31 文件未修改。

这不是精准定位：原版“定位”按钮现在恢复默认南昌。若以后要提供访客真实城市定位，应另行决定可靠的客户端/边缘位置来源；此次不添加服务、不修改其他模块。

## 验证与构建

- 定向测试 `19/19`；完整 `npm test` 为 `509/509`，0 失败；`node tools/check-layout.mjs` 通过。
- Chrome 浏览器只覆盖两条尚未发布的天气路径（默认位置 JSON、天气卡片 JS），其余请求走原生产入口。观测由 `加载中 / --°` 正常转为 `南昌 / 18° / 晴 / AQI 优/25`，并触发 `/api/getLocation`、`/api/getWeather`、`/api/weather/24`；无页面异常。证据：`artifacts/weatherfix-browser-candidate-20261105.json`。
- API 候选：`artifacts/weatherfix-api-20261105`，共 4,577 文件，与前一 API 候选相比仅 `webos/ddli-lite/src/weather.mjs` 变化，见同名 `.verification.json`。
- Makers 候选：`artifacts/weatherfix-makers-20261105`，共 5,385 项。相较前一源候选仅天气模块和一个天气卡片所在 JS 文件变化；EdgeOne 官方构建与路由生成成功，5,302 个静态文件均与源清单匹配。报告：`artifacts/weatherfix-makers-20261105.verified.json`、`artifacts/weatherfix-makers-official-20261105.verification.json`。

## 生产发布结果（2026-11-05，已获用户确认）

- **API 已上线**：原 `tabapi.ddli.cn` 继续使用 `ddli-independent-api`，新镜像 `ddli-independent-api:weatherfix-20261105`，Image ID 为 `sha256:45e00d90ce7ca3bd71cdc0d53f3b3fff3a37e5b7b8db6e47789007cd8acca77a`。健康恢复约 2 秒，当前 `healthy / ready=true`；上一个 API 容器 `ddli-independent-api-before-weatherfix-20261105` 停止保留。未改数据库或生产配置，PG 和其他服务启动时间未改变；原每日备份 timer 仍 active。
- **前端已上线**：沿用 Makers 原项目 `ddli-web-mvuxg4ch`（`makers-zowchig94sck`）及 `https://web.ddli.cn/`，新部署 `dpeakae1p4e7`，官方 CLI 报告 Production / Deploy Success。公网上线的天气卡片 JS 返回 200、JavaScript MIME，SHA-256=`b5f9d7e11c1e14024ac0fe2c785491c742c555bbf51e2994a26b62f34845373b`，与候选逐字节一致。
- **公网 API 检查**：8/8，通过首页、后台、修复后的 JS、默认城市南昌、实时天气、24 小时预报、城市搜索及访客 401 权限。实际 Chrome 新访客最初显示 `加载中 / --° / AQI --/--`，随后显示 `南昌 / 18° / 晴 / AQI 优/25`，详情页含湿度、气压、日出日落与逐小时预报，无本站加载失败和 pageerror。真实天气值为发布测试时点的观测，不是固定数值。
- **原版手动切换城市复测**：天气详情弹窗搜索“上海”，搜索接口 200，选择上海后卡片显示 `上海 / 18° / 阴 / AQI 优/28`，详情同步更新，前台没有脚本错误。测试使用全新游客浏览器，不写入生产账号资料。
- **历史失败证据**：第一次 Chrome 自动化等候条件中的正则转义有误导致超时，原报告 `artifacts/weatherfix-production-browser-20261105.json` 保留为 `passed=false`；修正等待条件后的真实浏览器报告 `artifacts/weatherfix-production-browser-corrected-20261105.json` 通过，属于测试断言修正，没有再次修改产品代码。
- **证据**：`artifacts/weatherfix-deploy-preflight-20261105.json`、`artifacts/weatherfix-api-public-20261105.json`、`artifacts/weatherfix-public-after-release-20261105.json`、`artifacts/weatherfix-production-browser-corrected-20261105.json`、`artifacts/weatherfix-production-city-selection-20261105.json`。没有推送 Git、更新 main、新建服务器或数据库。

**使用说明**：这次“定位”按钮返回的是固定默认南昌，并不代表实时地理定位；手动选城仍正常。已有浏览器可能保存了之前的上海等旧城市，站点不会擅自覆盖用户选择。若仍看到旧天气，可强制刷新后在天气弹窗重新选择城市或点击原版定位按钮恢复默认南昌。
