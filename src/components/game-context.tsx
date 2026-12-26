import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from 'react';
import {api,authHeader,telegramApp} from '@/lib/api';
import type {Info,MeResponse,Player} from '@/lib/game-types';
const defaults:Player={telegram_id:0,name:'O‘yinchi',username:null,photo_url:null,coins:0,wins:0,games:0,difficulty:'medium',last_spin:null,vip:'none',vip_until:null};
const defaultInfo:Info={som_per_1000_coins:0,win_reward:100,referral_bonus:0,min_withdraw_som:0,limits:{none:0,bronze:0,silver:0,gold:0},week_used:0,play_limits:{none:0,bronze:0,silver:0,gold:0},plays_today:0,referrals:0,is_admin:false,registered:true};
// 'outside' = opened outside Telegram; 'unregistered' = phone/channel steps in the bot are not finished.
type Gate='outside'|'unregistered'|null;
type Value={player:Player;info:Info;ready:boolean;gate:Gate;sound:boolean;setSound:(s:boolean)=>void;notice:string;setNotice:(s:string)=>void;refresh:()=>Promise<void>};
const Context=createContext<Value>({player:defaults,info:defaultInfo,ready:false,gate:null,sound:true,setSound:()=>{},notice:'',setNotice:()=>{},refresh:async()=>{}});
export const usePlayer=()=>useContext(Context);
export function GameProvider({children}:{children:ReactNode}) {
 const [player,setPlayer]=useState(defaults),[info,setInfo]=useState(defaultInfo),[ready,setReady]=useState(false),[gate,setGate]=useState<Gate>(null),[notice,setNotice]=useState(''),[sound,setSound]=useState(true);
 const refresh=useCallback(async()=>{const data=await api<MeResponse>('me');setPlayer(data.player);setInfo(data.info);setGate(data.info.registered?null:'unregistered');setReady(data.info.registered);},[]);
 useEffect(()=>{const app=telegramApp();try{app?.ready?.();app?.expand?.();}catch{}if(!authHeader()){setGate('outside');return;}refresh().catch((e:unknown)=>setNotice(e instanceof Error?e.message:'Natijalaringizga ulanib bo‘lmadi. Qayta urinib ko‘ring.'));},[refresh]);
 return <Context.Provider value={{player,info,ready,gate,sound,setSound,notice,setNotice,refresh}}>{children}</Context.Provider>;
}
