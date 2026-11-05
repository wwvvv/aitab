# 目录约束
源码仅放 source/；文档仅放 docs/；维护脚本仅放 tools/；私密配置仅放 runtime/；生成产物仅放 artifacts/。不得在根目录新增其他文件或目录。禁止复制旧 .artifacts、node_modules、数据库或账号文件入源码。所有新增文件需先确定类别；不允许静默自动搬动未知文件。每次修改后运行 node tools/check-layout.mjs。云端部署需用户确认。当前目录尚未通过独立运行验收，旧目录必须保留。
