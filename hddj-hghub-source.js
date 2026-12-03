/**
 * 黄豆短剧 (hddj.tv) HPP 1.0 experimental source.
 * Original implementation based on publicly observed web paths & HTML.
 * This is NOT the unrelated aihuangdou.com site.
 * Does not bypass login, memberships, paywalls or media authorization.
 */
export const meta = {
  id: 'community.hddj.web',
  name: '黄豆短剧 hddj.tv（HPP 测试版）',
  version: '0.1.0',
  protocol: 1,
  kind: 'source',
  mature: true,
  author: 'Community prototype',
  homepage: 'https://hddj.tv/',
  description: 'hddj.tv 公开分类、榜单式首页、搜索、详情、实际分集及可访问的 HLS 内置播放。付费集需已有合法播放权限；未经 HGHub 客户端实机验证。',
  updateUrl: 'https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/hddj-hghub-source.js',
  linkDomains: ['hddj.tv', 'www.hddj.tv'],
  requires: [{type:'api',name:'html.parse'}],
  defaultHeaders: {Referer:'https://hddj.tv/'},
  timeouts: {read:25, playback:25}
};

export default function(hg) {
  const BASE='https://hddj.tv';
  const HEAD={Referer:BASE+'/',Accept:'text/html,application/xhtml+xml', 'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'};
  const CATS=[
    {id:'home',label:'首页推荐',slug:''},
    {id:'yuandou',label:'独家原创',slug:'yuandou'},
    {id:'up-zhubo',label:'博主专区',slug:'up-zhubo'},
    {id:'vip-zone',label:'会员专区',slug:'vip-zone'},
    {id:'mgdj',label:'魔改短剧',slug:'mgdj'},
    {id:'ai',label:'AI漫剧',slug:'ai'},
    {id:'erciyuan',label:'二次元',slug:'erciyuan'},
    {id:'cbdj',label:'擦边短剧',slug:'cbdj'},
    {id:'real',label:'真人短剧',slug:'real'},
    {id:'heiliao',label:'黑料',slug:'heiliao'},
    {id:'brand',label:'厂牌专区',slug:'brand'}
  ];
  const UPSTREAM_CHANGE='UPSTREAM_CHANGED';
  function err(code,message){throw new hg.PluginError(code,message);}
  function idOf(value){
    const str=String(value||'').trim();
    if(!/^[a-z0-9]{12,64}$/i.test(str))err('INVALID_ARGUMENT','作品 ID 不合法');
    return str;
  }
  function href(path){
    const v=String(path||'').trim();
    if(v.startsWith('//'))return 'https:'+v;
    if(v.startsWith('/'))return BASE+v;
    if(/^https:\/\//i.test(v))return v;
    return '';
  }
  function detailUrl(id){return BASE+'/series/details/'+idOf(id)+'.html';}
  function mediaId(h){
    const m=String(h||'').match(/\/series\/details\/([a-z0-9]{12,64})\.html/i);
    return m?m[1]:'';
  }
  function episodicPath(id,n) {
    const num=Number(n);
    if(!Number.isSafeInteger(num)||num<1||num>10000)err('INVALID_ARGUMENT','集数不合法');
    return '/play/'+idOf(id)+'/'+num+'.m3u8';
  }
  async function getHtml(path,ctx){
    const url=href(path);
    if(!url||!url.startsWith(BASE+'/'))err('INVALID_ARGUMENT','不支持的网页地址');
    const response=await hg.http.fetch({
      url,responseType:'text',headers:HEAD,timeoutMs:15000,maxBytes:4*1024*1024,
      signal:ctx&&ctx.signal,cache:{ttlSec:90}
    });
    if(!response.ok||typeof response.data!=='string')err('UPSTREAM_ERROR','站点返回 HTTP '+response.status);
    if(!/<(?:html|body|article)\b/i.test(response.data))err(UPSTREAM_CHANGE,'网站没有返回可解析的网页');
    return {doc:hg.html.parse(response.data),html:response.data};
  }
  function titleOf(a){
    const heading=a.first('.dm-card-title a')||a.first('.dm-card-title')||a.first('h2')||a.first('h3');
    if(heading&&heading.text().trim())return heading.text().trim().slice(0,160);
    const inner=a.first('[title]')||a.first('[aria-label]')||a.first('img[alt]');
    if(inner){const t=inner.attr('title')||inner.attr('aria-label')||inner.attr('alt');if(t)return String(t).trim().slice(0,160);}
    return String(a.attr('aria-label')||a.attr('title')||'').trim().slice(0,160);
  }
  function coverOf(a){
    const img=a.first('img');
    if(!img)return '';
    const url=href(img.attr('data-src')||img.attr('src')||'');
    return /placeholder|favicon/i.test(url)?'':url;
  }
  function listCards(doc,limit=100){
    const out=[],seen={};
    // The source uses <article class="dm-card"> containing /series/details/ID.html.
    for(const article of doc.select('article.dm-card')){
      const a=article.first('a[href*="/series/details/"]');
      if(!a)continue;
      const id=mediaId(a.attr('href'));if(!id||seen[id])continue;
      const title=titleOf(article)||titleOf(a);
      if(!title)continue;
      const item={id,title,type:'short'};
      const cover=coverOf(article);if(cover)item.cover=cover;
      seen[id]=true;out.push(item);
      if(out.length>=limit)break;
    }
    if(!out.length){
      for(const a of doc.select('a[href*="/series/details/"]')){
        const id=mediaId(a.attr('href'));if(!id||seen[id])continue;
        const title=titleOf(a);if(!title)continue;
        const item={id,title,type:'short'};
        const cover=coverOf(a);if(cover)item.cover=cover;
        seen[id]=true;out.push(item);if(out.length>=limit)break;
      }
    }
    return out;
  }
  function nextPage(doc,current) {
    const want=current+1;
    for(const a of doc.select('a[href]')){
      const raw=String(a.attr('href')||'');
      if(new RegExp('(?:[?&]page=|/page/)'+want+'(?:/|[&#]|$)').test(raw))return String(want);
      if(/^(下一页|下一頁|Next|›|»)$/.test(a.text().trim()))return String(want);
    }
    return null;
  }
  function catPath(cat,p,alt=false){
    const entry=CATS.find(c=>c.id===cat);
    if(!entry)err('INVALID_ARGUMENT','分类 ID 不存在');
    if(cat==='home')return p===1?'/':alt?'/page/'+p+'/':'/?page='+p;
    if(p===1)return '/category/'+entry.slug+'/';
    return alt?'/category/'+entry.slug+'/page/'+p+'/':'/category/'+entry.slug+'/?page='+p;
  }
  function asPage(v){
    const p=Number(v||'1');
    if(!Number.isSafeInteger(p)||p<1||p>10000)err('INVALID_ARGUMENT','分页无效');
    return p;
  }
  async function categoryList(cat,cursor,ctx){
    const p=asPage(cursor);
    let result=await getHtml(catPath(cat,p),ctx);
    let items=listCards(result.doc,100);
    if(!items.length&&p>1){
      result=await getHtml(catPath(cat,p,true),ctx);
      items=listCards(result.doc,100);
    }
    // Do not show unrelated homepage results as if they were category results.
    return {items,next:nextPage(result.doc,p)};
  }
  function episodeRecords(doc,html){
    const rows=[],seen={};
    for(const a of doc.select('a[data-ep], a.dm-ep, a[href*="/play/"]')){
      const txt=String(a.attr('data-ep')||'');
      const fromHref=String(a.attr('href')||'').match(/\/play\/[a-z0-9]+\/(\d+)(?:\.m3u8)?/i);
      const fromTxt=String(a.text()||'').match(/第\s*0*(\d{1,4})\s*集/);
      const n=Number(txt|| (fromHref&&fromHref[1])||(fromTxt&&fromTxt[1]));
      if(!Number.isSafeInteger(n)||n<1||n>2000||seen[n])continue;
      const free=a.attr('data-ep-free');
      const price=a.attr('data-pay-price');
      // No paid/locked status is invented when free is unspecified.
      const lock=free==='0';
      const label='第 '+n+' 集'+(lock?'（需解锁'+(price?' '+price+' 金币':'')+'）':'');
      seen[n]=true;rows.push({id:String(n),episodeNumber:n,label,index:n});
    }
    if(!rows.length){
      const totalMatch=html.match(/data-eps\s*=\s*["'](\d{1,4})["']/i);
      const count=totalMatch?Math.min(Number(totalMatch[1]),500):0;
      // Only fallback to advertised episode count; playback still checks server.
      for(let i=1;i<=count;i++)rows.push({id:String(i),index:i,episodeNumber:i,label:'第 '+i+' 集'});
    }
    rows.sort((a,b)=>a.episodeNumber-b.episodeNumber);
    rows.forEach((r,i)=>r.index=i+1);
    return rows;
  }
  function titleOfDoc(doc,id){
    const h=doc.first('h1');
    if(h&&h.text().trim())return h.text().trim().slice(0,180);
    const og=doc.first('meta[property="og:title"]');
    return og&&og.attr('content')?og.attr('content'):'黄豆短剧 '+id.slice(0,8);
  }
  function getMeta(doc,key){
    const node=doc.first('meta[property="'+key+'"]')||doc.first('meta[name="'+key+'"]');
    return node?String(node.attr('content')||''):'';
  }
  async function getDetail(id,ctx){
    const vid=idOf(id);
    const {doc,html}=await getHtml('/series/details/'+vid+'.html',ctx);
    const eps=episodeRecords(doc,html);
    if(!eps.length)err(UPSTREAM_CHANGE,'该作品未解析到分集');
    const data={
      id:vid,title:titleOfDoc(doc,vid),type:'short',
      description:getMeta(doc,'description')||getMeta(doc,'og:description'),
      playlists:[{id:'main',label:'正片',kind:'main',episodes:eps}]
    };
    const cover=href(getMeta(doc,'og:image'));if(cover)data.cover=cover;
    return data;
  }
  async function playOnlyAvailableFreeOrEntitled(params,ctx) {
    const id=idOf(params.mediaId);
    const ep=Number(params.episodeId);
    const {doc}=await getHtml('/series/details/'+id+'.html',ctx);
    const found=doc.select('a[data-ep]');
    let known=false,allowed=false;
    for(const el of found){
      if(Number(el.attr('data-ep'))!==ep)continue;
      known=true;
      if(el.attr('data-ep-free')==='0') {
        // A locked episode requires site-approved entitlement handling.
        // This plugin does not request, forge, or transfer private credentials.
        err('CONTENT_LOCKED','该集为付费内容，请通过官方渠道解锁');
      }
      allowed=true;break;
    }
    if(!known) {
      // Some sites do not expose data-ep attributes; do not assume locked
      // episodes are free. The server itself remains authoritative.
      const available=episodeRecords(doc,'');
      if(!available.some(r=>Number(r.id)===ep))err('NOT_FOUND','详情页未列出该集');
      allowed=true;
    }
    if(!allowed)err('CONTENT_LOCKED','未找到该集的可用权限');
    const url=BASE+episodicPath(id,ep);
    const response=await hg.http.fetch({
      url,responseType:'text',headers:Object.assign({},HEAD,{Accept:'application/vnd.apple.mpegurl,application/x-mpegURL,*/*'}),
      timeoutMs:18000,maxBytes:512*1024,signal:ctx&&ctx.signal
    });
    if(response.status===401||response.status===403||response.status===404)err('CONTENT_LOCKED','视频流不可访问：可能需要会员权限或资源已下架');
    if(!response.ok||typeof response.data!=='string')err('UPSTREAM_ERROR','视频流请求失败（HTTP '+response.status+'）');
    if(!/^\s*#EXTM3U\b/.test(response.data))err(UPSTREAM_CHANGE,'服务器没有返回有效的 HLS 播放列表');
    return {streams:[{kind:'media',format:'hls',url,label:'官网 HLS',headers:{Referer:BASE+'/', 'User-Agent':HEAD['User-Agent']}}]};
  }
  return {
    home: {
      async getSections(_params,ctx) {
        const entries=['home','yuandou','mgdj','ai','real'];
        const settled=await Promise.allSettled(entries.map(c=>categoryList(c,'1',ctx)));
        const items=settled.map((r,i)=>{
          if(r.status!=='fulfilled'||!r.value.items.length)return null;
          return {id:entries[i],title:CATS.find(c=>c.id===entries[i]).label,layout:'grid',items:r.value.items.slice(0,24),more:true};
        }).filter(Boolean);
        if(!items.length)err('UPSTREAM_ERROR','首页栏目无法读取');
        return {items,next:null};
      },
      async listSection({sectionId,cursor},ctx) {
        return categoryList(sectionId,cursor,ctx);
      }
    },
    catalog: {
      getCategories(){return CATS.map(c=>({id:c.id,label:c.label}));},
      list({categoryId,cursor},ctx){return categoryList(categoryId||'home',cursor,ctx);}
    },
    search: {
      async search({query,cursor},ctx) {
        const q=String(query||'').trim();
        if(!q)return {items:[],next:null};
        if(q.length>100)err('INVALID_ARGUMENT','搜索关键词过长');
        const p=asPage(cursor), keyword=encodeURIComponent(q);
        // Different site versions use keyword= or q=; prefer keyword.
        const paths=p===1?['/search/?keyword='+keyword,'/search/?q='+keyword]:
          ['/search/page/'+p+'/?keyword='+keyword,'/search/?q='+keyword+'&page='+p];
        let result=null;
        for(const path of paths) {
          try {
            const {doc}=await getHtml(path,ctx);
            const found=listCards(doc,100);
            if(!result || found.length>result.items.length)result={items:found,next:nextPage(doc,p)};
            if(found.length)break;
          }catch(e){if(!result)result={items:[],next:null};}
        }
        return result||{items:[],next:null};
      }
    },
    media: {
      getDetail({id},ctx){return getDetail(id,ctx);},
      resolvePlayback(params,ctx){return playOnlyAvailableFreeOrEntitled(params,ctx);},
      matchUrl({url}){
        if(!/^https:\/\/(?:www\.)?hddj\.tv\/series\/details\//i.test(String(url||'')))return null;
        const id=mediaId(url);
        return id?{mediaId:id,episodeId:'1'}:null;
      }
    }
  };
}
