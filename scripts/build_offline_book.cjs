const fs=require('node:fs'),path=require('node:path');
const [configName,out,mode]=process.argv.slice(2);
if(!configName||!out||(mode&&mode!=='--editor')){console.error('用法：node scripts/build_offline_book.cjs CONFIG.json OUTPUT.html [--editor]');process.exit(2)}
const data=JSON.parse(fs.readFileSync(configName,'utf8'));
function check(ok,msg){if(!ok)throw Error(msg)}
const word=v=>typeof v==='string'&&v.trim().length>0;
delete data.previewSpread;
check(word(data.title),'请填写书名');
check(/^#[a-f0-9]{6}$/i.test(data.coverColor),'请用 #RRGGBB 指定封面色');
check(['sky','paper','dark'].includes(data.background),'背景可选 sky、paper、dark');
check(Array.isArray(data.spreads)&&data.spreads.length>=1&&data.spreads.length<=12,'配置须包含 1–12 个跨页；建议先用两页验证');
const seen=new Set();
function image(p){
 if(!p)return undefined;
 check(typeof p==='string','图片需要使用路径或内嵌图片');
 if(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(p))return p;
 const mime={'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp'}[path.extname(p).toLowerCase()];
 check(mime,'图片格式须为 PNG、JPEG 或 WebP');
 return 'data:image/'+mime+';base64,'+fs.readFileSync(path.resolve(path.dirname(configName),p)).toString('base64');
}
data.coverImage=image(data.coverImage);
for(const s of data.spreads){
 check(word(s.id)&&!seen.has(s.id),'跨页 ID 缺失或重复');seen.add(s.id);
 check(word(s.title),'缺少跨页标题：'+s.id);
 for(const side of ['left','right'])check(!s[side]||(Array.isArray(s[side])&&s[side].length<=4&&s[side].every(v=>typeof v==='string'&&Array.from(v).length<=25)),'单页最多四行，每行最多 25 字，请人工分行：'+s.id);
 for(const field of ['titleImage','leftImage','rightImage'])s[field]=image(s[field]);
 for(const side of ['left','right']){const offset=s[side+'ImageOffset'];if(offset!==undefined)check(Array.isArray(offset)&&offset.length===2&&offset.every(n=>Number.isFinite(n)&&Math.abs(n)<=60),'照片偏移须在 -60 到 60 之间：'+s.id)}
 check(!(s.rightImage&&s.mechanism?.type==='pull-tab'),'拉条占用右页照片区，请把照片移到左页或新跨页：'+s.id);
 if(s.effect){const e=s.effect;check(['snow','fireflies','fireworks','projection'].includes(e.type)&&word(e.label),'无效互动：'+s.id);
 if(e.buttonLabel!==undefined)check(word(e.buttonLabel),'互动按钮文案不能为空：'+s.id);
 if(e.anchor)check(Array.isArray(e.anchor)&&e.anchor.length===3&&e.anchor.every(Number.isFinite),'坐标无效');
 if(e.type==='projection'){check(Array.isArray(e.photos)&&e.photos.length>0&&e.photos.length<=24,'投影需1–24张图片');e.photos=e.photos.map(p=>{check(word(p),'缺少投影片');return image(p)});check(e.interval===undefined||(Number.isFinite(e.interval)&&e.interval>0),'间隔应大于零')}}
 if(!s.mechanism)continue;
 const m=s.mechanism;
 check(['standee','pull-tab'].includes(m.type),'本模板尚未实现 '+m.type+'；请先做独立白模');
 if(m.type==='standee')m.image=image(m.image);
 if(m.type==='pull-tab')check(!m.message||(Array.isArray(m.message)&&m.message.length<=4&&m.message.every(v=>typeof v==='string'&&Array.from(v).length<=13)),'留言最多四行，每行最多 13 字：'+s.id);
 if(m.detailView){const {label,yaw,elevation,distance}=m.detailView;check(word(label)&&[yaw,elevation,distance].every(Number.isFinite)&&elevation>=.16&&elevation<=1.55&&distance>=7&&distance<=21,'细节视角参数无效：'+s.id)}
}
const template=fs.readFileSync(path.join(__dirname,'../assets/offline-book/template.html'),'utf8');
const payload=JSON.stringify(data).replace(/</g,'\\u003c');
check(template.includes('/*__DATA__*/'),'离线模板缺少配置占位');
fs.mkdirSync(path.dirname(out),{recursive:true});
const result=mode==='--editor'
 ?fs.readFileSync(path.join(__dirname,'../assets/offline-book/editor.html'),'utf8')
    .replace('/*__EDITOR_DATA__*/',()=>JSON.stringify({data,template}).replace(/</g,'\\u003c'))
 :template.replace('/*__DATA__*/',()=>payload);
fs.writeFileSync(out,result,{flag:'wx'});
console.log('已生成：'+out);
