/**
 * GScenes 基色 short drama website — HGhub HPP 1.0 pilot.
 * PUBLIC WEB PAGE NAVIGATION only; no bypass of age check, login, VIP/DRM.
 * Native HLS/MP4 NOT available: playback deliberately opens the official
 * browser watch page. There is no unsupported "page as video" trick.
 * No private API calls, background crawling, bulk downloads or mirror.
 */
export const meta = {
  id: 'community.gscenes.web',
  name: 'GScenes 基色（网页导航测试版）',
  version: '0.1.0',
  protocol: 1,
  kind: 'source',
  mature: true,
  author: 'Community prototype',
  homepage: 'https://www.gscenes.com/',
  description: '公开网站导航测试版：有限分类、作品详情、官网网页播放入口。只按用户操作读取公开网页，不访问非公开接口，不提供 HGhub 原生视频流；搜索仅覆盖最新列表。',
  updateUrl: 'https://raw.githubusercontent.com/eddiexie1026/HGhub-Languo/main/gscenes-hghub-source.js',
  linkDomains: ['www.gscenes.com', 'gscenes.com'],
  requires: [{ type: 'api', name: 'html.parse' }],
  defaultHeaders: { Referer: 'https://www.gscenes.com/' },
  timeouts: { read: 20, playback: 10 }
};

