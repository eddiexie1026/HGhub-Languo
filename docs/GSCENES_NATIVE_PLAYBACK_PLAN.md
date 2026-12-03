# GScenes → HGhub 原生播放接入条件与实施清单（2026-12-03）

## 当前状态
- 已有插件：`gscenes-hghub-source.js` v0.1.0。
- 可以展示部分公开目录和详情，但 `media.resolvePlayback` 目前返回 `kind: 'external'`，因此仅打开系统浏览器。
- **尚未确认** GScenes 提供可供 HGhub 第三方使用的官方 HLS/MP4、播放器嵌入或授权接口。
- 本文是**接入设计与验证计划，不是可用视频接口**。保持插件原样，以免把网页错误伪装成媒体流。

## 官方技术规范
- HPP 1.0: https://minireel.github.io/HGhub/docs/plugin-protocol/05-content-model.html
- HPP capabilities: https://minireel.github.io/HGhub/docs/plugin-protocol/06-capabilities.html
- GScenes 服务条款: https://www.gscenes.com/service-terms/
- GScenes 联系方式: https://www.gscenes.com/contact/?type=business

`PlaybackInfo.streams` 的 `kind: 'media'` 必须是真实视频资源：
- HLS: `{kind:'media', format:'hls', url: '<official-authorized-m3u8>'}`
- MP4: `{kind:'media', format:'progressive', url: '<official-authorized-mp4>'}`
- `kind:'page'` **不会自动播放网页**；只将网页交给有权并能返回可用媒体流的已安装 `resolver`。
- `kind:'external'` 是外部浏览器打开；普通的 `/watch/.../` 地址不可作为 MP4/HLS 流。

## 实际开发流程
1. 从 GScenes 取得官方许可，明确允许第三方桌面播放器或嵌入式播放器进行**个人非商业**播放；确认是否涵盖 VIP/登录内容。
2. 请对方提供至少一种受支持的技术接入：
   - 正式 HLS/MP4 获取接口（包括作品 ID、集数、签名 URL 有效期、字幕、请求头规范、鉴权机制）。
   - 官方 iframe/embed player 地址与嵌入政策；这需要 HGhub **宿主层**支持，并非单个 HPP 源插件自动拥有的能力。
3. 首先用一个**官方许可的免费测试视频**验证 Windows HGhub 能否播放。检查 URL 返回类型、编码、权限及到期刷新。不要在日志或仓库里保存 Cookie、Token、会员凭据、签名流。
4. 接口稳定后实现 `resolvePlayback({mediaId,episodeId,reason,...},ctx)`：调用已获授权的播放接口，返回 `media` stream；按服务提供的过期时间设置 `expiresAt` 并在 `reason:'refresh'` 时更新。
5. 用客户端分别测试：第一集、换集、快进、重新进入、到期刷新、未登录、免费/VIP 权限。失败应返回明确错误，绝不将观看页伪装成流。

## 代码对接示意：只有拿到授权接口后才能启用
```js
async resolvePlayback({ mediaId, episodeId, reason }, ctx) {
  // 这里应使用 GScenes 正式授权并有文档的接口。
  // 本项目当前没有 endpoint 或 token，因此不要猜测 API 地址。
  const info = await getAuthorizedPlaybackInfo({ mediaId, episodeId, reason }, ctx);
  if (!info || !info.url || !['hls', 'progressive'].includes(info.format)) {
    throw new hg.PluginError('UNSUPPORTED', '无获准使用的直接播放资源');
  }
  return {
    streams: [{ kind: 'media', format: info.format, url: info.url }],
    ...(info.expiresAt ? { expiresAt: info.expiresAt } : {})
  };
}
```

`getAuthorizedPlaybackInfo` 是尚未实现的占位函数；本例**不能**直接复制到生产插件。

## 当前问题和验证要求
- 可浏览的网页 `/watch/<id>/<episode>/` 不是视频流。
- 未找到官方公开的第三方播放器 API 或嵌入文档；不能由此推出后台一定不存在。
- 没有授权前，不调用内部接口、仿造客户端或规避付费/DRM。
- 若平台拒绝第三方播放，只保留官方网页打开功能。

## 向官方询问的问题
1. 是否允许在个人桌面端开源播放器（HGhub）内观看已授权的 GScenes 内容？
2. 是否有官方嵌入（iframe/SDK）或第三方播放 HLS/MP4 API？
3. 支持哪些作品/地区、免费与会员鉴权方式、URL 有效期、允许的域名/请求头？
4. 是否提供可供集成测试的公开示例和接入条款？


## 2026-12-03: 通过用户浏览器 Headers 验证的事实（凭据已剔除）

**注意**：不要将用户提供的 CloudFront 签名 Cookie、跟踪 Cookie、签名 URL 或完整请求头复制到仓库；本报告没有保存这些值。

- 官方网页第 1 集播放正常，浏览器网络请求出现标准 HLS 媒体播放列表 `index.m3u8` 及 `index_main_*.ts` 分片，均返回 HTTP 200。
- 媒体服务器使用 `media.gscenes.com`，播放列表 Content-Type 为 `application/vnd.apple.mpegurl`。
- 响应设置 `Access-Control-Allow-Origin: https://www.gscenes.com` 及 `Access-Control-Allow-Credentials: true`。这些只解释浏览器 CORS 配置，不等于给其他客户端授予访问许可。
- 浏览器请求明确使用 CloudFront Signed Cookies：`CloudFront-Policy`、`CloudFront-Signature` 与 `CloudFront-Key-Pair-Id`。AWS 文档确认签名 Cookie 适合保护 HLS 清单及分片等同一路径资源。
- 观察到的签名策略为有到期时间的授权，而非可永久使用的公共媒体链接。日期、签名及资源标识未保存。
- 因此暂时**不能**将单一 M3U8 URL 硬编码到公开插件，**不能**在仓库保存或传播任何来自用户浏览器的 Cookie。
- HGhub 规范允许 `kind:'media', format:'hls'`；媒体代理使用插件自己的 Cookie 罐，并按媒体 URL 域名匹配。Chrome 站点 Cookie **不会自动继承**到插件；一旦媒体 URL 转到不同 origin，显式 Cookie/Authorization 不跨源转发。
- HPP 的 `hg.webview` 是受限的前台登录流程，仅在 `auth.submit` 使用。不能假定它会将浏览器中媒体子域名的 CloudFront Cookie 自动交给插件。
- 当前仍欠缺：GScenes 为第三方播放正式提供的授权接口/嵌入 SDK、播放会话获取流程、视频 ID 与网页作品 ID 的映射及允许的 Cookie/签名刷新流程。
- GScenes 2026-07-29 服务条款 §7 禁止未经许可调用非公开接口、绕过访问控制和抓取内容，因此集成需要平台许可。
- 后续可行实现：在许可前提下，由 GScenes 官方接口为有权访问的用户签发每集短期播放信息，由 HPP `resolvePlayback` 返回 `kind:'media', format:'hls'` 和真实资源 URL，并在 `reason:'refresh'` 重新取得授权；若官方给的是仅站点浏览器可用的 Cookie/播放器，则需要官方嵌入方案及 HGhub 宿主支持，不能把浏览器凭据粘贴进 JS 插件。

资料：
- https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-signed-cookies.html
- https://minireel.github.io/HGhub/docs/plugin-protocol/05-content-model.html
- https://minireel.github.io/HGhub/docs/plugin-protocol/09-media-transport.html
- https://minireel.github.io/HGhub/docs/plugin-protocol/04-host-api.html
- https://www.gscenes.com/service-terms/
