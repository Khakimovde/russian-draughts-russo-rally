import {createFileRoute} from '@tanstack/react-router';
import {WheelScreen} from '@/components/game-ui';
export const Route=createFileRoute('/wheel')({head:()=>({meta:[{title:'Kunlik g‘ildirak | Checkers Gold'},{name:'description',content:'Checkers Gold — Kunlik g‘ildirak. O‘ynang, uring va g‘alaba qozoning.'},{property:'og:title',content:'Kunlik g‘ildirak | Checkers Gold'},{property:'og:description',content:'Klassik o‘yin. Oltin jilo.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:WheelScreen});
