# HGHub 第三方网页源：蓝果 + HiTwo（实验版）

适用于 HGHub HPP 1.0 的第三方网页数据源实验插件，不是蓝果或 HGHub 官方插件。

**单插件导入 URL：**

```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/languo-hghub-source.js
```

**列表订阅 URL：**

```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/manifest.json
```

## 在 HGHub v0.0.4 中安装

1. 进入插件中心 → 导入与列表订阅。
2. 将上述任一 HTTPS URL 粘贴到左侧输入框。
3. 点击“读取列表或插件”，确认安装、启用。
4. 此插件元信息带 `mature: true`，若未显示，检查宿主的成人内容展示设置。
5. 测试：首页/分类、作品详情、分集、播放。

## v0.2.0 已知限制

- 此版本**未经 HGHub 原生客户端与目标网站播放链路的实机验证**。
- 分类页从网站 HTML 提取作品链接、标题与封面；页面结构变化可能导致空列表。
- 搜索已切换为官网实际 `/search/video/关键词/` 与 `/search/gv/关键词/` 结果页，不再从分类页扫描标题；仍未验证所有关键词和结果页面的 HTML 结构。
- 搜索分页仅在网页结果里存在明确下一页链接时启用，实际分页 URL 规则尚未完整核实。
- 详情页只显示从实际页面中识别出的分集链接；并不能保证获取全部剧集。
- 播放优先提取 HTML 中直接出现的 HTTPS HLS/MP4；取不到时提供外部浏览器打开原站播放页的回退。
- 不会绕过登录、付费/访问控制或 DRM。
- 本插件只访问目标网站页面，不会将播放媒体保存或转存至这个仓库。
- 本站内容可能属于成人内容，请遵守当地法律、版权及平台条款。

## 调试

如果导入成功但列表为空、详情/播放报错：
打开 HGHub 插件 → 设置与日志，复制对应错误码与日志（请移除 Cookie、令牌、个人信息）。

HGHub 官方协议：https://minireel.github.io/HGhub/docs/developers/quickstart.html
网站：https://languo.ai/

## v0.2.0 变更（2026-11-22）

- 根据网站真实搜索结果页确认的路径，改为获取 `/search/video/<编码关键词>/` 和 `/search/gv/<编码关键词>/`。
- 搜索结果只取搜索页 `<main>` 里的作品链接，避免把全站热门榜单当成搜索结果。
- 保留原插件 ID 与 Raw URL，可通过 HGHub 现有订阅链接更新。
- **未经过目标站点非空搜索结果、真实 HGHub 客户端及播放链路的完整端到端验证。**


## HiTwo 嗨兔（v0.1.1 官网目录版）

**单插件导入：**

```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/hitwo-hghub-source.js
```

原来的 `manifest.json` 订阅地址现包含两个独立插件，蓝果原插件保持不变。

**官网来源与已确认的路径：**
- https://xkhuyu.top/ （Hitwo App 官网）
- https://xkhuyu.top/dramas/ （短剧库）
- https://xkhuyu.top/dramas/page/2/ （实际目录分页）
- https://xkhuyu.top/rank/ （排行榜）
- https://xkhuyu.top/dramas/260/ （单作品详情与分集目录范例）

**功能与限制（非常重要）：**
- 支持目录/榜单、作品详情、分集编号的网页解析。这些页面结构已通过公开网站核实，尚未经过 HGhub 客户端实机端到端验证。
- 搜索只扫描排行榜与目录前 1–5 页的作品**标题**。这不是手机 App 真正的数据库搜索，因此有遗漏。
- 官网详情页明确写明“点击任意分集下载 App 观看”，无法验证网页播放器或可用于 HGhub 的公开视频流。
- 当前版本点击分集会返回明确的 `UNSUPPORTED`（官方 App 才能观看）提示，不再把官网详情页作为外部视频流传给 HGhub，避免出现黑屏、无效视频错误。
- 不绕过登录、付费剧集解锁或 DRM，也不收集账号密码。
- 不需要下载本地 JavaScript 文件。可以把上面的 HTTPS Raw URL 直接贴到 HGhub 的“导入与列表订阅”。
- 许可证、地域及其他使用条件以 Hitwo 官方网站/客户端规定为准。

