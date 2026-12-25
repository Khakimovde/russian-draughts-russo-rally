import {createFileRoute} from '@tanstack/react-router';
import {VipScreen} from '@/components/game-ui';
export const Route=createFileRoute('/vip')({head:()=>({meta:[{title:'VIP klub | Checkers Gold'},{name:'description',content:'Checkers Gold — VIP klub. O‘ynang, uring va g‘alaba qozoning.'},{property:'og:title',content:'VIP klub | Checkers Gold'},{property:'og:description',content:'Klassik o‘yin. Oltin jilo.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:VipScreen});
