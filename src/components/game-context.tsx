import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from 'react';
import {supabase} from '@/integrations/supabase/client';
import type {Database} from '@/integrations/supabase/types';
type Player=Database['public']['Tables']['game_players']['Row'];
const defaults:Player={user_id:'',name:'Senzu',coins:12450,wins:0,games:0,difficulty:'medium',last_spin:null,vip:'none'};
const Context=createContext<{player:Player;ready:boolean;sound:boolean;setSound:(s:boolean)=>void;notice:string;setNotice:(s:string)=>void;save:(p:Partial<Player>)=>Promise<void>;refresh:()=>Promise<void>}>({player:defaults,ready:false,sound:true,setSound:()=>{},notice:'',setNotice:()=>{},save:async()=>{},refresh:async()=>{}});
export const usePlayer=()=>useContext(Context);
export function GameProvider({children}:{children:ReactNode}) {
 const [player,setPlayer]=useState(defaults),[ready,setReady]=useState(false),[notice,setNotice]=useState(''),[sound,setSound]=useState(true);
 const refresh=useCallback(async()=>{const {data:{session}}=await supabase.auth.getSession();if(!session)return;const {data,error}=await supabase.from('game_players').select('*').eq('user_id',session.user.id).single();if(error)throw error;if(data)setPlayer(data);},[]);
 useEffect(()=>{let active=true;async function init(){try{let {data:{session}}=await supabase.auth.getSession();if(!session){const result=await supabase.auth.signInAnonymously();if(result.error)throw result.error;session=result.data.session;}if(!session)throw Error('Session missing');const {error}=await supabase.from('game_players').upsert({user_id:session.user.id},{onConflict:'user_id',ignoreDuplicates:true});if(error)throw error;await refresh();if(active)setReady(true);}catch{if(active)setNotice('Progress could not connect. Please reload to retry.');}}void init();return()=>{active=false;};},[refresh]);
 async function save(p:Partial<Player>){if(!player.user_id){setNotice('Please wait for your player to connect.');return;}const {error}=await supabase.from('game_players').update(p).eq('user_id',player.user_id);if(error){setNotice('Could not save. Please try again.');return;}setPlayer(v=>({...v,...p}));}
 return <Context.Provider value={{player,ready,sound,setSound,notice,setNotice,save,refresh}}>{children}</Context.Provider>;
}
