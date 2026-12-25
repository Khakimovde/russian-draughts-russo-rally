import {createFileRoute} from '@tanstack/react-router';
import {VipScreen} from '@/components/game-ui';
export const Route=createFileRoute('/vip')({head:()=>({meta:[{title:'VIP Club | Checkers Gold'},{name:'description',content:'VIP Club in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'VIP Club | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:VipScreen});