export default function(hg) {
  const BASE='https://www.gscenes.com';
  const PAGES = {
    latest: '/viewall/latest/',
    comic: '/viewall/comic/',
    ai: '/ai/',
    real: '/real/'
  };
  const LABELS = {latest:'最新上线',comic:'AI 漫剧',ai:'AI 短剧',real:'真人短剧'};
  const verifiedSample = {
    id:'work-89524f4d4034',
    title:'殿下别赴悲局',
    type:'short'
  };
  function verifyId(value) {
    const id=String(value||'').trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,100}$/.test(id)) {
      throw new hg.PluginError('INVALID_ARGUMENT','无效的作品标识');
    }
    return id;
  }
  function page(id,episode) {
    const ep=Number(episode);
    if (!Number.isSafeInteger(ep)||ep<1||ep>9999) {
      throw new hg.PluginError('INVALID_ARGUMENT','无效的集数');
    }
    return BASE+'/watch/'+verifyId(id)+'/'+ep+'/';
  }
  function parseLink(value) {
    const s=String(value||'').trim();
    const m=s.match(/^https:\/\/(?:www\.)?gscenes\.com\/watch\/([a-z0-9-]+)\/(\d+)\/?(?:[?#].*)?$/i)
      || s.match(/^\/watch\/([a-z0-9-]+)\/(\d+)\/?(?:[?#].*)?$/i);
    return m?{id:m[1].toLowerCase(),episode:Number(m[2])}:null;
  }
  function toAbs(raw) {
    const val=String(raw||'').trim();
    if (/^https:\/\//i.test(val))return val;
    if (val.startsWith('//'))return 'https:'+val;
    if (val.startsWith('/'))return BASE+val;
    return '';
  }
  async function fetchPage(path,ctx) {
    const url=BASE+path;
    const result=await hg.http.fetch({
      url, responseType:'text',
      headers:{Accept:'text/html,application/xhtml+xml',Referer:BASE+'/'},
      signal:ctx&&ctx.signal,timeoutMs:15000,maxBytes:2*1024*1024,
      cache:{ttlSec:120}
    });
    if(!result.ok||typeof result.data!=='string') {
      throw new hg.PluginError('UPSTREAM_ERROR','GScenes 网页请求失败');
    }
    if(!/<(?:html|body|main)\b/i.test(result.data)) {
      throw new hg.PluginError('UPSTREAM_CHANGED','官网未返回可读取的网页');
    }
    return hg.html.parse(result.data);
  }
  function niceTitle(a) {
    const img=a.first('img[alt]');
    if(img) {
      const v=String(img.attr('alt')||'').trim()
        .replace(/(?:海报|封面)\s*$/,'').trim();
      if(v && v.length<150 && !/^(?:下载App|GScenes|搜索)$/.test(v))return v;
    }
    const heading=a.first('h2,h3,h4');
    if(heading&&heading.text().trim())return heading.text().trim().slice(0,150);
    const t=String(a.text()||'').trim()
      .replace(/^(?:NO\.\d+\s*)?(?:VIP|限免)\s*/i,'')
      .replace(/^(?:更新至\s*\d+\s*集|\d+\s*集全)\s*/,'')
      .replace(/^\d+(?:\.\d+)?(?:万|亿)?\s*(?:\d\.\d)?\s*/,'')
      .trim();
    return t.slice(0,120);
  }
  function worksFrom(doc,limit=80) {
    const seen=Object.create(null),items=[];
    for(const a of doc.select('a[href*="/watch/"]')) {
      const pair=parseLink(a.attr('href'));
      if(!pair||seen[pair.id])continue;
      const title=niceTitle(a);
      if(!title||title.length<2)continue;
      const item={id:pair.id,title,type:'short'};
      const img=a.first('img');
      if(img) {
        const u=toAbs(img.attr('data-src')||img.attr('src'));
        if(u.startsWith('https://')) item.cover=u;
      }
      items.push(item);seen[pair.id]=true;
      if(items.length>=limit)break;
    }
    return items;
  }
  async function listCategory(category,cursor,ctx) {
    if(!Object.prototype.hasOwnProperty.call(PAGES,category))
      throw new hg.PluginError('INVALID_ARGUMENT','未知栏目');
    const p=Number(cursor||'1');
    if(!Number.isSafeInteger(p)||p<1||p>100) {
      throw new hg.PluginError('INVALID_ARGUMENT','无效分页');
    }
    if(category!=='latest' && p!==1)return {items:[],next:null};
    const path=category==='latest'&&p>1?'/viewall/latest/page/'+p+'/':PAGES[category];
    const doc=await fetchPage(path,ctx);
    const items=worksFrom(doc,100);
    if(!items.length) {
      throw new hg.PluginError('UPSTREAM_CHANGED','未能识别公开目录的作品卡片，请检查网页是否改版');
    }
    let next=null;
    if(category==='latest' && p<100) {
      const suffix='/viewall/latest/page/'+(p+1)+'/';
      for(const a of doc.select('a[href]')) {
        const h=String(a.attr('href')||'').split('?')[0].split('#')[0];
        if(h.endsWith(suffix)) {next=String(p+1);break;}
      }
    }
    return {items,next};
  }
  function episodeLinks(doc,id) {
    const eps={1:true};
    for(const a of doc.select('a[href*="/watch/"]')) {
      const match=parseLink(a.attr('href'));
      if(match&&match.id===id&&match.episode<=9999)eps[match.episode]=true;
    }
    // Only episode URLs explicitly present on page; do not assume missing
    // episodes are free or addressable from a numeric total.
    return Object.keys(eps).map(Number).sort((a,b)=>a-b)
      .map((n,i)=>({id:String(n),index:i+1,label:'第 '+n+' 集（官网网页）',episodeNumber:n}));
  }
  return {
    media: {
      async getDetail({id},ctx) {
        const key=verifyId(id);
        const doc=await fetchPage('/watch/'+key+'/1/',ctx);
        const heading=doc.first('h1');
        const og=doc.first('meta[property="og:title"]');
        const title=String(heading?heading.text():og?og.attr('content'):'GScenes 作品').trim();
        const descNode=doc.first('meta[name="description"],meta[property="og:description"]');
        const posterNode=doc.first('meta[property="og:image"]');
        const item={
          id:key,title:title||'GScenes 作品',type:'short',
          description:'本插件仅打开 GScenes 官方网页播放器。会员/年龄/地区限制由官网处理，不提供 HGhub 原生媒体流。',
          playlists:[{id:'web',kind:'main',label:'官网浏览器观看',episodes:episodeLinks(doc,key)}]
        };
        if(descNode&&descNode.attr('content'))item.description=String(descNode.attr('content')).slice(0,600)+'\n\n'+item.description;
        if(posterNode) {
          const pic=toAbs(posterNode.attr('content'));
          if(pic.startsWith('https://'))item.cover=pic;
        }
        return item;
      },
      resolvePlayback({mediaId,episodeId}) {
        // A real browser watch page, never represented as an HLS/MP4 stream.
        return {streams:[{
          kind:'external',url:page(mediaId,episodeId),
          label:'GScenes 官网网页播放器（浏览器）',
          external:{app:'浏览器'}
        }]};
      },
      matchUrl({url}) {
        const match=parseLink(url);
        return match?{mediaId:match.id,episodeId:String(match.episode)}:null;
      }
    },
    catalog: {
      getCategories() {
        return Object.keys(PAGES).map(k=>({id:k,label:LABELS[k]}));
      },
      list({categoryId,cursor},ctx) {
        return listCategory(categoryId||'latest',cursor,ctx);
      }
    },
    home: {
      async getSections(_params,ctx) {
        const latest=await listCategory('latest',null,ctx);
        return {items:[
          {id:'latest',title:'GScenes 最新上线',layout:'grid',items:latest.items.slice(0,30),more:true}
        ],next:null};
      },
      listSection({sectionId,cursor},ctx) {
        return listCategory(sectionId,cursor,ctx);
      }
    },
    search: {
      async search({query},ctx) {
        const q=String(query||'').trim().toLocaleLowerCase();
        if(!q)return {items:[],next:null};
        const rawMatch=parseLink(String(query||''));
        if(rawMatch) {
          return {items:[{id:rawMatch.id,title:'GScenes 网页作品 '+rawMatch.id,type:'short'}],next:null};
        }
        // Bounded, one public list page ONLY. Not the platform's full search API.
        const list=await listCategory('latest',null,ctx);
        return {items:list.items.filter(x=>x.title.toLocaleLowerCase().includes(q)),next:null};
      }
    }
  };
}
