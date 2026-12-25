import {createFileRoute} from '@tanstack/react-router';
import {WalletScreen} from '@/components/game-ui';
export const Route=createFileRoute('/wallet')({head:()=>({meta:[{title:'Mening hamyonim | Checkers Gold'},{name:'description',content:'Checkers Gold — Mening hamyonim. O‘ynang, uring va g‘alaba qozoning.'},{property:'og:title',content:'Mening hamyonim | Checkers Gold'},{property:'og:description',content:'Klassik o‘yin. Oltin jilo.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:WalletScreen});
