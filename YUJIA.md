# Yujia 工具集维护

检测页：<https://tools.yujia.dpdns.org/fingerprint/>。上游 [Ikaleio/dubias](https://github.com/Ikaleio/dubias) 的 `main`，首次接入基线 `fec1f13a4a747eddbe6b787dd07d4d70a6eb5c08`。本站源码在 [ZYist/dubias](https://github.com/ZYist/dubias)，上线版本以页脚 BUILD 链接和 Pages 部署提交为准。

## 同步与构建

首次克隆本站后运行 `git remote add upstream https://github.com/Ikaleio/dubias.git`。工作区干净时执行 `git fetch upstream --tags` 和 `git merge upstream/main`，保留历史。一起同步 `data/`、检测器和代码，不单独覆盖参考库。构建会检查匹配关系并重新生成 zstd 分段，不需要自行采样、重训或提供 API Key。

使用 Bun 1.5.0 和 Node.js 24，在仓库根目录运行（PowerShell）：

```powershell
$env:SITE_ORIGIN = 'https://tools.yujia.dpdns.org'
$env:DOCS_BASE = '/fingerprint/docs'
bun install --frozen-lockfile
bun run build
node web/scripts/stage-tools.mjs $Snapshot $HomeRepo
npx wrangler@4.167.0 pages dev public --cwd stage --ip 127.0.0.1 --port 8788
```

`$Snapshot` 是核对过的当前生产发布包，含 `public` 和 `functions`。`$HomeRepo` 是工具集仓库，提供审核过的首页、图标及路由。每次使用全新 `stage`，旧包移到仓库外备份。检查首页、`/fingerprint/`、文档、手动检测、`/api/proxy` 及设备鉴权，核对其他文件没有意外变化。确认后从仓库根目录发布：

```powershell
npx wrangler@4.167.0 pages deploy public --cwd stage --project-name tools --branch main --commit-hash (git rev-parse HEAD)
```

这是直接上传项目，不会随推送自动发布。**不要单独发布 `web/dist`，不要把 `stage` 或 Functions 源码作为静态目录上传。** 回滚使用 Pages 的上一生产部署。

## 本站差异

检测页引用工具集的 `assets/nebula-bg.js`，`web/src/tools.css` 调整深浅主题，顶栏增加返回链接。保留上游署名、许可证、统计和检测代码。Windows 固定参考文件为 LF，文档预渲染统一路径分隔符。组装脚本将文档及静态资源放在 `fingerprint/`，为缓存规则添加前缀，原样复用编译后的 Pages Worker 处理 `/api/proxy`，不替换全站 Functions。工具集首页卡片及路由单独管理。
