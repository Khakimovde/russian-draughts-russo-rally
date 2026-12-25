import {createFileRoute} from '@tanstack/react-router';
import {PlayScreen} from '@/components/game-ui';
export const Route=createFileRoute('/game')({head:()=>({meta:[{title:'Rus shashkasini o‘ynash | Checkers Gold'},{name:'description',content:'Checkers Gold — Rus shashkasini o‘ynash. O‘ynang, uring va g‘alaba qozoning.'},{property:'og:title',content:'Rus shashkasini o‘ynash | Checkers Gold'},{property:'og:description',content:'Klassik o‘yin. Oltin jilo.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:PlayScreen});
