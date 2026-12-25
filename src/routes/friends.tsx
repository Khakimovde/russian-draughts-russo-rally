import {createFileRoute} from '@tanstack/react-router';
import {FriendsScreen} from '@/components/game-ui';
export const Route=createFileRoute('/friends')({head:()=>({meta:[{title:'Do‘stlarni taklif qilish | Checkers Gold'},{name:'description',content:'Checkers Gold — Do‘stlarni taklif qilish. O‘ynang, uring va g‘alaba qozoning.'},{property:'og:title',content:'Do‘stlarni taklif qilish | Checkers Gold'},{property:'og:description',content:'Klassik o‘yin. Oltin jilo.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:FriendsScreen});
