import {useEffect,useState} from 'react';
import {Check,X,Search} from 'lucide-react';
import {api} from '@/lib/api';
import type {AdminOverview,AdminSettings,AdminUser} from '@/lib/game-types';
import {GameButton,GameFrame,fmtNum} from './game-ui';
import {dateText} from '@/lib/wallet';
import {usePlayer} from './game-context';
const numberFields:{key:Exclude<keyof AdminSettings,'channel'|'webapp_url'>;label:string}[]=[
 {key:'som_per_1000_coins',label:'1 000 tanga necha so‘m'},
 {key:'min_withdraw_som',label:'Eng kam yechish (so‘m)'},
 {key:'limit_none',label:'Haftalik limit: Oddiy (so‘m)'},
 {key:'limit_bronze',label:'Haftalik limit: Bronza (so‘m)'},
 {key:'limit_silver',label:'Haftalik limit: Kumush (so‘m)'},
 {key:'limit_gold',label:'Haftalik limit: Oltin (so‘m)'},
 {key:'play_none',label:'Kunlik o‘yin: Oddiy'},
 {key:'play_bronze',label:'Kunlik o‘yin: Bronza'},
 {key:'play_silver',label:'Kunlik o‘yin: Kumush'},
 {key:'play_gold',label:'Kunlik o‘yin: Oltin'},
 {key:'win_reward',label:'G‘alaba mukofoti (tanga)'},
 {key:'referral_bonus',label:'Taklif bonusi (tanga)'},
 {key:'start_coins',label:'Yangi o‘yinchi tangasi'},
];
const vipOptions=[['none','Oddiy'],['bronze','Bronza'],['silver','Kumush'],['gold','Oltin']] as const;
const message=(e:unknown)=>e instanceof Error?e.message:'Xatolik yuz berdi.';
export function AdminScreen(){
 const {info,ready,setNotice,refresh}=usePlayer();const [tab,setTab]=useState<'requests'|'settings'|'users'>('requests'),[data,setData]=useState<AdminOverview|null>(null),[form,setForm]=useState<AdminSettings|null>(null),[q,setQ]=useState(''),[users,setUsers]=useState<AdminUser[]|null>(null),[delta,setDelta]=useState<Record<number,string>>({}),[busy,setBusy]=useState(false);
 const load=()=>api<AdminOverview>('admin_overview').then(d=>{setData(d);setForm(f=>f??d.settings);}).catch(e=>setNotice(message(e)));
 const search=()=>api<{items:AdminUser[]}>('admin_users',{q}).then(d=>setUsers(d.items)).catch(e=>setNotice(message(e)));
 useEffect(()=>{if(ready&&info.is_admin)void load();},[ready,info.is_admin]);
 async function act(run:()=>Promise<unknown>,done?:string){if(busy)return;setBusy(true);try{await run();if(done)setNotice(done);await load();await refresh();}catch(e){setNotice(message(e));}finally{setBusy(false);}}
 if(ready&&!info.is_admin)return <GameFrame screen="admin"><p className="muted centered">Bu bo‘lim faqat admin uchun.</p></GameFrame>;
 return <GameFrame screen="admin"><div className="leader-tabs">{([['requests',`So‘rovlar${data?` (${data.pending.length})`:''}`],['settings','Sozlamalar'],['users','O‘yinchilar']] as const).map(([k,l])=><button key={k} className={tab===k?'active':''} onClick={()=>{setTab(k);if(k==='users'&&!users)void search();}}>{l}</button>)}</div>
 <div className="admin-scroll">
 {tab==='requests'&&(!data?<p className="muted centered">Yuklanmoqda…</p>:<><p className="muted centered">Jami o‘yinchilar: {fmtNum(data.users)}</p>{data.pending.length===0?<p className="muted centered">Kutilayotgan so‘rov yo‘q.</p>:data.pending.map(w=><div className="admin-card" key={w.id}><div><b>{fmtNum(w.som)} so‘m</b><small>{w.name} · ID {w.telegram_id}</small><small>Karta: {w.card.replace(/(\d{4})(?=\d)/g,'$1 ')} · {fmtNum(w.coins)} tanga</small></div><div className="admin-actions"><button aria-label="Tasdiqlash" className="ok" disabled={busy} onClick={()=>void act(()=>api('admin_process',{id:w.id,approve:true}))}><Check/></button><button aria-label="Rad etish" className="no" disabled={busy} onClick={()=>void act(()=>api('admin_process',{id:w.id,approve:false}))}><X/></button></div></div>)}</>)}
 {tab==='settings'&&form&&<>{numberFields.map(f=><label className="field" key={f.key}>{f.label}<input className="name-input" inputMode="numeric" value={form[f.key]} onChange={e=>setForm({...form,[f.key]:Number(e.target.value.replace(/\D/g,'').slice(0,9))||0})}/></label>)}<label className="field">Majburiy kanal (@nom)<input className="name-input" value={form.channel} onChange={e=>setForm({...form,channel:e.target.value.trim()})}/></label><label className="field">Ilova manzili (https://…)<input className="name-input" value={form.webapp_url} onChange={e=>setForm({...form,webapp_url:e.target.value.trim()})}/></label><GameButton tone="green" disabled={busy} onClick={()=>void act(()=>api('admin_settings',{settings:form}),'Sozlamalar saqlandi.')}><Check/> Saqlash</GameButton></>}
 {tab==='users'&&<><div className="admin-search"><input className="name-input" aria-label="Qidirish" placeholder="ID yoki nik" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void search();}}/><button aria-label="Qidirish" onClick={()=>void search()}><Search/></button></div>{users===null?<p className="muted centered">Yuklanmoqda…</p>:users.length===0?<p className="muted centered">O‘yinchi topilmadi.</p>:users.map(u=><div className="admin-card column" key={u.telegram_id}><div><b>{u.name}{u.username?` · @${u.username}`:''}</b><small>ID {u.telegram_id} · {u.phone??'telefon yo‘q'}</small><small>{fmtNum(u.coins)} tanga · {u.wins}/{u.games} g‘alaba</small>{u.vip!=='none'&&u.vip_until&&<small>Daraja {dateText(u.vip_until)} gacha</small>}{u.gift_som!==null&&<small>Yangi yil sovg‘asi: {fmtNum(u.gift_som)} so‘m</small>}</div><div className="admin-row"><select aria-label="VIP daraja" value={u.vip} disabled={busy} onChange={e=>void act(async()=>{await api('admin_user_set',{telegram_id:u.telegram_id,vip:e.target.value});await search();})}>{vipOptions.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select><input className="name-input" aria-label="Tanga qo‘shish yoki ayirish" placeholder="± tanga" inputMode="text" value={delta[u.telegram_id]??''} onChange={e=>setDelta({...delta,[u.telegram_id]:e.target.value.replace(/[^\d-]/g,'').slice(0,10)})}/><button className="ok" aria-label="Tangani saqlash" disabled={busy||!Number(delta[u.telegram_id])} onClick={()=>void act(async()=>{await api('admin_user_set',{telegram_id:u.telegram_id,coins_delta:Number(delta[u.telegram_id])});setDelta({...delta,[u.telegram_id]:''});await search();})}><Check/></button></div></div>)}</>}
 </div></GameFrame>;
}
