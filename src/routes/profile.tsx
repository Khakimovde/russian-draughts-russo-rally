import {createFileRoute} from '@tanstack/react-router';
import {ProfileScreen} from '@/components/game-ui';
export const Route=createFileRoute('/profile')({head:()=>({meta:[{title:'Mening profilim | Checkers Gold'},{name:'description',content:'Checkers Gold — Mening profilim. O‘ynang, uring va g‘alaba qozoning.'},{property:'og:title',content:'Mening profilim | Checkers Gold'},{property:'og:description',content:'Klassik o‘yin. Oltin jilo.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:ProfileScreen});
