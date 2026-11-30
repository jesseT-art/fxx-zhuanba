'use strict';
const $ = id => document.getElementById(id);
const themes = [
  ['鸢尾紫','#eee8fa','#c2a8e2','#71518e','#faf7ff','#d9c9ee','#f5d7e6'],
  ['蜜桃粉','#ffebe9','#f1b1b5','#964d64','#fff7f2','#ffd1bd','#f7d5e5'],
  ['晴空靛','#e4e9fd','#b3c4fa','#485bc6','#f5f6ff','#a8b1ee','#d4c4f4'],
  ['青柚绿','#e9f3dd','#b5d28c','#4b713b','#fbfff5','#d9edb8','#f0e7ae'],
  ['杏子橙','#fff0db','#efbd88','#905624','#fffaf1','#ffddac','#f7c5b3'],
  ['薄荷青','#dff4ec','#8dcebe','#336f64','#f3fffb','#bde8d9','#cbe9ed'],
  ['柠檬黄','#faf2ce','#e6ce78','#75602b','#fffcf0','#f7e7a8','#f4d5aa'],
  ['雾霭蓝','#e7edf8','#acbadf','#4f5989','#f8faff','#cbd6eb','#dfcfee'],
  ['蔷薇红','#f9e3ed','#e5a6c2','#8b496e','#fff7fb','#f2c4d9','#e1c7ed']
];
const uid = () => crypto.getRandomValues(new Uint32Array(3)).join('-');
const makeItems = names => names.map(name => ({id:uid(),name}));
const makeWheel = (name,names) => ({id:uid(),name,items:makeItems(names),unique:false,used:[],last:null});
const key = 'sisyphus-wheel-v1';
function defaults(){
  const wheels=[makeWheel('今天吃什么',['重庆小面','寿司','黄焖鸡','披萨','麻辣烫','饺子']),makeWheel('周末去哪',['公园野餐','逛美术馆','骑行','看电影']),makeWheel('谁来洗碗',['我来','你来'])];
  return {wheels,active:wheels[0].id,theme:2,sound:true,haptic:true};
}
let state;
try {state=JSON.parse(localStorage.getItem(key));} catch {}
if (!state?.wheels?.length) state=defaults();
const active=()=>state.wheels.find(w=>w.id===state.active)||state.wheels[0];
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{$('ruleText').textContent='浏览器存储不可用，本次修改仅在当前页面保留。';}}
const el=(type,cls,text)=>{const node=document.createElement(type);node.className=cls;node.textContent=text;return node;};
let angle=0, busy=false, audio;
const theme=()=>themes[state.theme]||themes[0];
const shades=()=>[theme()[2],theme()[5],theme()[6],theme()[1],theme()[5],theme()[2]];
function applyTheme(){
  ['--light','--mid','--accent','--pale'].forEach((name,i)=>document.documentElement.style.setProperty(name,theme()[i+1]));
  document.querySelector('meta[name=theme-color]').content=theme()[1];
}
function draw(){
  const canvas=$('wheel'), ctx=canvas.getContext('2d'), items=active().items;
  const r=canvas.width/2, n=items.length, step=2*Math.PI/n, colors=shades();
  ctx.setTransform(1,0,0,1,r,r);ctx.clearRect(-r,-r,2*r,2*r);
  if(!n){ctx.fillStyle=theme()[1];ctx.fillRect(-r,-r,2*r,2*r);return;}
  const compact=n>8 || items.some(o=>Array.from(o.name).length>5);
  items.forEach((o,i)=>{
    const middle=-Math.PI/2+i*step, start=middle-step/2;
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,start,start+step);ctx.closePath();
    const fill=ctx.createLinearGradient(-r*.6,-r,r*.6,r);
    fill.addColorStop(0,colors[i%colors.length]);fill.addColorStop(1,theme()[1]);
    ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.stroke();
    ctx.save();ctx.rotate(middle+Math.PI/2);ctx.translate(0,-r*.71);
    if(Math.sin(middle)>.01)ctx.rotate(Math.PI);
    const label=compact?String(i+1).padStart(2,'0'):o.name;
    const size=Math.min(compact?54:49,Math.max(4,step*r*.94/(compact?label.length*.65:Math.max(1,label.length))));
    ctx.font='650 '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#243044';ctx.fillText(label,0,0);ctx.restore();
  });
}
function render(){
  const w=active();applyTheme();
  $('tabs').replaceChildren(...state.wheels.map(v=>{
    const b=el('button','tab',v.name);b.setAttribute('aria-pressed',v.id===w.id);b.disabled=busy;
    b.onclick=()=>{state.active=v.id;angle=0;save();render();};return b;
  }));
  $('title').textContent=w.name;$('count').textContent=String(w.items.length).padStart(2,'0');
  $('options').replaceChildren(...w.items.map((o,i)=>{
    const li=el('li',w.unique&&w.used.includes(o.id)?'used':'','');
    const number=el('span','num',String(i+1).padStart(2,'0'));number.style.background=shades()[i%shades().length];
    const remove=el('button','removeOption','');
    remove.type='button';
    remove.setAttribute('aria-label','删除选项：'+o.name);
    remove.title='删除'+o.name;
    remove.onclick=event=>{
      if(busy)return;
      w.items=w.items.filter(item=>item.id!==o.id);
      w.used=w.used.filter(id=>id!==o.id);
      if(w.last===o.id){w.last=null;angle=0;}
      save();
      render();
      if(event.detail===0){
        const buttons=$('options').querySelectorAll('.removeOption');
        (buttons[Math.min(i,buttons.length-1)]||$('optionInput')).focus();
      }
    };
    li.append(number,el('span','name',o.name),remove);return li;
  }));
  const left=w.items.filter(o=>!w.used.includes(o.id)).length;
  $('unique').checked=w.unique;
  $('ruleText').textContent=w.unique?'本轮剩余 '+left+' / '+w.items.length+' 项':'每次都从全部选项中抽取';
  $('spinText').textContent=w.unique&&!left&&w.items.length?'开启新一轮':'转一下';
  $('spin').disabled=!w.items.length;
  const last=w.items.find(o=>o.id===w.last);
  $('result').dataset.selected=String(Boolean(last));
  $('result').textContent=last?'抽中 · '+last.name:w.items.length?'共 '+w.items.length+' 个等概率选项':'添加第一个选项，开始转动';
  if(last)angle=(360-w.items.indexOf(last)*360/w.items.length)%360;
  $('wheel').style.transform='rotate('+angle+'deg)';draw();
}
function randomIndex(n){
  const value=new Uint32Array(1), limit=2**32-(2**32%n);
  do{crypto.getRandomValues(value);}while(value[0]>=limit);return value[0]%n;
}
function clickSound(){
  if(!state.sound||!audio||audio.state!=='running')return;
  const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  oscillator.type='triangle';oscillator.frequency.setValueAtTime(1150,now);oscillator.frequency.exponentialRampToValueAtTime(450,now+.024);
  gain.gain.setValueAtTime(.14,now);gain.gain.exponentialRampToValueAtTime(.001,now+.028);
  oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(now);oscillator.stop(now+.03);
}
function spin(){
  const w=active();if(busy||!w.items.length)return;
  let pool=w.unique?w.items.filter(o=>!w.used.includes(o.id)):w.items;
  if(!pool.length){w.used=[];pool=w.items;}
  const hit=pool[randomIndex(pool.length)],step=360/w.items.length;
  const target=(360-w.items.indexOf(hit)*step)%360;
  const start=angle,distance=360*5+((target-start)%360+360)%360;
  busy=true;document.querySelectorAll('header button,nav button,#optionInput,.panel button,#unique,#spin').forEach(x=>x.disabled=true);
  $('result').dataset.selected='false';
  $('result').textContent='转动中…';$('spinText').textContent='转动中';
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(state.sound&&Audio){audio ||= new Audio();audio.resume().catch(()=>{});}}catch{}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,duration=reduced?180:3600;
  const startTime=performance.now();let lastTick=-100,boundary=Math.floor(start/step+.5);
  const disc=$('wheel'),needle=$('needle');
  function frame(now){
    const p=Math.min(1,(now-startTime)/duration),rotation=start+distance*(1-(1-p)**3);
    disc.style.transform='rotate('+(reduced?target:rotation)+'deg)';
    const next=Math.floor(rotation/step+.5);
    if(!reduced&&next!==boundary&&now-lastTick>35){
      lastTick=now;clickSound();if(state.haptic&&navigator.vibrate)navigator.vibrate(6);
    }
    boundary=next;
    needle.style.transform='rotate('+(-18*Math.max(0,1-(now-lastTick)/85))+'deg)';
    if(p<1){requestAnimationFrame(frame);return;}
    angle=target;needle.style.transform='';w.last=hit.id;if(w.unique)w.used.push(hit.id);
    busy=false;document.querySelectorAll('header button,nav button,#optionInput,.panel button,#unique,#spin').forEach(x=>x.disabled=false);
    save();render();if(state.haptic&&navigator.vibrate)navigator.vibrate(24);
  }
  requestAnimationFrame(frame);
}
$('spin').onclick=spin;
$('unique').onchange=e=>{active().unique=e.target.checked;active().used=[];save();render();};
const dialog=$('sheet'),body=$('dialogBody');
function openSheet(title){
  $('dialogTitle').textContent=title;body.replaceChildren();if(!dialog.open){if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');}
}
function closeSheet(){if(dialog.close)dialog.close();else dialog.removeAttribute('open');}
document.querySelector('.close').onclick=closeSheet;
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet();}};
function field(form,caption,tag,value){
  const label=el('label','field',caption),node=document.createElement(tag);node.id='field-'+uid();label.htmlFor=node.id;
  if(tag==='input')node.type='text';node.value=value;form.append(label,node);return node;
}
function edit(mode){
  const w=active();openSheet({new:'新建转盘',edit:'编辑转盘'}[mode]);
  const form=document.createElement('form');body.append(form);
  const title=field(form,'转盘名称','input',mode==='edit'?w.name:'');
  title.required=true;
  const area=field(form,mode==='edit'?'选项 · 每行一项，删除整行即可移除':'选项 · 可粘贴多行','textarea',mode==='edit'?w.items.map(o=>o.name).join('\n'):'');
  area.placeholder='每行输入一个选项';const error=el('div','error','');error.setAttribute('role','alert');
  const submit=el('button','save','保存');form.append(error,submit);
  form.onsubmit=e=>{e.preventDefault();
    const name=title.value.trim(),names=area.value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(!name){error.textContent='请输入转盘名称';return;}
    if(mode==='new'){const v=makeWheel(name,names);state.wheels.push(v);state.active=v.id;}
    if(mode==='edit'){
      const prev=w.items.slice();w.name=name;w.items=names.map(s=>{const i=prev.findIndex(o=>o.name===s);return i<0?{id:uid(),name:s}:prev.splice(i,1)[0];});
      const valid=new Set(w.items.map(o=>o.id));w.used=w.used.filter(id=>valid.has(id));
    }
    angle=0;save();closeSheet();render();
  };
}
const optionInput=$('optionInput');
$('addForm').onsubmit=event=>{
  event.preventDefault();
  if(busy)return;
  const names=optionInput.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(names.length){
    active().items.push(...makeItems(names));
    save();
    render();
    optionInput.value='';
  }
  optionInput.focus();
};
optionInput.onkeydown=event=>{
  if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){
    event.preventDefault();
    $('add').click();
  }
};
$('newWheel').onclick=()=>edit('new');$('edit').onclick=()=>edit('edit');
$('settings').onclick=()=>{
  openSheet('设置');body.append(el('div','field','转盘主题'));
  const palette=el('div','themes','');body.append(palette);
  themes.forEach((t,i)=>{const b=el('button','swatch',t[0]);b.style.background='linear-gradient(120deg,'+t[1]+','+t[2]+')';b.setAttribute('aria-pressed',state.theme===i);
    b.onclick=()=>{state.theme=i;save();render();[...palette.children].forEach((node,j)=>node.setAttribute('aria-pressed',j===i));};palette.append(b);
  });
  for(const [key,name] of [['haptic','轻震动'],['sound','指针咔哒声']]){
    const label=el('label','setting',name),box=document.createElement('input');box.type='checkbox';box.role='switch';box.checked=state[key];box.onchange=()=>{state[key]=box.checked;save();};label.append(box);body.append(label);
  }
  body.append(el('p','help','转盘保存在此浏览器。可从浏览器菜单添加到桌面。'));
};
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
