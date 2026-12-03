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