## HiTwo v0.1.1 变更（2026-11-22）

- 不再用总集数强行补全分集，而是提取网页分集目录中的实际有效编号，过滤 `null` 与重复项。官网显示的全剧总集数可能与当前可见分集数量不一致。
- 官方作品页分集按钮只引导 App 的情况下，不再伪装成外部视频流；改为 HPP 官方支持的 `UNSUPPORTED` 错误。
- 未发现经验证的网页媒体流、官方开发者播放 API 或第三方授权，**没有实现 HGhub 内视频播放**。若需使用官方服务，请优先在官方 App 内观看。


## GScenes 基色 — v0.1.0 网页导航测试版

官网：https://www.gscenes.com/

**单文件导入链接：**
```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/gscenes-hghub-source.js
```

**原来的订阅清单也已包含 GScenes：**
```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/manifest.json
```

### 功能

- 阅读公开网页的最新上线、AI 短剧、AI 漫剧与真人短剧栏目；最新栏目支持已验证的分页样式 `/viewall/latest/page/2/`。
- 根据真实网页 `/watch/<作品slug>/<集数>/` 链接展示作品详情；仅列出已知有效分集，不推测未列出的付费/其他分集。
- 在 HGhub 中点击分集后，由浏览器打开 GScenes **真实网页播放页**。这不是 HGhub 内置播放器播放，也不包含第三方原生视频媒体地址。
- 搜索仅匹配最新上线第一页的作品标题，也接受完整 GScenes watch URL；**不是官网全库搜索**。
- 不要求将账号、Cookie 或 Token 输入插件；所有登录、年龄确认、地区/会员权限由官网处理。

### 尚未验证与网站限制

- 尚未完成 HGhub v0.0.4 Windows 实机导入、非空列表和播放端到端验证。
- 如果目标站点修改 DOM 或限制第三方客户端访问，分类/详情可能解析失败。
- 没有确认可授权用于 HGhub 内置播放器的 MP4/M3U8 流。
- 网站 2026-07-29 更新的条款限制未经许可抓取、非公开接口、下载或绕过访问控制。请先确认你有权开展自动化接入，且不可通过此插件绕过站点控制。
- 不进行后台遍历、批量下载、镜像站、非公开 API 查询或付费/DRM 绕过。


## 黄豆短剧 hddj.tv — HPP v0.1.0 测试版

单独导入 URL：
```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/hddj-hghub-source.js
```
共同订阅 URL：
```
https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/manifest.json
```

- 目标是 **https://hddj.tv/**（不是 `aihuangdou.com` 或 `huangdoudj.com`）。
- 分类：首页、独家原创、博主专区、会员专区、魔改、AI 漫剧、二次元、擦边、真人、黑料、厂牌（11 类）。
- 网页分类、作品卡片、分页、关键词搜索（兼容 keyword/q 两种候选参数）、作品详情、分集编号与页面免费/付费标记。
- 内置 HLS 播放：只对官网页面列出且可访问的剧集请求 `/play/<id>/<episode>.m3u8`，**检查响应确实以 `#EXTM3U` 开头**，成功后返回 HPP `kind:media,format:hls`。遇到官网锁定/拒绝或流不存在时明确报错，不回退伪造播放。
- 无需登录凭据；不会绕过付费/VIP 或其他访问控制，无法自动播放需要会员凭据的已购剧集。
- **仍未经过 HGhub v0.0.4 Windows 实机导入以及目标站点非空搜索/播放验证。** 站点改版或访问限制可能导致列表/播放失败。
- 参考不同客户端原始项目（不是复制原项目源码）：[TVBox 公开页源](https://github.com/wliqi495-create/jaychou123/blob/main/yingshi/pytesx/黄豆短剧.py) 与 [Fongmi 复杂解析源](https://github.com/xjyss/TT/blob/main/PY/黄豆短剧.py)；以上均非 HGhub 插件。
- 请勿将 Cookie、会话令牌、个人信息或临时签名视频 URL 提交到公开 GitHub 仓库。
