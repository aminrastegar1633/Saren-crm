'use strict';
const KEY='saren-crm-v1';
const SHOP={addr:'بین احمد آباد ۱ و ۳ جنب پل هوایی فروشگاه +۳۶۰ پلاک ۱۰۱',tel:'09154842856'};
const empty=()=>({customers:[],items:[],sales:[],deals:[],tasks:[],supplier:[],supplierDate:null,target:{phones:2},checks:[],expenses:[],tiers:{m1:1.5,m2:2,m3:3},seq:1000,lastBackup:null});
let db;
try{db=Object.assign(empty(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){db=empty()}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(db));return true}
  catch(e){alert('ذخیره نشد! فضای مرورگر پر است یا حالت ناشناس فعال است.');return false}
}

/* helpers */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const en=s=>String(s??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const num=s=>{const n=Number(en(s).replace(/[,٬\s]/g,''));return Number.isFinite(n)&&n>0?Math.round(n):0};
const fa=n=>Number(n||0).toLocaleString('fa-IR');
const money=n=>fa(n)+' تومان';
const iso=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const addDays=(n,from=iso())=>{const d=new Date(from+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const jd=s=>s?new Date(s+'T12:00').toLocaleDateString('fa-IR-u-ca-persian'):'—';
const jmonth=s=>jd(s).split('/').slice(0,2).join('/');
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const cust=i=>db.customers.find(c=>c.id===i);
const item=i=>db.items.find(x=>x.id===i);
const total=s=>s.lines.reduce((a,l)=>a+l.price,0)-s.discount;
const paid=s=>s.payments.reduce((a,p)=>a+p.amount,0);
const due=s=>total(s)-paid(s);
const profit=s=>total(s)-s.lines.reduce((a,l)=>a+l.buy,0);
const itemName=x=>[x.model,x.storage,x.color].filter(Boolean).join(' · ');
const toastEl=$('#toast');
function toast(m){const t=toastEl;(document.querySelector('#dlg').open?document.querySelector('#dlg'):document.body).append(t);t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2200)}

/* Jalali date picker: three selects feeding a hidden ISO value */
const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const jfmt=new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'});
const jparts=d=>Object.fromEntries(jfmt.formatToParts(d).filter(p=>p.type!=='literal').map(p=>[p.type,parseInt(p.value,10)]));
function j2iso(y,m,d){
  const base=new Date(y+621,2,21,12);base.setDate(base.getDate()+(m<=6?(m-1)*31:186+(m-7)*30)+d-1);
  for(const k of [0,-1,1,-2,2]){const x=new Date(base);x.setDate(x.getDate()+k);const p=jparts(x);if(p.year===y&&p.month===m&&p.day===d)return iso(x)}
  return '';
}
function jpicker(name,label){
  const y=jparts(new Date()).year;
  const sel=(part,first,opts)=>`<select data-j="${part}"><option value="">${first}</option>${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`;
  const plain=n=>n.toLocaleString('fa-IR',{useGrouping:false});
  return `<fieldset class="jdate"><legend>${label}</legend>${sel('d','روز',Array.from({length:31},(_,i)=>[i+1,plain(i+1)]))}${sel('m','ماه',MONTHS.map((t,i)=>[i+1,t]))}${sel('y','سال',[y,y+1,y+2].map(v=>[v,plain(v)]))}<input type="hidden" name="${name}"></fieldset>`;
}
document.addEventListener('input',e=>{
  const box=e.target.closest?.('.jdate');if(!box)return;
  const [d,m,y]=['d','m','y'].map(k=>+box.querySelector(`[data-j=${k}]`).value);
  const v=d&&m&&y?j2iso(y,m,d):'';
  box.querySelector('input').value=v||(d||m||y?'invalid':'');
});

/* icons */
const PATHS={ai:'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16v4M17 18h4',home:'M3 11l9-8 9 8M5 10v10h14V10',customers:'M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M17 4a3.5 3.5 0 0 1 0 6.5M21 20v-2a4 4 0 0 0-3-3.8',pipeline:'M3 4h18l-7 8v7l-4 2v-9z',sales:'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6',stock:'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1M11 18h2',tasks:'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9',reports:'M4 20V10M10 20V4M16 20v-7M22 20H2',backup:'M12 3v12M7 10l5 5 5-5M4 21h16',supplier:'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.6 1.6 0 1 0 0-3.2M17 19a1.6 1.6 0 1 0 0-3.2',expenses:'M3 6h18v13H3zM3 10h18M7 15h3',check:'M9 4h6v3H9zM9 5H6v16h12V5h-3M9 14l2 2 4-4',plus:'M12 5v14M5 12h14',more:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[k]}"/></svg>`;
const avatar=n=>`<span class="avatar">${esc([...String(n||'؟').trim()][0])}</span>`;

/* dialog + forms */
const dlg=$('#dlg');
function open(html){dlg.innerHTML=html+'<div class="actions"><button type="button" class="btn alt" data-a="close">بستن</button></div>';if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function field([k,label,type,val,opts]){
  if(type==='date')return jpicker(k,label);
  if(type==='select')return `<label>${label}<select name="${k}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  if(type==='area')return `<label>${label}<textarea name="${k}" rows="2">${esc(val)}</textarea></label>`;
  const money_=type==='money';
  if(k==='imei')return `<label>${label}<input name="${k}" value="${esc(val)}"></label>${scanBtn(k)}`;
  return `<label>${label}<input name="${k}" type="${money_?'text':type||'text'}" ${money_?'inputmode="numeric"':''} value="${esc(val)}"></label>`;
}
const DRAFT='saren-draft:';
const store={get:k=>{try{return JSON.parse(localStorage.getItem(DRAFT+k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(DRAFT+k,JSON.stringify(v))}catch(e){}},del:k=>{try{localStorage.removeItem(DRAFT+k)}catch(e){}}};
// key: keeps a draft while typing. auto: an edit of an existing record, saved when the sheet closes.
function form(title,fields,onSave,extra='',key='',auto=false){
  open(`<h3>${title}</h3>${auto?'<p class="muted">تغییرات با بستن این صفحه خودکار ذخیره می‌شود.</p>':''}<form>${fields.map(field).join('')}<button class="btn wide">ذخیره</button></form>${extra}`);
  const f=dlg.querySelector('form'),draft=key&&store.get(key);
  if(draft){
    Object.entries(draft).forEach(([k,v])=>{const el=f.elements[k];if(el&&el.type!=='hidden')el.value=v});
    f.dataset.dirty='1';toast('نوشته‌ی ذخیره‌نشده‌ی قبلی برگشت');
  }
  f.dataset.auto=auto?'1':'';
  f.oninput=()=>{f.dataset.dirty='1';if(key)store.set(key,Object.fromEntries(new FormData(f)))};
  f.onsubmit=e=>{
    e.preventDefault();
    const v=Object.fromEntries(new FormData(f));
    const err=onSave(v);
    if(err)return toast(err);
    if(save()){f.dataset.dirty='';if(key)store.del(key);toast('ذخیره شد');render()}
  };
}
function closeSheet(){
  const f=dlg.querySelector('form');
  if(f&&f.dataset.auto&&f.dataset.dirty){
    f.requestSubmit();
    // invalid input: stay open once so it can be fixed; the draft is kept either way
    if(f.dataset.dirty){f.dataset.dirty='';return}
    setTimeout(()=>dlg.close(),20);
  }else dlg.close();
}
dlg.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});

/* customers */
const SOURCES=['دایرکت اینستاگرام','تلگرام','تماس','حضوری','معرفی'].map(x=>[x,x]);
function editCustomer(c){
  const n=c||{};
  form(c?'ویرایش مشتری':'مشتری جدید',[['name','نام *','text',n.name],['phone','موبایل','tel',n.phone],['source','از کجا آشنا شد','select',n.source||SOURCES[0][0],SOURCES],['note','یادداشت (مدل مورد نظر، بودجه…)','area',n.note]],v=>{
    if(!v.name.trim())return 'نام را وارد کنید';
    v.phone=en(v.phone).replace(/\s/g,'');
    if(v.phone&&db.customers.some(o=>o.phone===v.phone&&o.id!==n.id))return 'این شماره قبلاً ثبت شده';
    let o=c;if(o)Object.assign(o,v);else db.customers.push(o={id:id(),follow:[],created:iso(),...v});
    setTimeout(()=>showCustomer(o.id));
  },'',c?'customer:'+c.id:'new-customer',!!c);
}
function tags(c){
  const sales=db.sales.filter(x=>x.customer===c.id),t=[];
  if(sales.some(x=>due(x)>0))t.push(['بدهکار','red']);
  if(sales.length>1)t.push(['وفادار','green']);else if(sales.length)t.push(['خریدار','green']);
  if(db.deals.some(d=>d.customer===c.id&&isOpen(d)))t.push(['در قیف','']);
  return t.map(([x,k])=>`<span class="tag ${k}">${x}</span>`).join(' ');
}
function showCustomer(i){
  const c=cust(i),sales=db.sales.filter(s=>s.customer===i),deals=db.deals.filter(d=>d.customer===i);
  const debt=sales.reduce((a,s)=>a+due(s),0),spent=sales.reduce((a,s)=>a+total(s),0);
  const events=[
    ...c.follow.filter(f=>f.done).map(f=>[f.doneAt||f.date,'پیگیری: '+f.text]),
    ...sales.map(s=>[s.date,'خرید #'+fa(s.no)+' — '+money(total(s))]),
    ...sales.flatMap(s=>s.payments.map(p=>[p.date,'پرداخت '+money(p.amount)])),
    ...deals.map(d=>[d.created,'فرصت فروش: '+d.title]),
    [c.created,'ثبت مشتری']
  ].filter(e=>e[0]).sort((a,b)=>b[0].localeCompare(a[0]));
  open(`<h3>${esc(c.name)}</h3>
  <div class="muted">${esc(c.phone)} · ${esc(c.source)}</div><p>${esc(c.note)}</p>${tags(c)}
  <div class="stats mini"><div class="card"><span class="muted">مجموع خرید</span><b>${money(spent)}</b></div><div class="card"><span class="muted">مانده حساب</span><b>${money(debt)}</b></div></div>
  <div class="actions">${c.phone?`<a class="btn" href="tel:${esc(c.phone)}">تماس</a><button class="btn alt" data-a="message" data-id="${i}">ارسال پیام</button>`:''}
  <button class="btn alt" data-a="newDeal" data-id="${i}">+ فرصت فروش</button><button class="btn alt" data-a="follow" data-id="${i}">+ پیگیری</button><button class="btn alt" data-a="editCustomer" data-id="${i}">ویرایش</button></div>
  ${deals.some(isOpen)?'<h3>فرصت‌های باز</h3>'+deals.filter(isOpen).map(dealCard).join(''):''}
  <h3>پیگیری‌های باز</h3>${c.follow.filter(f=>!f.done).map(f=>taskCard({c,f})).join('')||'<p class="muted">موردی نیست.</p>'}
  <h3>تاریخچه</h3><ul class="timeline">${events.map(([d,t])=>`<li><span class="muted">${jd(d)}</span><br>${esc(t)}</li>`).join('')}</ul>
  <h3>خریدها</h3>${sales.map(saleCard).join('')||'<p class="muted">هنوز خریدی ندارد.</p>'}`);
}
function message(i){
  const c=cust(i),debt=db.sales.filter(s=>s.customer===i).reduce((a,s)=>a+due(s),0);
  const list=[['پیگیری قیمت',`سلام ${c.name} عزیز، از سارن مزاحمتون می‌شم. درباره‌ی گوشی مورد نظرتون در خدمتیم.`],
    ['تشکر از خرید',`سلام ${c.name} عزیز، از خریدتون از سارن ممنونیم. اگر سؤالی داشتید در خدمتیم.`],
    ...(debt?[['یادآوری مانده',`سلام ${c.name} عزیز، مانده‌ی حساب شما در سارن ${money(debt)} است. ممنون از همراهی‌تون.`]]:[])];
  open(`<h3>پیام به ${esc(c.name)}</h3><label>متن آماده<select id="tpl">${list.map(([t,x])=>`<option value="${esc(x)}">${t}</option>`).join('')}</select></label>
  <textarea id="msg" rows="4">${esc(list[0][1])}</textarea><div class="actions"><button class="btn" data-a="sms" data-id="${i}">پیامک</button><button class="btn alt" data-a="copy">کپی متن</button><button class="btn alt" data-a="telegram" data-id="${i}">باز کردن تلگرام</button></div>`);
  $('#tpl').onchange=e=>$('#msg').value=e.target.value;
}
const intl=p=>en(p).replace(/[^\d+]/g,'').replace(/^(\+98|0098|0)/,'98');
const copy=()=>navigator.clipboard?.writeText($('#msg').value).then(()=>toast('کپی شد'),()=>toast('کپی ممکن نشد'));

/* pipeline */
const STAGES=['سرنخ','در حال مذاکره','قیمت داده شد','موفق','ناموفق'];
const isOpen=d=>d.stage<3;
function dealCard(d){
  return `<div class="card tap deal" draggable="true" data-a="deal" data-id="${d.id}"><b>${esc(d.title)}</b><div class="muted who">${avatar(cust(d.customer)?.name)}${esc(cust(d.customer)?.name)}</div>${d.budget?`<div>${money(d.budget)}</div>`:''}</div>`;
}
function editDeal(d,customer){
  if(!db.customers.length)return toast('اول مشتری را ثبت کنید');
  const n=d||{customer,stage:0};
  const match_=d&&d.budget?db.items.filter(x=>!x.sold&&x.price&&x.price<=d.budget*1.05).sort((a,b)=>b.price-a.price).slice(0,3):[];
  form(d?'فرصت فروش':'فرصت جدید',[['customer','مشتری','select',n.customer||db.customers[0].id,db.customers.map(c=>[c.id,c.name+' '+(c.phone||'')])],['title','دنبال چه چیزی است؟ *','text',n.title],['budget','بودجه (تومان)','money',n.budget||''],['stage','مرحله','select',String(n.stage),STAGES.map((t,i)=>[String(i),t])],['reason','دلیل ناموفق بودن','text',n.reason]],v=>{
    if(!v.title.trim())return 'عنوان را وارد کنید';
    v.budget=num(v.budget);v.stage=+v.stage;
    if(d)Object.assign(d,v);else db.deals.push({id:id(),created:iso(),...v});
    dlg.close();
  },(match_.length?'<h3>پیشنهاد از انبار با این بودجه</h3>'+match_.map(x=>`<div class="card row"><span>${esc(itemName(x))}</span><span>${money(x.price)}</span></div>`).join(''):'')+(d?`<div class="actions"><button class="btn red" data-a="delDeal" data-id="${d.id}">حذف فرصت</button></div>`:''),d?'deal:'+d.id:'new-deal'+(customer||''),!!d);
}
function board(){
  return `<div class="row top"><button class="btn" data-a="newDeal">+ فرصت فروش</button></div><div class="board">${STAGES.map((t,i)=>{const l=db.deals.filter(d=>d.stage===i);return `<section data-stage="${i}"><h3>${t} <span class="tag">${fa(l.length)}</span></h3><div class="muted">${money(l.reduce((a,d)=>a+d.budget,0))}</div>${l.map(dealCard).join('')}</section>`}).join('')}</div>`;
}

/* tasks */
const REPEAT={0:'بدون تکرار',1:'هر روز',7:'هر هفته',30:'هر ۳۰ روز'};
function taskCard({c,f}){
  return `<div class="card task"><button class="check" data-a="done" data-id="${c?c.id:''}" data-f="${f.id}" aria-label="انجام شد"></button><div class="tap" data-a="${c?'customer':'editTask'}" data-id="${c?c.id:f.id}">${esc(f.text)}<div class="muted">${c?esc(c.name):'کار من'} · ${jd(f.date)}${+f.repeat?' · '+REPEAT[f.repeat]:''}${f.high?' <span class="tag red">مهم</span>':''}</div></div></div>`;
}
const openTasks=()=>[...db.customers.flatMap(c=>c.follow.filter(f=>!f.done).map(f=>({c,f}))),...db.tasks.filter(f=>!f.done).map(f=>({c:null,f}))].sort((a,b)=>a.f.date.localeCompare(b.f.date)||!!b.f.high-!!a.f.high);
function editTask(t){
  const n=t||{};
  const when=[...(t?[['keep','همان تاریخ قبلی ('+jd(t.date)+')']]:[]),['0','امروز'],['1','فردا'],['7','هفته بعد'],['-1','تاریخ دلخواه']];
  form(t?'ویرایش کار':'کار جدید',[['text','چه کاری؟ *','text',n.text],['when','کی؟','select',when[0][0],when],['date','تاریخ دلخواه','date',''],['repeat','تکرار','select',String(n.repeat||0),Object.entries(REPEAT)],['high','اولویت','select',n.high?'1':'',[['','عادی'],['1','مهم']]]],v=>{
    if(!v.text.trim())return 'عنوان کار را بنویسید';
    if(v.when==='-1'&&(!v.date||v.date==='invalid'))return 'تاریخ را کامل انتخاب کنید';
    const o={text:v.text.trim(),repeat:+v.repeat,high:!!v.high,date:v.when==='keep'?t.date:v.when==='-1'?v.date:addDays(+v.when)};
    if(t)Object.assign(t,o);else db.tasks.push({id:id(),done:false,...o});
    dlg.close();
  },t?`<div class="actions"><button class="btn red" data-a="delTask" data-id="${t.id}">حذف کار</button></div>`:'',t?'task:'+t.id:'new-task',!!t);
}
function finishTask(f){
  f.done=true;f.doneAt=iso();
  // a repeating task schedules its next turn from today
  if(+f.repeat)db.tasks.push({id:id(),text:f.text,repeat:f.repeat,high:f.high,done:false,date:addDays(+f.repeat)});
}
function tasks(){
  const t=openTasks(),now=iso(),done=db.tasks.filter(x=>x.done).slice(-10).reverse();
  return `<form id="quickTask"><input name="text" placeholder="کار امروز… مثلاً تمیز کردن ویترین" autocomplete="off"><button class="btn">افزودن</button></form>
  <button class="btn alt wide" data-a="newTask">+ کار با تاریخ و تکرار</button>`+
  [['عقب‌افتاده',x=>x.f.date<now],['امروز',x=>x.f.date===now],['پیش رو',x=>x.f.date>now]].map(([h,fn])=>{const l=t.filter(fn);return l.length?`<h3>${h} <span class="tag">${fa(l.length)}</span></h3>${l.map(taskCard).join('')}`:''}).join('')+
  (t.length?'':'<p class="empty">کار بازی ندارید.</p>')+
  (done.length?'<h3>انجام‌شده‌های من</h3>'+done.map(x=>`<div class="card row done"><span>${esc(x.text)}</span><button class="btn alt" data-a="delTask" data-id="${x.id}">حذف</button></div>`).join(''):'');
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='quickTask')return;
  e.preventDefault();
  const text=e.target.text.value.trim();
  if(!text)return toast('کار را بنویسید');
  db.tasks.push({id:id(),text,date:iso(),repeat:0,high:false,done:false});
  if(save()){render();toast('ذخیره شد')}
});

/* reports */
function bars(rows,fmt){
  const max=Math.max(1,...rows.map(r=>r[1]));
  return rows.length?rows.map(([k,v])=>`<div class="bar"><div class="row"><span>${esc(k)}</span><span>${fmt(v)}</span></div><i style="width:${Math.max(0,v/max*100)}%"></i></div>`).join(''):'<p class="muted">هنوز داده‌ای نیست.</p>';
}
function group(list,key,val){const m={};list.forEach(x=>{const k=key(x);m[k]=(m[k]||0)+val(x)});return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,5)}
function reports(){
  // last 6 Jalali months, found by walking back day by day
  const months=[];for(let k=0;months.length<6;k++){const m=jmonth(addDays(-k));if(!months.includes(m))months.unshift(m)}
  const per=f=>months.map(m=>[m,db.sales.filter(s=>jmonth(s.date)===m).reduce((a,s)=>a+f(s),0)]);
  const won=db.deals.filter(d=>d.stage===3).length,lost=db.deals.filter(d=>d.stage===4).length;
  const old=db.items.filter(x=>!x.sold&&x.added<=addDays(-30));
  const card=(t,b)=>`<div class="card"><h3>${t}</h3>${b}</div>`;
  return `<div class="grid2">${card('فروش ۶ ماه اخیر',bars(per(total),money))}${card('سود ناخالص ۶ ماه اخیر',bars(per(profit),money))}
  ${card('سود خالص ۶ ماه اخیر (پس از هزینه‌ها)',bars(months.map(m=>[m,netProfit(m)]),money))}
  ${card('نرخ تبدیل فرصت‌ها',won+lost?`<b class="big">${fa(Math.round(won/(won+lost)*100))}٪</b><p class="muted">${fa(won)} موفق از ${fa(won+lost)} فرصت بسته‌شده</p>`:'<p class="muted">هنوز فرصتی بسته نشده.</p>')}
  ${card('فروش بر اساس کانال آشنایی',bars(group(db.sales,s=>cust(s.customer)?.source||'—',total),money))}
  ${card('مشتری‌های برتر',bars(group(db.sales,s=>cust(s.customer)?.name||'—',total),money))}
  ${card('مدل‌های پرفروش (تعداد)',bars(group(db.sales.flatMap(s=>s.lines),l=>l.name.split(' · ')[0],()=>1),fa))}
  ${card('بیش از ۳۰ روز در انبار',old.map(x=>`<div class="row"><span>${esc(itemName(x))}</span><span class="muted">${jd(x.added)}</span></div>`).join('')||'<p class="muted">موردی نیست.</p>')}</div>`;
}
function exportCsv(){
  // prefix cells that a spreadsheet would read as formulas
  const cell=v=>`"${String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')}"`;
  const rows=[['نام','موبایل','کانال','یادداشت','مجموع خرید','مانده'],...db.customers.map(c=>{const l=db.sales.filter(s=>s.customer===c.id);return[c.name,'\u200e'+(c.phone||''),c.source,c.note,l.reduce((a,s)=>a+total(s),0),l.reduce((a,s)=>a+due(s),0)]})];
  download('\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv',`saren-customers-${iso()}.csv`);
}

function addFollow(i){
  const days=[[0,'امروز'],[1,'فردا'],[3,'۳ روز بعد'],[7,'هفته بعد'],[30,'ماه بعد'],[-1,'تاریخ دلخواه']].map(([v,t])=>[String(v),t]);
  form('پیگیری جدید',[['text','چه کاری؟','text',''],['when','کی؟','select','1',days],['date','تاریخ دلخواه','date','']],v=>{
    if(!v.text.trim())return 'شرح پیگیری را بنویسید';
    if(v.when==='-1'&&(!v.date||v.date==='invalid'))return 'تاریخ را انتخاب کنید';
    cust(i).follow.push({id:id(),text:v.text,date:v.when==='-1'?v.date:addDays(+v.when),done:false});
    setTimeout(()=>showCustomer(i));
  });
}

/* used-phone details and grouping */
const info=x=>[x.battery?'باتری '+fa(x.battery)+'٪':'',x.cycle?'سیکل '+fa(x.cycle):'',x.warranty?'گارانتی: '+x.warranty:'',x.reg==='بدون رجیستری'?'بدون رجیستری':'',x.defects||''].filter(Boolean).join('، ');
const brand=n=>/iphone|apple|ipad|airpod|آیفون|اپل/i.test(n)?'اپل':/samsung|galaxy|سامسونگ/i.test(n)?'سامسونگ':/xiaomi|redmi|poco|\bmi\b|شیائومی|ردمی|پوکو/i.test(n)?'شیائومی':/honor|آنر/i.test(n)?'آنر':'سایر';
const groups=(list,name)=>{
  const m={};
  list.forEach(x=>(m[`${x.cat} ${x.cond} · ${brand(name(x))}`]??=[]).push(x));
  return Object.entries(m).sort((a,b)=>a[0].localeCompare(b[0],'fa')).map(([k,l])=>[k,l.sort((a,b)=>name(a).localeCompare(name(b),'en',{numeric:true}))]);
};
// rows: {k,name,imei,cat,cond,price,on,info}
function picker(rows,withPrice=true){
  const chips=['همه',...new Set(rows.map(r=>r.cat)),...new Set(rows.map(r=>r.cond))];
  return `<input class="search" id="pick" placeholder="جستجوی مدل یا IMEI"><div class="chips">${chips.map((c,i)=>`<button type="button" class="chip ${i?'':'on'}" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  ${groups(rows,r=>r.name).map(([title,l])=>`<details class="group" ${rows.length<=8||l.some(r=>r.on)?'open':''}><summary>${esc(title)} <span class="tag">${fa(l.length)}</span><span class="tag green" data-count></span></summary>${l.map(r=>`<div class="card" data-s="${esc(en(r.name+' '+r.imei).toLowerCase())}" data-t="${esc(r.cat)}|${esc(r.cond)}"><label class="pickrow"><input type="checkbox" data-k="${r.k}" ${r.on?'checked':''}><span>${esc(r.name)}${r.info?`<br><span class="muted">${esc(r.info)}</span>`:''}${r.imei?`<br><span class="muted" dir="ltr">${esc(r.imei)}</span>`:''}</span></label>${withPrice?`<input inputmode="numeric" data-p="${r.k}" value="${r.price||''}" placeholder="قیمت فروش">`:''}</div>`).join('')}</details>`).join('')}`;
}
function wirePicker(root){
  let chip='همه';
  const apply=()=>{
    const t=en(root.querySelector('#pick').value).toLowerCase();
    root.querySelectorAll('.group:not(.plain)').forEach(g=>{
      let seen=0;
      g.querySelectorAll('[data-s]').forEach(d=>{d.hidden=!(d.dataset.s.includes(t)&&(chip==='همه'||d.dataset.t.split('|').includes(chip)));if(!d.hidden)seen++});
      g.hidden=!seen;if(t||chip!=='همه')g.open=true;
    });
  };
  const count=()=>root.querySelectorAll('.group:not(.plain)').forEach(g=>{const n=g.querySelectorAll('[data-k]:checked').length;g.querySelector('[data-count]').textContent=n?fa(n)+' انتخاب':''});
  root.addEventListener('input',e=>{if(e.target.id==='pick')apply();count()});
  root.addEventListener('click',e=>{const b=e.target.closest('[data-chip]');if(!b)return;chip=b.dataset.chip;root.querySelectorAll('[data-chip]').forEach(x=>x.classList.toggle('on',x===b));apply()});
  count();
}
const lineOf=x=>({item:x.id,name:itemName(x),imei:x.imei,cond:x.cond,cat:x.cat,buy:x.buy,price:x.price,info:info(x)});
const rowOf=(l,k,on)=>({k,on,name:l.name,imei:l.imei||'',cat:l.cat,cond:l.cond,price:l.price,info:l.info});

/* inventory */
const CATS=['گوشی','لپ‌تاپ','کنسول','تبلت','لوازم جانبی'].map(x=>[x,x]);
const CONDS=['نو','کارکرده'].map(x=>[x,x]);
const REG=['—','رجیستر شده','بدون رجیستری'].map(x=>[x,x]);
function editItem(x,pre){
  const n=x||pre||{};
  form(x?'ویرایش کالا':'کالای جدید',[['cat','دسته','select',n.cat||'گوشی',CATS],['model','مدل *','text',n.model],['cond','وضعیت','select',n.cond||'نو',CONDS],['imei','IMEI / سریال','text',n.imei],['storage','حافظه / رم','text',n.storage],['color','رنگ','text',n.color],['reg','رجیستری','select',n.reg||'—',REG],['battery','سلامت باتری (٪)','text',n.battery||''],['cycle','سیکل شارژ','text',n.cycle||''],['warranty','گارانتی','text',n.warranty],['defects','ایراد / تعویضی','text',n.defects],['buy','قیمت خرید (تومان)','money',n.buy||''],['price','قیمت فروش (تومان)','money',n.price||''],...(x?[]:[['qty','تعداد (فقط بدون IMEI)','money','1']]),['note','یادداشت','area',n.note]],v=>{
    if(!v.model.trim())return 'مدل را وارد کنید';
    v.battery=Math.min(num(en(v.battery).replace(/[%٪]/g,'')),100);v.cycle=num(v.cycle);
    v.imei=en(v.imei).replace(/\s/g,'');v.buy=num(v.buy);v.price=num(v.price);
    const qty=x?1:Math.min(num(v.qty)||1,200);delete v.qty;
    if(v.imei&&qty>1)return 'کالای دارای IMEI را تکی ثبت کنید';
    if(v.imei&&db.items.some(o=>o.imei===v.imei&&o.id!==n.id&&!o.sold))return 'این IMEI در انبار موجود است';
    if(x)Object.assign(x,v);else for(let k=0;k<qty;k++)db.items.push({id:id(),sold:false,added:iso(),...v});
    dlg.close();
  },x&&!x.sold?`<div class="actions"><button class="btn red" data-a="delItem" data-id="${x.id}">حذف از انبار</button></div>`:'',x?'item:'+x.id:pre?'':'new-item',!!x);
}

/* bulk add from pasted text: one product per line, price at the end */
const amount=(t,unit)=>{
  let v=en(t).replace(/[,٬\s]/g,'').replace('٫','.');
  if((v.match(/\./g)||[]).length>1)v=v.replace(/\./g,'');
  const n=Number(v);
  if(!Number.isFinite(n)||n<=0)return 0;
  return Math.round(n<100000?n*unit:n);   // 100,000 and above is already in toman
};
function parseBulk(text,o){
  const seen=new Set(db.items.filter(x=>!x.sold&&x.imei).map(x=>x.imei));
  return text.split('\n').map(l=>l.trim()).filter(Boolean).map(raw=>{
    let line=en(raw),qty=1,imei='';
    line=line.replace(/(?:[×*]\s*(\d{1,3})|تعداد\s*(\d{1,3}))/,(m,a,b)=>{qty=+(a||b)||1;return ' '});
    line=line.replace(/(?<!\d)\d{14,16}(?!\d)/,m=>{imei=m;return ' '});
    let battery=0,cycle=0,reg='—',defects='';
    line=line.replace(/باتری\s*(\d{1,3})\s*[%٪]?(\s*تعویضی)?/,(m,a,r)=>{battery=+a;if(r)defects='باتری تعویضی';return ' '});
    line=line.replace(/سیکل\s*(\d{1,4})/,(m,a)=>{cycle=+a;return ' '});
    line=line.replace(/بدون\s*رجیستر(?:ی)?/,()=>{reg='بدون رجیستری';return ' '});
    let name,prices;
    if(line.includes('=')){[name,...prices]=line.split('=')}
    else{const m=line.match(/^(.*\S)\s+([\d.,٬٫]+)\s*(?:میلیون)?\s*(?:تومان|تومن)?$/);[name,prices]=m?[m[1],[m[2]]]:[line,[]]}
    const [model,storage='',color='']=name.split('|').map(x=>x.replace(/\s+/g,' ').replace(/[\s:\-–،]+$/,'').trim());
    const values=prices.map(x=>amount(x.replace(/میلیون|تومان|تومن/g,''),o.unit));
    let buy=0,price=0,error='';
    if(values.length>1)[buy,price]=values;
    else if(o.role==='buy'){buy=values[0]||0;price=buy?buy+(o.percent?Math.round(buy*(Number(en(o.markup))||0)/100):amount(o.markup,o.unit)):0}
    else price=values[0]||0;
    if(!model)error='مدل ندارد';
    else if(!values.length||values.some(v=>!v))error='قیمت پیدا نشد';
    else if(imei&&qty>1)error='کالای IMEIدار باید تکی باشد';
    else if(imei&&seen.has(imei))error='IMEI تکراری';
    if(imei&&!error)seen.add(imei);
    return {raw,model,storage,color,imei,battery,cycle,reg,defects,qty:Math.min(qty,200),buy,price,error};
  });
}
function bulkAdd(dest){
  const saved=store.get('bulk')||{};
  if(typeof dest!=='string')dest='stock';
  open(`<h3>افزودن گروهی محصول</h3>
  <p class="muted">هر محصول در یک خط و قیمت آخر خط. مثال:</p>
  <p class="muted" dir="ltr"><bdi>iPhone 13 128 مشکی 55</bdi><br><bdi>Galaxy A56 8/256 32.5 ×3</bdi><br><bdi>POCO X8 Pro = 28 = 31</bdi></p><p class="muted">×3 یعنی سه عدد. دو قیمت با = یعنی خرید و بعد فروش.</p>
  <form id="bulk">${field(['dest','اضافه شود به','select',dest,[['stock','انبار خودم'],['supplier','لیست همکار (جایگزین لیست قبلی همان دسته)']]])}${field(['cat','دسته','select',saved.cat||'گوشی',CATS])}${field(['cond','وضعیت','select',saved.cond||'نو',CONDS])}
  ${field(['unit','واحد قیمت','select',saved.unit||'1000000',[['1000000','میلیون تومان'],['1000','هزار تومان'],['1','تومان']]])}
  ${field(['role','قیمت داخل متن، قیمتِ…','select',saved.role||'buy',[['buy','خرید است (سود اضافه شود)'],['sell','فروش است']]])}
  ${field(['markup','سود روی هر کالا (به همان واحد، یا درصد)','text',saved.markup||''])}
  ${field(['kind','نوع سود','select',saved.kind||'',[['','مبلغ ثابت'],['1','درصد']]])}
  <label>لیست محصولات<textarea name="text" rows="8" dir="auto">${esc(saved.text||'')}</textarea></label></form>
  <div id="preview"></div><button class="btn wide" id="bulkGo" disabled>افزودن به انبار</button>`);
  const f=$('#bulk'),go=$('#bulkGo');
  let rows=[];
  const draw=()=>{
    const v=Object.fromEntries(new FormData(f));store.set('bulk',v);
    rows=parseBulk(v.text,{unit:+v.unit,role:v.role,markup:v.markup||'0',percent:!!v.kind});
    const good=rows.filter(r=>!r.error),count=sum(good,r=>r.qty);
    $('#preview').innerHTML=(v.role==='sell'&&good.some(r=>!r.buy)?'<p class="tag red">بدون قیمت خرید، سود این کالاها درست حساب نمی‌شود</p>':'')+rows.map(r=>`<div class="card"><div class="row"><b>${esc([r.model,r.storage,r.color].filter(Boolean).join(' · ')||r.raw)}</b>${r.error?`<span class="tag red">${r.error}</span>`:`<span class="tag">${fa(r.qty)} عدد</span>`}</div>${r.error?'':`<div class="muted">خرید ${r.buy?money(r.buy):'—'} · فروش ${money(r.price)}${r.imei?' · <span dir="ltr">'+r.imei+'</span>':''}</div>`}</div>`).join('');
    go.disabled=!count;go.textContent=count?`افزودن ${fa(count)} کالا به ${v.dest==='stock'?'انبار':'لیست همکار'}`:'افزودن';
  };
  f.oninput=draw;f.onsubmit=e=>e.preventDefault();draw();
  go.onclick=()=>{
    const bad=rows.filter(r=>r.error);
    if(bad.length&&!confirm(fa(bad.length)+' خط مشکل دارد و اضافه نمی‌شود. بقیه اضافه شوند؟'))return;
    const {cat,cond,text,dest:to,...rest}=Object.fromEntries(new FormData(f));
    const base=r=>({cat,cond,model:r.model,storage:r.storage,color:r.color,battery:r.battery,cycle:r.cycle,reg:r.reg,defects:r.defects,warranty:''});
    if(to==='supplier'){
      const old=db.supplier.filter(x=>x.cat===cat&&x.cond===cond);
      if(old.length&&!confirm('لیست قبلی همکار در «'+cat+' '+cond+'» ('+fa(old.length)+' مورد) جایگزین شود؟'))return;
      db.supplier=db.supplier.filter(x=>!old.includes(x)).concat(rows.filter(r=>!r.error).map(r=>({id:id(),...base(r),buy:r.buy||r.price})));
      db.supplierDate=iso();
      if(!save())return;
      store.set('bulk',{cat,cond,...rest,text:bad.map(r=>r.raw).join('\n')});
      dlg.close();tab='supplier';q='';render();return toast('لیست همکار به‌روز شد');
    }
    rows.filter(r=>!r.error).forEach(r=>{for(let k=0;k<r.qty;k++)db.items.push({id:id(),sold:false,added:iso(),...base(r),imei:r.imei,buy:r.buy,price:r.price,note:''})});
    if(!save())return;
    // keep the settings, and only the lines that still need fixing
    store.set('bulk',{cat,cond,...rest,text:bad.map(r=>r.raw).join('\n')});
    dlg.close();tab='stock';q='';render();toast('به انبار اضافه شد');
  };
}
/* change the sale price of many stock items at once */
function bulkPrice(){
  open(`<h3>تغییر گروهی قیمت فروش</h3><form id="bp">${field(['match','فقط کالاهایی که نامشان شامل (خالی = همه)','text',''])}
  ${field(['cond','وضعیت','select','',[['','همه'],...CONDS]])}
  ${field(['op','تغییر','select','add',[['add','اضافه کردن مبلغ'],['sub','کم کردن مبلغ'],['up','افزایش درصدی'],['down','کاهش درصدی']]])}
  ${field(['value','مقدار (مبلغ به تومان، یا درصد)','text',''])}</form><div id="preview"></div><button class="btn wide" id="bpGo" disabled>اعمال</button>`);
  const f=$('#bp'),go=$('#bpGo');
  let changes=[];
  const draw=()=>{
    const v=Object.fromEntries(new FormData(f)),n=Number(en(v.value).replace(/[,٬\s]/g,''))||0,t=en(v.match).trim().toLowerCase();
    const next=p=>Math.round(v.op==='add'?p+n:v.op==='sub'?p-n:v.op==='up'?p*(1+n/100):p*(1-n/100));
    changes=n>0?db.items.filter(x=>!x.sold&&x.price&&(!v.cond||x.cond===v.cond)&&en(itemName(x)).toLowerCase().includes(t)).map(x=>({x,to:next(x.price)})).filter(c=>c.to>0):[];
    $('#preview').innerHTML=changes.map(c=>`<div class="card"><b>${esc(itemName(c.x))}</b><div class="muted">${money(c.x.price)} ← ${money(c.to)}</div></div>`).join('');
    go.disabled=!changes.length;go.textContent=changes.length?`اعمال روی ${fa(changes.length)} کالا`:'اعمال';
  };
  f.oninput=draw;f.onsubmit=e=>e.preventDefault();
  go.onclick=()=>{
    if(!confirm('قیمت '+fa(changes.length)+' کالا تغییر کند؟'))return;
    changes.forEach(c=>c.x.price=c.to);
    if(save()){dlg.close();render();toast('قیمت‌ها به‌روز شد')}
  };
}

/* edit an invoice */
function editSale(i){
  const s=db.sales.find(x=>x.id===i);
  // lines already on the invoice keep their saved name and buy price
  const rows=[...s.lines.map(l=>({l,on:true})),...db.items.filter(x=>!x.sold).map(x=>({l:lineOf(x),on:false}))];
  open(`<h3>ویرایش فاکتور #${fa(s.no)}</h3><p class="muted">تغییرات فقط با زدن «ذخیره تغییرات» اعمال می‌شود.</p><form id="es">
  ${field(['customer','مشتری','select',s.customer,db.customers.map(c=>[c.id,c.name+' '+(c.phone||'')])])}
  ${jpicker('date','تاریخ فاکتور (فعلی '+jd(s.date)+'، خالی = بدون تغییر)')}
  <h3>کالاها</h3>${picker(rows.map((r,k)=>rowOf(r.l,k,r.on)))}
  ${field(['discount','تخفیف','money',s.discount||''])}
  ${s.payments.length?'<h3>دریافتی‌ها</h3><p class="muted">برای حذف یک دریافتی، مبلغش را خالی کنید.</p>':''}
  ${s.payments.map((p,k)=>`<label>${p.trade?'معاوضه: '+esc(p.trade):'دریافتی'} ${jd(p.date)}<input inputmode="numeric" data-pay="${k}" value="${p.amount}" ${p.trade?'readonly':''}></label>`).join('')}
  ${field(['extra','دریافتی جدید (اختیاری)','money',''])}
  ${jpicker('dueDate','سررسید مانده (فعلی '+jd(s.dueDate)+'، خالی = بدون تغییر)')}
  ${s.dueDate?'<label style="display:flex;gap:8px"><input type="checkbox" name="noDue" style="width:auto">حذف سررسید</label>':''}
  <p><b id="sum"></b></p><button class="btn wide">ذخیره تغییرات</button></form>`);
  const f=$('#es');
  const picked=()=>[...f.querySelectorAll('[data-k]:checked')].map(b=>({...rows[b.dataset.k].l,price:num(f.querySelector(`[data-p="${b.dataset.k}"]`).value)}));
  const show=()=>$('#sum').textContent='جمع: '+money(sum(picked(),l=>l.price)-num(f.discount.value));
  wirePicker(f);f.oninput=show;
  f.onsubmit=e=>{
    e.preventDefault();
    const lines=picked(),discount=num(f.discount.value);
    if(!lines.length)return toast('فاکتور باید حداقل یک کالا داشته باشد');
    if(lines.some(l=>!l.price))return toast('قیمت فروش همه کالاها را وارد کنید');
    const net=sum(lines,l=>l.price)-discount;
    if(net<0)return toast('تخفیف بیشتر از مبلغ است');
    if(f.date.value==='invalid'||f.dueDate.value==='invalid')return toast('تاریخ کامل یا درست نیست');
    const payments=s.payments.map((p,k)=>({...p,amount:num(f.querySelector(`[data-pay="${k}"]`).value)})).filter(p=>p.amount);
    if(num(f.extra.value))payments.push({date:iso(),amount:num(f.extra.value)});
    if(sum(payments,p=>p.amount)>net)return toast('دریافتی‌ها بیشتر از مبلغ فاکتور است');
    const before=s.lines.map(l=>l.item),after=lines.map(l=>l.item);
    before.filter(x=>!after.includes(x)).forEach(x=>{const it=item(x);if(it)it.sold=false});
    after.forEach(x=>{const it=item(x);if(it)it.sold=true});
    Object.assign(s,{customer:f.customer.value,lines,discount,payments,date:f.date.value||s.date,dueDate:f.noDue?.checked?'':f.dueDate.value||s.dueDate});
    if(save()){render();toast('فاکتور ویرایش شد');showSale(s.id)}
  };
  show();
}

/* sales */
function newSale(){
  const stock=db.items.filter(x=>!x.sold);
  if(!stock.length)return toast('اول کالا به انبار اضافه کنید');
  if(!db.customers.length)return toast('اول مشتری را ثبت کنید');
  open(`<h3>فروش جدید</h3><form id="ns">
  ${field(['customer','مشتری','select','',db.customers.map(c=>[c.id,c.name+' '+(c.phone||'')])])}
  <h3>کالاها</h3>${picker(stock.map((x,k)=>rowOf(lineOf(x),k,false)))}
  ${field(['discount','تخفیف','money',''])}
  <details class="group plain"><summary>معاوضه (گوشی مشتری)</summary>${field(['tmodel','مدل گوشی تحویلی','text',''])}${field(['tvalue','ارزش توافق‌شده (تومان)','money',''])}${field(['tbattery','سلامت باتری (٪)','text',''])}${field(['timei','IMEI','text',''])}</details>
  ${field(['paid','دریافتی نقدی الان (خالی = کل مانده)','money',''])}${jpicker('dueDate','سررسید مانده (اختیاری)')}
  <p><b id="sum"></b></p><button class="btn wide">ثبت فروش</button></form>`);
  const f=$('#ns');
  const picked=()=>[...f.querySelectorAll('[data-k]:checked')].map(b=>({...lineOf(stock[b.dataset.k]),price:num(f.querySelector(`[data-p="${b.dataset.k}"]`).value)}));
  wirePicker(f);
  f.oninput=()=>{
    const n=sum(picked(),l=>l.price)-num(f.discount.value),t=num(f.tvalue.value);
    $('#sum').textContent='جمع: '+money(n)+(t?' · پس از معاوضه: '+money(n-t):'');
  };
  f.onsubmit=e=>{
    e.preventDefault();
    const lines=picked(),discount=num(f.discount.value),tvalue=num(f.tvalue.value),tmodel=f.tmodel.value.trim(),timei=en(f.timei.value).replace(/\s/g,'');
    if(!lines.length)return toast('حداقل یک کالا انتخاب کنید');
    if(lines.some(l=>!l.price))return toast('قیمت فروش همه کالاها را وارد کنید');
    const net=sum(lines,l=>l.price)-discount;
    if(net<0)return toast('تخفیف بیشتر از مبلغ است');
    if(!!tvalue!==!!tmodel)return toast('برای معاوضه هم مدل و هم ارزش را وارد کنید');
    if(tvalue>net)return toast('ارزش معاوضه بیشتر از فاکتور است');
    if(timei&&db.items.some(x=>x.imei===timei&&!x.sold))return toast('این IMEI در انبار موجود است');
    const cash=f.paid.value.trim()===''?net-tvalue:num(f.paid.value);
    if(f.dueDate.value==='invalid')return toast('تاریخ سررسید کامل یا درست نیست');
    if(cash+tvalue>net)return toast('دریافتی بیشتر از مبلغ فاکتور است');
    const payments=[];
    if(tvalue){
      const x={id:id(),sold:false,added:iso(),cat:'گوشی',cond:'کارکرده',model:tmodel,storage:'',color:'',imei:timei,reg:'—',battery:Math.min(num(en(f.tbattery.value).replace(/[%٪]/g,'')),100),buy:tvalue,price:0,note:'معاوضه'};
      db.items.push(x);payments.push({date:iso(),amount:tvalue,trade:tmodel,item:x.id});
    }
    if(cash)payments.push({date:iso(),amount:cash});
    const s={id:id(),no:++db.seq,date:iso(),customer:f.customer.value,lines,discount,payments,dueDate:f.dueDate.value};
    db.sales.push(s);lines.forEach(l=>item(l.item).sold=true);
    if(save()){render();showSale(s.id)}
  };
}
function saleCard(s){
  return `<div class="card tap row" data-a="sale" data-id="${s.id}"><span>#${fa(s.no)} · ${esc(cust(s.customer)?.name)}<br><span class="muted">${jd(s.date)} · ${s.lines.map(l=>esc(l.name)).join('، ')}</span></span><span>${money(total(s))} ${due(s)>0?`<span class="tag red">مانده ${fa(due(s))}</span>`:'<span class="tag green">تسویه</span>'}</span></div>`;
}
function invoiceBody(s){
  const c=cust(s.customer);
  const test=s.lines.some(l=>l.cond==='کارکرده'&&l.cat==='گوشی');
  return `<h3><span dir="ltr">SAREN</span> | فاکتور #${fa(s.no)}</h3><div>${jd(s.date)} · ${esc(c?.name)} ${esc(c?.phone)}</div>
  <table><tr><th>کالا</th><th>IMEI</th><th>مبلغ</th></tr>${s.lines.map(l=>`<tr><td>${esc(l.name)} (${esc(l.cond)})${l.info?'<br><span class="muted">'+esc(l.info)+'</span>':''}</td><td dir="ltr">${esc(l.imei)}</td><td>${fa(l.price)}</td></tr>`).join('')}</table>
  ${s.discount?`<div>تخفیف: ${money(s.discount)}</div>`:''}<div><b>قابل پرداخت: ${money(total(s))}</b></div><div>دریافتی: ${money(paid(s))}</div>${s.payments.filter(p=>p.trade).map(p=>`<div class="muted">شامل معاوضه ${esc(p.trade)}: ${money(p.amount)}</div>`).join('')}
  ${due(s)>0?`<div>مانده: ${money(due(s))}${s.dueDate?' · سررسید '+jd(s.dueDate):''}</div>`:''}
  ${test?`<div>مهلت تست گوشی کارکرده: ۳۰ روز (تا ${jd(addDays(30,s.date))})</div>`:''}
  <p class="muted">${SHOP.addr}<br><span dir="ltr">${SHOP.tel}</span></p>`;
}
function showSale(i){
  const s=db.sales.find(x=>x.id===i);
  open(invoiceBody(s)+`<div class="actions"><button class="btn" data-a="editSale" data-id="${i}">ویرایش فاکتور</button>${due(s)>0?`<button class="btn" data-a="pay" data-id="${i}">ثبت دریافتی</button>`:''}<button class="btn alt" data-a="print" data-id="${i}">چاپ / PDF</button><button class="btn alt" data-a="share" data-id="${i}">ارسال متن</button><button class="btn red" data-a="voidSale" data-id="${i}">ابطال فاکتور</button></div>`);
}
function pay(i){
  const s=db.sales.find(x=>x.id===i);
  form('ثبت دریافتی (مانده '+money(due(s))+')',[['amount','مبلغ (تومان)','money','']],v=>{
    const a=num(v.amount);
    if(!a||a>due(s))return 'مبلغ نامعتبر است';
    s.payments.push({date:iso(),amount:a});setTimeout(()=>showSale(i));
  });
}
function share(i){
  const d=document.createElement('div');
  d.innerHTML=invoiceBody(db.sales.find(x=>x.id===i)).replace(/<\/(div|h3|tr|p)>|<br>/g,'$&\n').replace(/<\/t[dh]>/g,'$& ');
  const text=d.textContent.split('\n').map(l=>l.trim()).filter(Boolean).join('\n');
  if(navigator.share)navigator.share({text}).catch(()=>{});
  else navigator.clipboard.writeText(text).then(()=>toast('متن فاکتور کپی شد'),()=>toast('کپی ممکن نشد'));
}

/* backup */
function exportData(){
  db.lastBackup=iso();save();
  download(JSON.stringify(db),'application/json',`saren-backup-${iso()}.json`);render();
}
function download(data,type,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
async function importData(file){
  try{
    const d=JSON.parse(await file.text());
    if(!['customers','items','sales'].every(k=>Array.isArray(d[k])))throw 0;
    // ids go into HTML attributes, so only accept the format this app creates
    const ok=v=>/^[a-z0-9]+$/.test(v);
    if(![...d.customers,...d.items,...d.sales].every(r=>ok(r.id))||!d.customers.every(c=>Array.isArray(c.follow)&&c.follow.every(f=>ok(f.id))))throw 0;
    if(!confirm('اطلاعات فعلی این دستگاه با فایل پشتیبان جایگزین شود؟'))return;
    d.deals=Array.isArray(d.deals)?d.deals:[];
    if(!d.deals.every(x=>ok(x.id)&&ok(x.customer)&&[0,1,2,3,4].includes(x.stage)&&Number.isFinite(x.budget)))throw 0;
    d.tasks=Array.isArray(d.tasks)?d.tasks:[];
    if(!d.tasks.every(x=>ok(x.id)&&typeof x.date==='string'&&/^[\d-]+$/.test(x.date)&&[0,1,7,30].includes(x.repeat||0)))throw 0;
    d.supplier=Array.isArray(d.supplier)?d.supplier:[];d.expenses=Array.isArray(d.expenses)?d.expenses:[];
    if(!d.supplier.every(x=>ok(x.id)&&Number.isFinite(x.buy)))throw 0;
    if(!d.expenses.every(x=>ok(x.id)&&Number.isFinite(x.amount)&&/^\d{4}-\d\d-\d\d$/.test(x.date)))throw 0;
    if(!d.tiers||![d.tiers.m1,d.tiers.m2,d.tiers.m3].every(Number.isFinite))delete d.tiers;
    d.checks=Array.isArray(d.checks)?d.checks:[];
    const sig=v=>!v||/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(v);
    if(!d.checks.every(c=>ok(c.id)&&(c.os==='android'||c.os==='ios')&&c.f&&c.items&&sig(c.sign1)&&sig(c.sign2)&&/^\d{4}-\d\d-\d\d$/.test(c.date)))throw 0;
    db=Object.assign(empty(),d);if(save()){render();toast('بازیابی شد')}
  }catch(e){toast('فایل پشتیبان معتبر نیست')}
}

/* backup by sharing the file, e.g. to Telegram Saved Messages */
function shareBackup(){
  const stamp=db.lastBackup;db.lastBackup=iso();
  const file=new File([JSON.stringify(db)],`saren-backup-${iso()}.txt`,{type:'text/plain'});
  if(navigator.canShare?.({files:[file]})){
    navigator.share({files:[file]}).then(()=>{save();render()},()=>{db.lastBackup=stamp});
  }else{db.lastBackup=stamp;exportData()}
}

/* supplier list, kept apart from own stock */
const tierPrice=(buy,t=db.tiers)=>buy+Math.round((buy<20e6?t.m1:buy<50e6?t.m2:t.m3)*1e6);
function supplierList(){
  const l=db.supplier.filter(x=>match(itemName(x)+' '+x.cond));
  return groups(l,itemName).map(([t,g])=>`<h3>${esc(t)} <span class="tag">${fa(g.length)}</span></h3>${g.map(x=>`<div class="card"><div class="row"><b>${esc(itemName(x))}</b><span>${money(x.buy)}</span></div><div class="muted">${esc(info(x))}</div><div class="actions"><button class="btn alt" data-a="supToStock" data-id="${x.id}">خریدم، ببر انبار</button><button class="btn red" data-a="supDel" data-id="${x.id}">حذف</button></div></div>`).join('')}`).join('');
}
/* pick many stock items and move or delete them */
function selectStock(){
  const stock=db.items.filter(x=>!x.sold);
  if(!stock.length)return toast('کالای موجودی نیست');
  open(`<h3>انتخاب گروهی از انبار</h3><form id="ss"><button type="button" class="btn alt" id="all">انتخاب همه‌ی نمایش‌داده‌ها</button>${picker(stock.map((x,k)=>rowOf(lineOf(x),k,false)),false)}
  <div class="actions"><button type="button" class="btn" id="move">انتقال به لیست همکار</button><button type="button" class="btn red" id="wipe">حذف از انبار</button></div></form>`);
  const f=$('#ss');wirePicker(f);f.onsubmit=e=>e.preventDefault();
  const chosen=()=>[...f.querySelectorAll('[data-k]:checked')].map(b=>stock[b.dataset.k]);
  const drop=(l,msg)=>{db.items=db.items.filter(x=>!l.includes(x));if(save()){dlg.close();render();toast(msg)}};
  $('#all').onclick=()=>{f.querySelectorAll('[data-s]:not([hidden]) [data-k]').forEach(b=>b.checked=true);f.dispatchEvent(new Event('input'))};
  $('#move').onclick=()=>{
    const l=chosen();if(!l.length)return toast('چیزی انتخاب نشده');
    if(!confirm(fa(l.length)+' کالا از انبار به لیست همکار منتقل شود؟'))return;
    db.supplier.push(...l.map(({sold,added,imei,price,note,...x})=>({...x,id:id()})));db.supplierDate=iso();drop(l,'منتقل شد');
  };
  $('#wipe').onclick=()=>{const l=chosen();if(!l.length)return toast('چیزی انتخاب نشده');if(confirm(fa(l.length)+' کالا برای همیشه حذف شود؟'))drop(l,'حذف شد')};
}

/* ready-to-send price list */
const FOOTER='🔵 Saren 🔵\nبین احمد آباد 1 و 3 جنب پل هوایی فروشگاه +360 پلاک 101\n09154842856';
function priceText(v){
  const t={m1:+en(v.m1)||0,m2:+en(v.m2)||0,m3:+en(v.m3)||0};
  const src=v.source==='supplier'?db.supplier.map(x=>({...x,sell:x.buy?tierPrice(x.buy,t):0})):db.items.filter(x=>!x.sold).map(x=>({...x,sell:x.price}));
  const l=src.filter(x=>x.sell&&(!v.cond||x.cond===v.cond));
  if(!l.length)return '';
  const d=new Date(),j=jparts(d);
  let out=[`🔵 لیست قیمت سارن 🔵\n📅 ${fa(j.day)} ${MONTHS[j.month-1]} ${j.year.toLocaleString('fa-IR',{useGrouping:false})}`];
  groups(l,itemName).forEach(([title,g])=>{
    const used=g[0].cond==='کارکرده'&&g[0].cat==='گوشی';
    out.push(`📱 ${title}${used?' (مهلت تست ۳۰ روز)':''}`);
    out.push(...new Set(g.map(x=>{const extra=info({...x,cycle:0});return `▫️ ${itemName(x)}${extra?' ('+extra+')':''}\n💰 ${money(x.sell)}`})));
  });
  return [...out,FOOTER].join('\n\n');
}
function priceList(source){
  open(`<h3>ساخت لیست قیمت</h3><form id="pl">${field(['source','از روی','select',source==='supplier'?'supplier':'stock',[['stock','انبار خودم (قیمت فروش)'],['supplier','لیست همکار + سود پلکانی']]])}
  ${field(['cond','وضعیت','select','',[['','همه'],...CONDS]])}
  <fieldset id="tiers"><legend>سود پلکانی (میلیون تومان)</legend>${field(['m1','خرید زیر ۲۰ میلیون','text',db.tiers.m1])}${field(['m2','۲۰ تا ۵۰ میلیون','text',db.tiers.m2])}${field(['m3','۵۰ میلیون به بالا','text',db.tiers.m3])}</fieldset></form>
  <textarea id="msg" rows="12"></textarea><div class="actions"><button class="btn" data-a="sendText">ارسال</button><button class="btn alt" data-a="copy">کپی</button></div>`);
  const f=$('#pl');
  const draw=()=>{
    const v=Object.fromEntries(new FormData(f));
    $('#tiers').hidden=v.source!=='supplier';
    if(['m1','m2','m3'].every(k=>Number.isFinite(+en(v[k])))){db.tiers={m1:+en(v.m1),m2:+en(v.m2),m3:+en(v.m3)};save()}
    $('#msg').value=priceText(v)||'کالای قیمت‌داری برای این انتخاب نیست.';
  };
  f.oninput=draw;f.onsubmit=e=>e.preventDefault();draw();
}

/* expenses */
const KINDS=['اجاره','حقوق','پیک و ارسال','تعمیر','تبلیغات','سایر'].map(x=>[x,x]);
const monthOf=(list,m)=>list.filter(x=>jmonth(x.date)===m);
const netProfit=m=>sum(monthOf(db.sales,m),profit)-sum(monthOf(db.expenses,m),x=>x.amount);
function editExpense(x){
  const n=x||{};
  form(x?'ویرایش هزینه':'هزینه جدید',[['title','بابت *','text',n.title],['amount','مبلغ (تومان) *','money',n.amount||''],['kind','دسته','select',n.kind||'سایر',KINDS],['date','تاریخ ('+(x?'فعلی '+jd(x.date):'خالی = امروز')+')','date','']],v=>{
    if(!v.title.trim())return 'عنوان را بنویسید';
    v.amount=num(v.amount);if(!v.amount)return 'مبلغ را وارد کنید';
    if(v.date==='invalid')return 'تاریخ کامل یا درست نیست';
    v.date=v.date||n.date||iso();
    if(x)Object.assign(x,v);else db.expenses.push({id:id(),...v});
    dlg.close();
  },x?`<div class="actions"><button class="btn red" data-a="delExpense" data-id="${x.id}">حذف هزینه</button></div>`:'');
}
function expenses(){
  const m=jmonth(iso());
  return `<div class="row top"><button class="btn" data-a="newExpense">+ هزینه</button></div><div class="stats"><div class="card"><span class="muted">هزینه‌ی این ماه</span><b>${money(sum(monthOf(db.expenses,m),x=>x.amount))}</b></div><div class="card"><span class="muted">سود خالص این ماه</span><b dir="auto">${money(netProfit(m))}</b></div></div>`+
  ([...db.expenses].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div class="card tap row" data-a="expense" data-id="${x.id}"><span>${esc(x.title)}<br><span class="muted">${esc(x.kind)} · ${jd(x.date)}</span></span><span>${money(x.amount)}</span></div>`).join('')||'<p class="empty">هزینه‌ای ثبت نشده.</p>');
}

/* screen lock (keeps casual eyes out; the data itself is not encrypted) */
const PIN='saren-pin';
const hash=t=>{let h=2166136261;for(const c of 'saren'+t)h=Math.imul(h^c.charCodeAt(0),16777619);return String(h>>>0)};
function lock(){
  if(!localStorage.getItem(PIN)||$('#lock'))return;
  document.querySelector('#scanner')?.close();
  if(dlg.open)dlg.close();
  const el=document.createElement('form');el.id='lock';
  el.innerHTML='<div class="card"><h3>رمز ورود</h3><input type="password" inputmode="numeric" autocomplete="off"><p class="tag red" hidden>رمز نادرست است</p><button class="btn wide">ورود</button></div>';
  el.onsubmit=e=>{
    e.preventDefault();const i=el.querySelector('input');
    if(hash(en(i.value))===localStorage.getItem(PIN)){el.remove();document.body.classList.remove('locked')}
    else{el.querySelector('p').hidden=false;i.value=''}
  };
  document.body.append(el);document.body.classList.add('locked');el.querySelector('input').focus();
}
function setPin(){
  const has=localStorage.getItem(PIN);
  form(has?'تغییر رمز':'تعیین رمز',[...(has?[['old','رمز فعلی','password','']]:[]),['a','رمز جدید (حداقل ۴ رقم)'+(has?'، خالی = حذف رمز':''),'password',''],['b','تکرار رمز جدید','password','']],v=>{
    const a=en(v.a),b=en(v.b);
    if(has&&hash(en(v.old))!==has)return 'رمز فعلی نادرست است';
    if(a!==b)return 'دو رمز یکسان نیستند';
    if(!a&&has){localStorage.removeItem(PIN)}
    else if(!/^\d{4,}$/.test(a))return 'حداقل ۴ رقم';
    else localStorage.setItem(PIN,hash(a));
    dlg.close();
  });
}
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(hiddenAt&&Date.now()-hiddenAt>60000)lock()});

/* used-phone purchase checklist (from the shop's two paper forms) */
const OSN={android:'اندروید',ios:'آیفون'};
function parts(os){
  const ios=os==='ios';
  return [['body','بدنه و قاب'],['screen','صفحه نمایش'],['touch','لمس'],['battery','باتری'],['charge','شارژ و درگاه'],['buttons',ios?'دکمه‌ها و کلید سکوت':'دکمه‌ها'],['speaker','اسپیکر'],['mic','میکروفون'],['ear','گوشی مکالمه'],['backcam','دوربین پشت'],['frontcam','دوربین جلو'],['flash','فلاش'],
    ['sensors','سنسورها'],['bio',ios?'Face ID / Touch ID':'اثرانگشت / چهره'],['sim','سیم‌کارت و آنتن'],['wifi','Wi-Fi و بلوتوث'],['gps','GPS'],['nfc','NFC'],['vibe','ویبره'],['perf','حافظه و عملکرد'],['lockacc',ios?'قفل iCloud و Find My':'قفل حساب (FRP) و ریست'],['imeireg','IMEI و رجیستری'],['liquid','آسیب مایع']];
}
const SELLER=[['name','نام و نام خانوادگی'],['father','نام پدر'],['nid','کد ملی','numeric'],['birth','تاریخ تولد'],['phone','تلفن همراه','tel'],['phone2','تلفن دوم / ثابت','tel'],['address','نشانی کامل']];
const DEVICE=[['model','مدل'],['imei1','سریال / IMEI ۱'],['imei2','IMEI ۲'],['spec','حافظه / رنگ'],['battery','سلامت باتری (٪)','numeric'],['expert','کارشناس']];
const DECISIONS=['خرید','خرید با کسر','عدم خرید'];
let checkId=null;
const curCheck=()=>db.checks.find(c=>c.id===checkId);
const bad=c=>parts(c.os).filter(([k])=>c.items[k]?.s===2);
const okCount=c=>parts(c.os).filter(([k])=>c.items[k]?.s).length;
const blank=c=>!Object.keys(c.items).length&&![...SELLER,...DEVICE].some(([k])=>c.f[k]&&k!=='expert')&&!c.f.notes&&!c.f.price&&!c.sign1&&!c.sign2;
function newCheck(os){
  db.checks=db.checks.filter(c=>!blank(c));
  const c={id:id(),os,date:iso(),f:{},items:{},decision:'',sign1:'',sign2:'',itemId:''};
  db.checks.push(c);save();checkId=c.id;tab='check';if(dlg.open)dlg.close();render();scrollTo(0,0);
}
function checkList(){
  return `<div class="row top"><button class="btn" data-a="newCheck" data-id="android">+ تست اندروید</button><button class="btn" data-a="newCheck" data-id="ios">+ تست آیفون</button></div>`+
  (db.checks.filter(c=>!blank(c)).reverse().map(c=>`<div class="card tap row" data-a="openCheck" data-id="${c.id}"><span>${esc(c.f.model||'بدون مدل')} <span class="tag">${OSN[c.os]}</span><br><span class="muted">${esc(c.f.name||'فروشنده ثبت نشده')} · ${jd(c.date)}</span></span><span>${bad(c).length?`<span class="tag red">${fa(bad(c).length)} ایراد</span> `:''}<span class="tag ${c.decision==='عدم خرید'?'red':c.decision?'green':''}">${esc(c.decision)||fa(okCount(c))+' از '+fa(parts(c.os).length)}</span></span></div>`).join('')||'<p class="empty">هنوز تستی ثبت نشده.</p>');
}
const inputs=(c,list)=>list.map(([k,l,m])=>`<label>${l}<input data-f="${k}" value="${esc(c.f[k])}" ${m?`inputmode="${m}"`:''}></label>${k.startsWith('imei')?scanBtn(k):''}`).join('');
function checkForm(c){
  return `<button class="btn alt" data-a="closeCheck">بازگشت به فهرست</button>
  <h3>فرم خرید گوشی کارکرده – ${OSN[c.os]}</h3><p class="muted">${jd(c.date)} · هر تغییر خودکار ذخیره می‌شود</p>
  <div class="card"><h3>مشخصات فروشنده</h3>${inputs(c,SELLER)}</div>
  <div class="card"><h3>مشخصات دستگاه</h3>${inputs(c,DEVICE)}</div>
  <div class="card"><div class="row"><h3>چک‌لیست تست</h3><span class="tag" id="prog"></span></div>
  ${parts(c.os).map(([k,l])=>{const it=c.items[k]||{};return `<div class="ck" data-key="${k}" data-s="${it.s||0}"><span>${l}</span><button class="ok" data-a="mark" data-id="1" aria-label="سالم">✓ سالم</button><button class="no" data-a="mark" data-id="2" aria-label="ایراد">✕ ایراد</button><input data-note="${k}" value="${esc(it.note)}" placeholder="توضیح ایراد"></div>`}).join('')}</div>
  <div class="card"><label>نکته‌ها<textarea data-f="notes" rows="3">${esc(c.f.notes)}</textarea></label>
  <p class="muted">تصمیم</p><div class="chips">${DECISIONS.map(d=>`<button class="chip ${c.decision===d?'on':''}" data-a="decide" data-id="${d}">${d}</button>`).join('')}</div>
  <label>قیمت نهایی (تومان)<input data-f="price" inputmode="numeric" value="${esc(c.f.price)}"></label><p class="muted" id="priceHint"></p>
  ${inputs(c,[['method','روش پرداخت']])}
  ${[['sign1','امضای فروشنده'],['sign2','امضای کارشناس']].map(([k,l])=>`<div class="row"><span>${l}</span><button class="btn alt" data-a="clearSign" data-id="${k}">پاک کردن</button></div><canvas class="sign" data-sign="${k}" width="600" height="200"></canvas>`).join('')}</div>
  <div class="actions"><button class="btn" data-a="checkToStock">${c.itemId&&item(c.itemId)?'در انبار ثبت شده ✓':'ثبت در انبار'}</button><button type="button" class="btn" data-a="printCert">✨ گواهی تست برای مشتری (PDF)</button><button class="btn alt" data-a="printCheck">فرم خرید داخلی (PDF)</button><button class="btn red" data-a="delCheck">حذف این تست</button></div>`;
}
function checkStatus(c){
  $('#prog').textContent=fa(okCount(c))+' از '+fa(parts(c.os).length)+(bad(c).length?' · '+fa(bad(c).length)+' ایراد':'');
  $('#priceHint').textContent=num(c.f.price)?money(num(c.f.price)):'';
}
function wireCheck(c){
  const v=$('#view');
  v.querySelectorAll('[data-f]').forEach(e=>e.oninput=()=>{c.f[e.dataset.f]=e.value;save();checkStatus(c)});
  v.querySelectorAll('[data-note]').forEach(e=>e.oninput=()=>{(c.items[e.dataset.note]??={s:0}).note=e.value;save()});
  v.querySelectorAll('canvas.sign').forEach(cv=>{
    const x=cv.getContext('2d'),k=cv.dataset.sign;let down=false;
    x.lineWidth=4;x.lineCap='round';x.strokeStyle='#101736';
    if(c[k]){const im=new Image();im.onload=()=>x.drawImage(im,0,0);im.src=c[k]}
    const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
    cv.onpointerdown=e=>{down=true;cv.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...at(e))};
    cv.onpointermove=e=>{if(down){x.lineTo(...at(e));x.stroke()}};
    cv.onpointerup=cv.onpointercancel=()=>{if(down){down=false;c[k]=cv.toDataURL('image/png');save()}};
  });
  checkStatus(c);
}
function checkPrint(c){
  const row=([k,l])=>`<div><b>${l}:</b> ${esc(c.f[k])}</div>`,list=parts(c.os);
  return `<div class="paper"><h3>فرم خرید گوشی کارکرده – ${OSN[c.os]}</h3><div>تاریخ بررسی: ${jd(c.date)}</div><h4>مشخصات فروشنده</h4><div class="two">${SELLER.map(row).join('')}</div><h4>مشخصات دستگاه</h4><div class="two">${DEVICE.map(row).join('')}</div>
  <h4>چک‌لیست</h4><div class="two">${list.map(([k,l])=>{const it=c.items[k]||{};return `<div>${it.s===1?'☑':it.s===2?'☒':'☐'} ${l}${it.note?' — '+esc(it.note):''}</div>`}).join('')}</div>
  <p>☑ سالم · ☒ ایراد · ☐ بررسی نشده</p><div><b>نکته‌ها:</b> ${esc(c.f.notes)}</div><div><b>تصمیم:</b> ${esc(c.decision)}</div><div><b>قیمت نهایی:</b> ${num(c.f.price)?money(num(c.f.price)):''}</div>${row(['method','روش پرداخت'])}
  <div class="two">${[['sign1','امضای فروشنده'],['sign2','امضای کارشناس']].map(([k,l])=>`<div>${l}<br>${c[k]?`<img src="${c[k]}" alt="">`:''}</div>`).join('')}</div></div>`;
}
/* test certificate to show a customer: no seller details, purchase price or private notes */
const CERT_GROUPS=[['ظاهر و نمایشگر',['body','screen','touch','liquid']],['باتری و کلیدها',['battery','charge','buttons','vibe']],['ارتباطات',['sim','wifi','gps','nfc']],['صدا',['speaker','mic','ear']],['دوربین',['backcam','frontcam','flash']],['حسگر و عملکرد',['sensors','bio','perf']],['اصالت و امنیت',['lockacc','imeireg']]];
function certHtml(c){
  const all=parts(c.os),labels=Object.fromEntries(all),state=k=>c.items[k]?.s||0;
  const good=all.filter(([k])=>state(k)===1).length,faults=bad(c).length,left=all.length-good-faults;
  const tone=faults?'bad':left?'part':'good';
  const verdict=faults?fa(faults)+' مورد دارای ایراد':left?fa(left)+' مورد بررسی نشده':'همه‌ی موارد سالم';
  const pct=Math.round(good/all.length*100),battery=Math.min(num(en(c.f.battery).replace(/[%٪]/g,'')),100);
  const spec=(k,v,ltr)=>v?`<div><span>${k}</span><b${ltr?' dir="ltr"':''}>${esc(v)}</b></div>`:'';
  const group_=([title,keys])=>`<section><h4>${title}</h4>${keys.map(k=>{const n=state(k),note=c.items[k]?.note;return `<div class="it s${n}"><i>${n===1?'✓':n===2?'!':'–'}</i><span>${labels[k]}${n===2&&note?`<small>${esc(note)}</small>`:''}</span><em>${n===1?'سالم':n===2?'ایراد':'بررسی نشده'}</em></div>`}).join('')}</section>`;
  return `<style>@page{size:A4;margin:0}</style><div class="cert">
  <div class="chead"><div><img src="logo.png" alt="SAREN"><p>فروشگاه موبایل سارن</p></div><div class="ttl"><h1>گواهی تست دستگاه</h1><p>شماره <bdi dir="ltr">SR-${c.id.slice(-6).toUpperCase()}</bdi> · تاریخ ${jd(c.date)}</p></div></div>
  <div class="top"><div class="device"><span class="os">${OSN[c.os]}</span><h2 dir="auto">${esc(c.f.model)||'دستگاه'}</h2><div class="specs">${spec('حافظه / رنگ',c.f.spec)}${spec('سلامت باتری',battery?fa(battery)+'٪':'')}${spec('IMEI ۱',c.f.imei1,true)}${spec('IMEI ۲',c.f.imei2,true)}</div></div>
  <div class="score ${tone}"><div class="gauge" style="--p:${pct}"><div><b>${fa(good)}</b><span>از ${fa(all.length)}</span></div></div><strong>${verdict}</strong></div></div>
  <div class="groups">${CERT_GROUPS.map(group_).join('')}</div>
  <div class="sign"><p>این گواهی وضعیت دستگاه را در تاریخ بررسی و بر اساس موارد بالا نشان می‌دهد.</p><div class="expert"><span>کارشناس</span><b>${esc(c.f.expert)}</b>${c.sign2?`<img src="${c.sign2}" alt="">`:''}</div><div class="stamp"><b>SAREN</b><span>تست شده</span></div></div>
  <footer><span>${SHOP.addr}</span><span dir="ltr">${SHOP.tel}</span></footer></div>`;
}
// the document title becomes the suggested PDF file name
async function printDoc(html,name){
  let p=$('.print');if(!p){p=document.createElement('div');p.className='print';document.body.append(p)}
  p.innerHTML=html;
  await Promise.all([...p.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));await document.fonts.ready;
  const old=document.title;document.title=name.replace(/[^\p{L}\p{N} ._-]/gu,' ').trim();
  addEventListener('afterprint',()=>{document.title=old},{once:true});
  print();
}
const checkActions={
  newCheck,openCheck:i=>{checkId=i;render();scrollTo(0,0)},closeCheck:()=>{db.checks=db.checks.filter(c=>!blank(c));save();checkId=null;render()},
  mark:(v,el)=>{
    const c=curCheck(),row=el.closest('.ck'),it=(c.items[row.dataset.key]??={s:0});
    it.s=it.s===+v?0:+v;row.dataset.s=it.s;save();checkStatus(c);
  },
  decide:(d,el)=>{const c=curCheck();c.decision=c.decision===d?'':d;save();el.parentNode.querySelectorAll('.chip').forEach(b=>b.classList.toggle('on',b.dataset.id===c.decision))},
  clearSign:k=>{const cv=$(`[data-sign="${k}"]`);cv.getContext('2d').clearRect(0,0,cv.width,cv.height);curCheck()[k]='';save()},
  delCheck:()=>{if(confirm('این تست و مشخصات فروشنده برای همیشه حذف شود؟')){db.checks=db.checks.filter(c=>c.id!==checkId);checkId=null;save();render()}},
  printCheck:()=>{const c=curCheck();printDoc(checkPrint(c),'SAREN فرم خرید '+(c.f.model||''))},
  printCert:()=>{
    const c=curCheck(),left=parts(c.os).length-okCount(c);
    if(!c.f.model?.trim())return toast('اول مدل دستگاه را وارد کنید');
    if(left&&!confirm(fa(left)+' مورد تست نشده و در گواهی «بررسی نشده» می‌آید. ادامه می‌دهید؟'))return;
    printDoc(certHtml(c),'SAREN گواهی تست '+c.f.model);
  },
  checkToStock:()=>{
    const c=curCheck(),price=num(c.f.price),imei=en(c.f.imei1).replace(/\s/g,'');
    if(c.itemId&&item(c.itemId))return toast('قبلاً در انبار ثبت شده');
    if(!['خرید','خرید با کسر'].includes(c.decision))return toast('اول تصمیم «خرید» را انتخاب کنید');
    if(!c.f.model?.trim()||!price)return toast('مدل و قیمت نهایی را وارد کنید');
    if(imei&&db.items.some(x=>x.imei===imei&&!x.sold))return toast('این IMEI در انبار موجود است');
    const left=parts(c.os).length-okCount(c);
    if(left&&!confirm(fa(left)+' مورد تست نشده. با همین وضعیت ثبت شود؟'))return;
    const x={id:id(),sold:false,added:iso(),cat:'گوشی',cond:'کارکرده',model:c.f.model.trim(),storage:c.f.spec||'',color:'',imei,reg:'—',battery:Math.min(num(en(c.f.battery).replace(/[%٪]/g,'')),100),defects:bad(c).map(([k,l])=>l+(c.items[k].note?': '+c.items[k].note:'')).join('، '),buy:price,price:0,note:'خرید از '+(c.f.name||'—')};
    db.items.push(x);c.itemId=x.id;
    if(save()){render();toast('به انبار رفت؛ قیمت فروش را وارد کنید')}
  }
};

// built-in Code128 reader (the barcode on the *#06# screen and on phone boxes), for any browser
const C128='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232'.split(' ').map(p=>[...p].map(Number));
function symbol(r,i){
  const sum=r[i]+r[i+1]+r[i+2]+r[i+3]+r[i+4]+r[i+5];let best=-1,err=1.7;
  for(let n=0;n<C128.length;n++){
    let e=0;for(let k=0;k<6&&e<err;k++){e+=.3*Math.abs(r[i+k]*11/sum-C128[n][k]);if(k<5)e+=.7*Math.abs((r[i+k]+r[i+k+1])*11/sum-C128[n][k]-C128[n][k+1])}
    if(e<err){err=e;best=n}
  }
  return best;
}
function text128(codes){
  let set=codes[0]===103?'A':codes[0]===104?'B':'C',out='',shift=false;
  for(const v of codes.slice(1)){
    const now=shift?(set==='A'?'B':'A'):set;shift=false;
    if(now==='C'){if(v<100)out+=String(v).padStart(2,'0');else if(v===100)set='B';else if(v===101)set='A'}
    else if(v<96)out+=String.fromCharCode(now==='B'||v<64?v+32:v-64);
    else if(v===98)shift=true;
    else if(v===99)set='C';
    else if(v===100&&now==='A')set='B';
    else if(v===101&&now==='B')set='A';
  }
  return out;
}
// runs: widths of alternating dark/light stretches, starting with a dark one
function runs128(r){
  for(let i=0;i+19<=r.length;i+=2){
    const start=symbol(r,i);
    if(start<103)continue;
    const codes=[start];
    for(let j=i+6;j+6<r.length;j+=6){
      // the stop symbol is recognised first: seven stretches, 13 modules wide
      const w=r.slice(j,j+7),t=w.reduce((a,b)=>a+b,0);
      if([2,3,3,1,1,1,2].reduce((a,m,k)=>a+Math.abs(w[k]*13/t-m),0)<1.9){
        const check=codes.pop(),sum=codes.reduce((a,v,k)=>a+v*(k||1),0)%103;
        if(codes.length>1&&sum===check)return text128(codes);
        break;
      }
      const v=symbol(r,j);
      if(v<0||v>102)break;
      codes.push(v);
    }
  }
  return null;
}
function line128(lum){
  const n=lum.length,sum=new Float64Array(n+1);for(let i=0;i<n;i++)sum[i+1]=sum[i]+lum[i];
  // threshold against the local average, so uneven light on a glossy screen doesn't matter
  const half=Math.max(20,n>>5),diff=new Float64Array(n);
  for(let i=0;i<n;i++){const a=Math.max(0,i-half),b=Math.min(n,i+half+1);diff[i]=lum[i]-(sum[b]-sum[a])/(b-a)}
  const runs=[];let dark=diff[0]<-4,last=0,first=dark;
  for(let i=1;i<n;i++){
    const d=dark?diff[i]<=4:diff[i]<-4;
    if(d===dark)continue;
    let j=i;const was=dark;while(j>last+1&&(diff[j-1]<0)!==was)j--;
    const x=diff[j-1],y=diff[j],edge=x===y?j:j-1+Math.min(1,Math.max(0,x/(x-y)));
    runs.push(edge-last);last=edge;dark=d;
  }
  runs.push(n-last);
  if(!first)runs.shift();
  if(!dark&&runs.length)runs.pop();
  return runs.length<19?null:runs128(runs)||runs128([...runs].reverse());
}
// looks along many horizontal and vertical lines of a picture or video frame
function decode128(source,canvas){
  const sw=source.videoWidth||source.width,sh=source.videoHeight||source.height;
  if(!sw)return[];
  const k=Math.min(1,1920/Math.max(sw,sh)),w=Math.round(sw*k),h=Math.round(sh*k);
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,w,h);
  const px=ctx.getImageData(0,0,w,h).data,found=new Map();
  const grey=i=>px[i]*.3+px[i+1]*.59+px[i+2]*.11;
  for(const across of[true,false]){
    const len=across?w:h,span=across?h:w,line=new Float64Array(len);
    for(let step=1;step<40;step++){
      const at=Math.round(span*step/40);
      for(let i=0;i<len;i++)line[i]=grey(((across?at*w+i:i*w+at))*4);
      const value=line128(line);
      if(value&&!found.has(value))found.set(value,{rawValue:value,boundingBox:{y:across?at:0}});
    }
  }
  return[...found.values()];
}

/* camera barcode scanner for serial / IMEI */
const scanBtn=k=>`<button type="button" class="btn alt wide scanbtn" data-a="scan" data-id="${k}">📷 اسکن ${k==='imei2'?'IMEI ۲':k==='imei1'?'سریال / IMEI ۱':'IMEI / سریال'}</button>`;
// the last digit of a real IMEI is a Luhn check digit, so a misread is rejected
const isImei=v=>/^\d{15}$/.test(v)&&[...v].reduce((a,d,i)=>{const n=+d*(i%2?2:1);return a+(n>9?n-9:n)},0)%10===0;
async function scan(key,el){
  const box=el.closest('form,main'),field=k=>box.querySelector(`[data-f="${k}"],[name="${k}"]`);
  const d=document.createElement('dialog');d.id='scanner';
  d.innerHTML='<h3>بارکد را جلوی دوربین بگیرید</h3><video autoplay muted playsinline></video><p class="muted">IMEI خودکار ثبت می‌شود. برای دیدن بارکد آن، روی گوشی <bdi>*#06#</bdi> را بگیرید.</p><p class="muted" id="seen">بارکد را ۱۰ تا ۲۰ سانتی‌متر دورتر و بدون انعکاس نور نگه دارید.</p><input type="range" id="zoom" aria-label="زوم" hidden><div id="found"></div><label class="btn alt wide">📸 عکس گرفتن از بارکد<input type="file" id="shot" accept="image/*" capture="environment" hidden></label><div class="actions"><button type="button" class="btn alt" id="torch" hidden>چراغ</button><button type="button" class="btn alt" id="stop">بستن</button></div>';
  document.body.append(d);d.showModal();
  let stream,timer,closed=false;
  const end=()=>{closed=true;clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());d.remove()};
  d.addEventListener('close',end);
  d.querySelector('#stop').onclick=()=>d.close();
  const put=(k,value)=>{const t=field(k);if(t){t.value=value;t.dispatchEvent(new Event('input',{bubbles:true}))}};
  const done=(values)=>{
    values.forEach(([k,v])=>put(k,v));navigator.vibrate?.(120);d.close();
    toast(values.length>1?'هر دو IMEI ثبت شد':'ثبت شد: '+values[0][1]);
  };
  const video=d.querySelector('video'),canvas=document.createElement('canvas'),note=m=>d.querySelector('#seen').textContent=m;
  // the phone's own detector (more barcode types), when the browser has one
  let detector=null;
  const native=async()=>{
    try{
      // leave out retail (EAN/UPC) codes: a phone box has them next to the IMEI
      const have=await BarcodeDetector.getSupportedFormats();
      const formats=['code_128','code_39','itf','qr_code','data_matrix','pdf417'].filter(f=>have.includes(f));
      if(formats.length)detector=new BarcodeDetector({formats});
    }catch(e){}
  };
    // don't hand the first IMEI back again when scanning for the second one
    const skip=key==='imei2'?en(field('imei1')?.value).replace(/\s/g,''):'';
    const imeis=[],serials=new Set();let since=0;
    const read=async source=>{
      let found=[];
      if(detector)try{found=await detector.detect(source)}catch(e){detector=null}
      const codes=[...found,...decode128(source,canvas)].sort((a,b)=>(a.boundingBox?.y||0)-(b.boundingBox?.y||0));
      for(const code of codes){
        const value=code.rawValue.trim().replace(/^(IMEI\d?|S\/?N)\s*[:：]?\s*/i,'');
        // some phones add text or a software version around the number, e.g. 35…/01
        const imei=(value.replace(/[ .-]/g,'').match(/\d+/g)||[]).find(isImei);
        if(imei){
          if(imei!==skip&&!imeis.includes(imei)){imeis.push(imei);since||=Date.now()}
          continue;
        }
        if(key!=='imei2'&&/^(?=.*[A-Za-z])[A-Za-z0-9]{8,20}$/.test(value)&&serials.size<4){
          if(serials.has(value))continue;
          // a serial can't be verified, so it is offered as a button instead
          serials.add(value);
          const b=document.createElement('button');b.type='button';b.className='btn alt wide found';b.dir='ltr';b.textContent='S/N  '+value;
          b.onclick=()=>done([[key,value]]);d.querySelector('#found').append(b);
        }else d.querySelector('#seen').textContent='خوانده شد ولی IMEI نیست: \u2068'+value+'\u2069';
      }
      return codes.length;
    };
    const finish=(wait=true)=>{
      // wait a moment after the first IMEI so a second one in view is caught too
      const both=key==='imei1'&&field('imei2');
      if(!imeis.length||(wait&&both&&imeis.length<2&&Date.now()-since<=800))return false;
      done(both&&imeis.length>1?[['imei1',imeis[0]],['imei2',imeis[1]]]:[[key,imeis[0]]]);
      return true;
    };
    d.querySelector('#shot').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      try{
        const count=await read(await createImageBitmap(file));
        if(!closed&&!finish(false)&&!count)toast('در عکس بارکدی پیدا نشد؛ نزدیک‌تر و واضح‌تر بگیرید');
      }catch(x){toast('عکس خوانده نشد')}
    };
    const tick=async()=>{
      if(closed)return;
      try{await read(video)}catch(x){note('خطای اسکنر: '+x.message)}
      if(!closed&&!finish())timer=setTimeout(tick,200);
    };
  // the photo button keeps working even if the live camera can't be opened
  await native();
  try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}});
    if(closed)return stream.getTracks().forEach(t=>t.stop());
    video.srcObject=stream;await video.play();
    const track=stream.getVideoTracks()[0];
    const can=track.getCapabilities?.()||{},set=o=>track.applyConstraints({advanced:[o]}).catch(()=>{});
    if(can.focusMode?.includes('continuous'))set({focusMode:'continuous'});
    if(can.zoom){
      const z=d.querySelector('#zoom');z.hidden=false;z.min=can.zoom.min;z.max=Math.min(can.zoom.max,6);z.step=can.zoom.step||0.1;
      z.value=Math.min(2,+z.max);set({zoom:+z.value});z.oninput=()=>set({zoom:+z.value});
    }
    if(can.torch){
      const t=d.querySelector('#torch');let on=false;t.hidden=false;
      t.onclick=()=>set({torch:on=!on});
    }
    tick();
  }catch(e){
    if(closed)return;
    video.hidden=true;
    note((e.name==='NotAllowedError'?'اجازه‌ی دوربین داده نشده. از تنظیمات مرورگر اجازه بدهید،':'دوربین زنده باز نشد ('+e.name+')؛')+' یا از دکمه‌ی عکس استفاده کنید.');
  }
}

/* daily sales target */
const target=()=>db.target||(db.target={phones:2});
const phonesOn=day=>db.sales.filter(s=>s.date===day).reduce((a,s)=>a+s.lines.filter(l=>l.cat==='گوشی').length,0);
function targetCard(){
  const goal=target().phones,n=phonesOn(iso()),pct=Math.min(100,Math.round(n/goal*100));
  let streak=n>=goal?1:0;while(phonesOn(addDays(-(streak+(n>=goal?0:1))))>=goal)streak++;
  const days=Array.from({length:7},(_,i)=>addDays(i-6));
  return `<div class="card tap goal" data-a="editTarget"><div class="ring" style="--p:${pct}"><b>${fa(n)}/${fa(goal)}</b></div><div><h3>تارگت فروش امروز</h3><p class="muted">${n>=goal?'🎉 تارگت امروز زده شد':fa(goal-n)+' موبایل دیگر تا تارگت'}${streak>1?' · '+fa(streak)+' روز پشت سر هم':''}</p><div class="dots">${days.map(d=>`<i class="${phonesOn(d)>=goal?'on':''}" title="${jd(d)}"></i>`).join('')}</div></div></div>`;
}
function editTarget(){
  form('تارگت فروش روزانه',[['phones','تعداد موبایل در روز','money',target().phones]],o=>{db.target={phones:num(o.phones)||1};setTimeout(()=>dlg.close(),20)});
}

/* a line a day from classic Persian poetry and proverbs */
const QUOTES=[
['توانا بود هر که دانا بود','فردوسی'],
['نابرده رنج گنج میسر نمی‌شود\nمزد آن گرفت جان برادر که کار کرد','سعدی'],
['به راه بادیه رفتن به از نشستن باطل\nکه گر مراد نیابم به قدر وسع بکوشم','سعدی'],
['دوست دارد یار این آشفتگی\nکوشش بیهوده به از خفتگی','مولوی'],
['آب کم جو تشنگی آور به دست\nتا بجوشد آبت از بالا و پست','مولوی'],
['یوسف گمگشته بازآید به کنعان غم مخور\nکلبهٔ احزان شود روزی گلستان غم مخور','حافظ'],
['صبر و ظفر هر دو دوستان قدیمند\nبر اثر صبر نوبت ظفر آید','حافظ'],
['گویند سنگ لعل شود در مقام صبر\nآری شود ولیک به خون جگر شود','حافظ'],
['تو پای به راه در نه و هیچ مپرس\nخود راه بگویدت که چون باید رفت','عطار'],
['تو نیکی می‌کن و در دجله انداز\nکه ایزد در بیابانت دهد باز','سعدی'],
['چو دخلت نیست خرج آهسته‌تر کن','سعدی'],
['اندک‌اندک خیلی شود و قطره‌قطره سیلی گردد','سعدی'],
['رهرو آن نیست که گه تند و گهی خسته رود\nرهرو آن است که آهسته و پیوسته رود','شعر مشهور'],
['کار نیکو کردن از پر کردن است','ضرب‌المثل'],
['از تو حرکت، از خدا برکت','ضرب‌المثل'],
['مشکلی نیست که آسان نشود\nمرد باید که هراسان نشود','شعر مشهور']];
let quoteShift=0;
function quoteCard(){
  const day=Math.floor(new Date(iso()+'T12:00')/864e5),[t,who]=QUOTES[(day+quoteShift)%QUOTES.length];
  return `<div class="card quote tap" data-a="nextQuote"><span class="muted">✨ انگیزه‌ی امروز</span><p>${esc(t).replace(/\n/g,'<br>')}</p><span class="muted">${who}</span></div>`;
}

/* light / dark / follow the phone */
const THEME='saren-theme',THEMES={auto:'خودکار',light:'روشن',dark:'تیره'};
const darkQuery=matchMedia('(prefers-color-scheme: dark)');
const theme=()=>{try{return localStorage.getItem(THEME)||'auto'}catch(e){return'auto'}};
function paint(){
  const t=theme(),dark=t==='dark'||(t==='auto'&&darkQuery.matches);
  document.documentElement.dataset.theme=dark?'dark':'light';
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark?'#0d1124':'#304FFF';
}
darkQuery.addEventListener?.('change',paint);
function setTheme(t){try{localStorage.setItem(THEME,t)}catch(e){}paint();render()}
function themeCard(){
  return `<div class="card"><h3>ظاهر برنامه</h3><div class="chips">${Object.entries(THEMES).map(([k,v])=>`<button class="chip ${theme()===k?'on':''}" data-a="setTheme" data-id="${k}">${v}</button>`).join('')}</div><p class="muted">نسخه ۱۱</p></div>`;
}

/* AI assistant (free public service, no key). Only totals and stock are sent, never customers */
const AI_URL='https://text.pollinations.ai/openai';
const chat=[];let thinking=false;
function shopFacts(){
  const today=iso(),month=db.sales.filter(s=>jmonth(s.date)===jmonth(today)),stock=db.items.filter(x=>!x.sold);
  const models=group(stock,itemName,()=>1).map(([n,c])=>`${n} (${c} عدد، ${stock.find(x=>itemName(x)===n).price} تومان)`);
  return `تاریخ: ${jd(today)}. تارگت روزانه: ${target().phones} موبایل. موبایل فروخته‌شده امروز: ${phonesOn(today)}. فروش امروز: ${sum(db.sales.filter(s=>s.date===today),total)} تومان. فروش این ماه: ${sum(month,total)} تومان. سود خالص ماه: ${netProfit(jmonth(today))} تومان. طلب از مشتریان: ${sum(db.sales,due)} تومان. موجودی: ${models.join('؛ ')||'خالی'}.`;
}
const ASKS=['برای رسیدن به تارگت امروز چه کار کنم؟','یک کپشن اینستاگرام برای موجودی مغازه بنویس','وضعیت فروش این ماه را تحلیل کن'];
function assistant(){
  return `<div class="chips">${ASKS.map((a,i)=>`<button class="chip" data-a="askQuick" data-id="${i}">${a}</button>`).join('')}</div>
  <div id="chat">${chat.map(m=>`<div class="msg ${m.role}">${esc(m.content).replace(/\n/g,'<br>')}</div>`).join('')||'<p class="empty">سؤالت درباره‌ی فروش، مشتری یا تبلیغ مغازه را بپرس.</p>'}${thinking?'<div class="msg assistant">در حال فکر کردن…</div>':''}</div>
  <form id="ask"><input name="t" placeholder="بنویس…" autocomplete="off"><button class="btn">ارسال</button></form>
  <p class="muted">سرویس رایگان اینترنتی است و ممکن است گاهی در دسترس نباشد. فقط جمع فروش و موجودی انبار فرستاده می‌شود، نه اطلاعات مشتری‌ها. جواب‌ها را خودت بررسی کن.</p>`;
}
async function ask(text){
  if(!text.trim()||thinking)return;
  chat.push({role:'user',content:text.trim()});thinking=true;const show=()=>{if(tab==='ai'){render();$('#chat').lastElementChild?.scrollIntoView({block:'center'})}};show();
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),45000);
  try{
    const res=await fetch(AI_URL,{method:'POST',signal:stop.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'openai',messages:[
      {role:'system',content:'تو دستیار فروش مغازه‌ی موبایل «سارن» در مشهد هستی. کوتاه، کاربردی و فارسی جواب بده. اگر چیزی را نمی‌دانی بگو. اطلاعات مغازه: '+shopFacts()},
      ...chat.slice(-8)]})});
    if(!res.ok)throw new Error(res.status);
    const answer=(await res.json()).choices?.[0]?.message?.content;
    if(!answer)throw new Error('empty');
    chat.push({role:'assistant',content:answer});
  }catch(e){
    chat.push({role:'assistant',content:'جواب نگرفتم. اینترنت را بررسی کن (شاید فیلترشکن لازم باشد) و کمی بعد دوباره بپرس.'});
  }
  clearTimeout(timer);thinking=false;show();
}
function wireAsk(){$('#ask').onsubmit=e=>{e.preventDefault();ask(e.target.t.value)}}

/* feel like a phone app: drag a sheet down to close it, a small buzz on the tab bar */
let pull=null;
addEventListener('touchstart',e=>{const d=e.target.closest?.('dialog');pull=d&&d.scrollTop<=0&&!e.target.closest('canvas,input,select,textarea')?{d,y:e.touches[0].clientY}:null},{passive:true});
addEventListener('touchend',e=>{if(pull&&e.changedTouches[0].clientY-pull.y>110){pull.d===dlg?closeSheet():pull.d.close()}pull=null},{passive:true});
addEventListener('click',e=>{if(e.target.closest?.('nav button'))navigator.vibrate?.(8)},true);

/* views */
let tab='home',q='';
const TABS={home:'داشبورد',customers:'مشتری‌ها',pipeline:'قیف',sales:'فروش',stock:'انبار',tasks:'کارها',check:'تست خرید',ai:'دستیار',supplier:'همکار',expenses:'هزینه‌ها',reports:'گزارش',backup:'تنظیمات'};
const match=s=>en(s).toLowerCase().includes(en(q).toLowerCase());
const searchBox=(p,add,label)=>`<div class="row" style="margin-bottom:10px"><button class="btn" data-a="${add}">+ ${label}</button>${add==='newItem'?'<button class="btn alt" data-a="bulkAdd">افزودن گروهی</button><button class="btn alt" data-a="bulkPrice">قیمت گروهی</button><button class="btn alt" data-a="priceList">لیست قیمت</button><button class="btn alt" data-a="selectStock">انتخاب گروهی</button>':''}</div><input class="search" id="q" placeholder="${p}" value="${esc(q)}">`;
function list(){
  if(tab==='customers')return db.customers.filter(c=>match(c.name+' '+c.phone+' '+c.note)).reverse().map(c=>`<div class="card tap row" data-a="customer" data-id="${c.id}"><span class="who">${avatar(c.name)}<span>${esc(c.name)}<br><span class="muted">${esc(c.phone)}</span></span></span><span>${tags(c)} <span class="tag">${esc(c.source)}</span></span></div>`).join('');
  if(tab==='stock'){
    const card=x=>`<div class="card tap row" data-a="item" data-id="${x.id}"><span>${esc(itemName(x))}<br><span class="muted">${esc(info(x))} <span dir="ltr">${esc(x.imei)}</span></span></span><span>${money(x.price)} ${x.sold?'<span class="tag">فروخته شد</span>':'<span class="tag green">موجود</span>'}</span></div>`;
    const l=db.items.filter(x=>match(x.model+' '+x.imei+' '+x.color+' '+x.cond+' '+x.cat)),sold=l.filter(x=>x.sold);
    return groups(l.filter(x=>!x.sold),itemName).map(([t,g])=>`<h3>${esc(t)} <span class="tag">${fa(g.length)}</span></h3>${g.map(card).join('')}`).join('')+(sold.length?`<details class="group"><summary>فروخته‌شده‌ها <span class="tag">${fa(sold.length)}</span></summary>${sold.map(card).join('')}</details>`:'');
  }
  return db.sales.filter(s=>match(s.no+' '+(cust(s.customer)?.name)+' '+s.lines.map(l=>l.name+' '+l.imei).join(' '))).reverse().map(saleCard).join('');
}
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
function clock(){
  const n=new Date();
  const set=(sel,v)=>document.querySelectorAll(sel).forEach(e=>e.textContent=v);
  set('[data-clock]',n.toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
  const j=jparts(n);
  set('[data-date]',`${n.toLocaleDateString('fa-IR',{weekday:'long'})} ${fa(j.day)} ${MONTHS[j.month-1]} ${j.year.toLocaleString('fa-IR',{useGrouping:false})}`);
  // redraw the dashboard when the day changes
  const day=iso();if(clock.day&&clock.day!==day&&tab==='home')render();clock.day=day;
}
function week(){
  const days=Array.from({length:7},(_,i)=>addDays(i-6));
  const vals=days.map(d=>sum(db.sales.filter(s=>s.date===d),total)),max=Math.max(1,...vals);
  return `<div class="card"><div class="row"><h3>فروش ۷ روز اخیر</h3><span class="muted">${money(sum(vals,v=>v))}</span></div><div class="chart">${days.map((d,i)=>`<div title="${money(vals[i])}"><span><i style="height:${Math.max(3,vals[i]/max*100)}%" class="${vals[i]?'':'zero'}"></i></span><small>${new Date(d+'T12:00').toLocaleDateString('fa-IR',{weekday:'narrow'})}</small></div>`).join('')}</div></div>`;
}
const testsEnding=()=>db.sales.filter(s=>s.lines.some(l=>l.cond==='کارکرده'&&l.cat==='گوشی')).map(s=>({s,end:addDays(30,s.date)})).filter(x=>x.end>=iso()&&x.end<=addDays(5));
function home(){
  const today=iso(),month=db.sales.filter(s=>jmonth(s.date)===jmonth(today));
  const stock=db.items.filter(x=>!x.sold);
  const tasksNow=openTasks().filter(x=>x.f.date<=today);
  const debts=db.sales.filter(s=>due(s)>0&&s.dueDate&&s.dueDate<=today);
  const tests=testsEnding(),open_=db.deals.filter(isOpen);
  const stat=(k,t,v,go)=>`<div class="card stat tap c-${k}" data-a="go" data-id="${go}">${icon(k)}<span class="muted">${t}</span><b>${v}</b></div>`;
  const quick=(a,k,t)=>`<button data-a="${a}">${icon(k)}<span>${t}</span></button>`;
  const block=(t,rows,none)=>`<div class="card"><h3>${t}</h3>${rows||`<p class="muted">${none}</p>`}</div>`;
  const hour=new Date().getHours();
  const stale=(db.sales.length||db.customers.length||db.items.length)&&db.lastBackup!==today;
  return `<div class="hero"><div><p>${hour<5?'شب بخیر':hour<12?'صبح بخیر':hour<17?'روز بخیر':'عصر بخیر'}، امین</p><div class="time" data-clock></div><p data-date></p></div>
  <div><p>فروش امروز</p><b>${money(sum(db.sales.filter(s=>s.date===today),total))}</b><p>${tasksNow.length?fa(tasksNow.length)+' کار منتظر شماست':'کار عقب‌افتاده‌ای ندارید'}</p></div></div>
  <div class="quick">${quick('newSale','sales','فروش جدید')}${quick('newCustomer','customers','مشتری جدید')}${quick('newItem','stock','کالای جدید')}${quick('newDeal','pipeline','فرصت جدید')}</div>
  <button class="card tap row wide-tile" data-a="go" data-id="check">${icon('check')}<span>تست خرید گوشی کارکرده (اندروید و آیفون)</span></button>
  ${targetCard()}${quoteCard()}
  ${stale?'<div class="card row"><span>پشتیبان امروز گرفته نشده</span><button class="btn" data-a="shareBackup">ارسال به تلگرام</button></div>':''}
  <div class="stats">${stat('sales','فروش این ماه',money(sum(month,total)),'sales')}${stat('reports','سود ناخالص ماه',money(sum(month,profit)),'reports')}${stat('tasks','طلب از مشتری‌ها',money(sum(db.sales,due)),'sales')}${stat('expenses','سود خالص ماه',money(netProfit(jmonth(today))),'expenses')}${stat('pipeline','فرصت‌های باز',fa(open_.length),'pipeline')}${stat('stock','موجودی انبار',fa(stock.length)+' کالا','stock')}${stat('backup','سرمایه انبار',money(sum(stock,x=>x.buy)),'stock')}</div>
  <div class="grid2">${week()}
  ${block('کارهای امروز و عقب‌افتاده',tasksNow.map(taskCard).join(''),'کاری برای امروز نیست.')}
  ${block('سررسید بدهی‌ها',debts.map(saleCard).join(''),'سررسید گذشته‌ای نیست.')}
  ${block('مهلت تست رو به پایان (۵ روز)',tests.map(({s,end})=>`<div class="card tap row" data-a="sale" data-id="${s.id}"><span>${esc(cust(s.customer)?.name)} · #${fa(s.no)}</span><span class="tag">${jd(end)}</span></div>`).join(''),'موردی نیست.')}</div>`;
}
/* search everything */
function search(){
  open('<h3>جستجو</h3><input id="gq" placeholder="نام، شماره، مدل، IMEI، شماره فاکتور"><div id="gr"></div>');
  const i=$('#gq');i.focus();
  i.oninput=()=>{
    const t=en(i.value).trim().toLowerCase(),has=v=>en(v).toLowerCase().includes(t);
    const row=(a,id_,title,sub)=>`<div class="card tap" data-a="${a}" data-id="${id_}">${esc(title)}<br><span class="muted">${esc(sub)}</span></div>`;
    const r=!t?[]:[
      ...db.customers.filter(c=>has(c.name+' '+c.phone+' '+c.note)).map(c=>row('customer',c.id,c.name,'مشتری · '+c.phone)),
      ...db.items.filter(x=>has(x.model+' '+x.imei+' '+x.color)).map(x=>row('item',x.id,itemName(x),(x.sold?'فروخته‌شده':'موجود')+' · '+x.imei)),
      ...db.sales.filter(v=>has(v.no+' '+v.lines.map(l=>l.name+' '+l.imei).join(' '))).map(v=>row('sale',v.id,'فاکتور #'+fa(v.no),cust(v.customer)?.name))];
    $('#gr').innerHTML=r.slice(0,30).join('')||(t?'<p class="muted">چیزی پیدا نشد.</p>':'');
  };
}
function render(){
  // slide the page in only when the tab changes
  if(render.tab!==tab){const m=$('#view');m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');render.tab=tab}
  $('#title').textContent=TABS[tab];
  const btn=k=>`<button class="${k===tab?'on':''} ${['home','customers','tasks'].includes(k)?'':'extra'}" style="order:${['home','customers','','tasks'].indexOf(k)+1||9}" data-a="go" data-id="${k}">${icon(k)}<span>${TABS[k]}</span></button>`;
  const inMore=!['home','customers','tasks'].includes(tab);
  $('#nav').innerHTML=Object.keys(TABS).map(btn).join('')+`<button class="fab" style="order:3" data-a="add" aria-label="افزودن">${icon('plus')}</button><button class="more ${inMore?'on':''}" style="order:8" data-a="more">${icon('more')}<span>بیشتر</span></button>`;
  const v=$('#view');
  if(tab==='home')v.innerHTML=home();
  else if(tab==='pipeline')v.innerHTML=board();
  else if(tab==='tasks')v.innerHTML=tasks();
  else if(tab==='reports')v.innerHTML=reports();
  else if(tab==='check'){const c=curCheck();if(c){v.innerHTML=checkForm(c);wireCheck(c)}else v.innerHTML=checkList()}
  else if(tab==='expenses')v.innerHTML=expenses();
  else if(tab==='ai'){v.innerHTML=assistant();wireAsk()}
  else if(tab==='supplier'){
    v.innerHTML=`<div class="row top"><button class="btn" data-a="pasteSupplier">چسباندن لیست جدید</button><button class="btn alt" data-a="priceList" data-id="supplier">ساخت لیست قیمت</button></div><p class="muted">این‌ها جزو انبار و سرمایه‌ی شما نیستند. آخرین به‌روزرسانی: ${jd(db.supplierDate)}</p><input class="search" id="q" placeholder="جستجوی مدل" value="${esc(q)}"><div id="list"></div>`;
    const draw=()=>$('#list').innerHTML=supplierList()||'<p class="empty">لیستی ثبت نشده.</p>';
    draw();$('#q').oninput=e=>{q=e.target.value;draw()};
  }
  else if(tab==='backup')v.innerHTML=themeCard()+`<div class="card"><p>اطلاعات فقط روی همین دستگاه ذخیره می‌شود. مرتب پشتیبان بگیرید و فایل را جای امنی نگه دارید.</p><p class="muted">آخرین پشتیبان: ${jd(db.lastBackup)}</p><div class="actions"><button class="btn" data-a="shareBackup">ارسال پشتیبان به تلگرام</button><button class="btn alt" data-a="export">دانلود پشتیبان</button><button class="btn alt" data-a="csv">خروجی اکسل مشتری‌ها (CSV)</button></div></div><div class="card"><label>بازیابی یا انتقال از دستگاه دیگر<input type="file" id="imp" accept=".json,.txt,application/json,text/plain"></label></div><div class="card"><h3>قفل برنامه</h3><p class="muted">اگر رمز را فراموش کنید باید داده‌ی مرورگر را پاک و از پشتیبان بازیابی کنید.</p><div class="actions"><button class="btn alt" data-a="setPin">${localStorage.getItem(PIN)?'تغییر یا حذف رمز':'تعیین رمز'}</button></div></div>`;
  else{
    const [p,a,l]={customers:['نام یا شماره','newCustomer','مشتری'],stock:['مدل، IMEI، رنگ','newItem','کالا'],sales:['شماره، مشتری، مدل، IMEI','newSale','فروش']}[tab];
    v.innerHTML=searchBox(p,a,l)+'<div id="list"></div>';
    const draw=()=>$('#list').innerHTML=list()||'<p class="muted">موردی پیدا نشد.</p>';
    draw();$('#q').oninput=e=>{q=e.target.value;draw()};
  }
  clock();
}
const actions={
  go:i=>{tab=i;q='';checkId=null;render();scrollTo(0,0)},close:closeSheet,
  newCustomer:()=>editCustomer(),customer:showCustomer,editCustomer:i=>editCustomer(cust(i)),follow:addFollow,
  done:(i,el)=>{
    if(i){const f=cust(i).follow.find(f=>f.id===el.dataset.f);f.done=true;f.doneAt=iso()}
    else finishTask(db.tasks.find(t=>t.id===el.dataset.f));
    const inSheet=dlg.contains(el);
    if(save()){render();toast('انجام شد');if(inSheet&&i)showCustomer(i)}
  },
  newTask:()=>editTask(),editTask:i=>editTask(db.tasks.find(t=>t.id===i)),
  delTask:i=>{if(confirm('این کار حذف شود؟')){db.tasks=db.tasks.filter(t=>t.id!==i);store.del('task:'+i);save();if(dlg.open)dlg.close();render()}},
  add:()=>open(`<h3>افزودن</h3><div class="quick sheet">${[['newSale','sales','فروش'],['newCustomer','customers','مشتری'],['newItem','stock','کالا'],['bulkAdd','stock','گروهی'],['newDeal','pipeline','فرصت'],['newTask','tasks','کار من'],['newExpense','expenses','هزینه'],['go','check','تست خرید']].map(([a,k,t])=>`<button data-a="${a==='go'?'goClose':a}" data-id="${a==='go'?k:''}">${icon(k)}<span>${t}</span></button>`).join('')}</div>`),
  more:()=>open(`<h3>بیشتر</h3><div class="quick sheet">${['ai','check','pipeline','sales','stock','supplier','expenses','reports','backup'].map(k=>`<button data-a="goClose" data-id="${k}">${icon(k)}<span>${TABS[k]}</span></button>`).join('')}</div>`),
  goClose:i=>{dlg.close();actions.go(i)},
  message,copy,sms:i=>location.href=`sms:${cust(i).phone}?body=${encodeURIComponent($('#msg').value)}`,
  telegram:i=>{copy();window.open('https://t.me/+'+intl(cust(i).phone),'_blank','noopener')},
  newDeal:i=>editDeal(null,i),deal:i=>editDeal(db.deals.find(d=>d.id===i)),
  delDeal:i=>{if(confirm('این فرصت حذف شود؟')){db.deals=db.deals.filter(d=>d.id!==i);save();dlg.close();render()}},
  csv:exportCsv,search,editSale,bulkAdd,bulkPrice,
  newItem:()=>editItem(),item:i=>editItem(item(i)),
  delItem:i=>{if(confirm('این کالا حذف شود؟')){db.items=db.items.filter(x=>x.id!==i);save();dlg.close();render()}},
  newSale,sale:showSale,pay,share,export:exportData,
  print:i=>{let p=$('.print');if(!p){p=document.createElement('div');p.className='print';document.body.append(p)}p.innerHTML=invoiceBody(db.sales.find(x=>x.id===i));print()},
  voidSale:i=>{
    const s=db.sales.find(x=>x.id===i);
    if(!confirm('فاکتور حذف شود و کالاها به انبار برگردند؟ دریافتی‌های آن هم پاک می‌شود.'))return;
    s.lines.forEach(l=>{const x=item(l.item);if(x)x.sold=false});
    // a traded-in phone leaves stock again unless it was already resold
    const traded=s.payments.filter(p=>p.trade).map(p=>p.item);
    db.items=db.items.filter(x=>!traded.includes(x.id)||x.sold);
    db.sales=db.sales.filter(x=>x!==s);save();dlg.close();render();
  }
};
Object.assign(actions,{
  shareBackup,selectStock,priceList,setPin,newExpense:()=>editExpense(),expense:i=>editExpense(db.expenses.find(x=>x.id===i)),
  delExpense:i=>{if(confirm('این هزینه حذف شود؟')){db.expenses=db.expenses.filter(x=>x.id!==i);save();dlg.close();render()}},
  pasteSupplier:()=>bulkAdd('supplier'),
  supToStock:i=>{const {id:_,...x}=db.supplier.find(x=>x.id===i);editItem(null,{...x,price:tierPrice(x.buy)})},
  supDel:i=>{if(confirm('از لیست همکار حذف شود؟')){db.supplier=db.supplier.filter(x=>x.id!==i);save();render()}},
  sendText:()=>{const text=$('#msg').value;if(navigator.share)navigator.share({text}).catch(()=>{});else copy()}
});
Object.assign(actions,checkActions,{scan,editTarget,setTheme,nextQuote:()=>{quoteShift++;render()},askQuick:i=>ask(ASKS[i])});
paint();
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(el)actions[el.dataset.a](el.dataset.id,el)});
document.addEventListener('change',e=>{if(e.target.id==='imp'&&e.target.files[0])importData(e.target.files[0])});
document.addEventListener('dragstart',e=>{const c=e.target.closest?.('.deal');if(c)e.dataTransfer.setData('text',c.dataset.id)});
document.addEventListener('dragover',e=>{if(e.target.closest?.('[data-stage]'))e.preventDefault()});
document.addEventListener('drop',e=>{
  const col=e.target.closest?.('[data-stage]');if(!col)return;e.preventDefault();
  const d=db.deals.find(x=>x.id===e.dataTransfer.getData('text'));if(d){d.stage=+col.dataset.stage;save();render()}
});
render();
lock();
setInterval(clock,1000);
if(navigator.storage?.persist)navigator.storage.persist();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
