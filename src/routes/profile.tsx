import {createFileRoute} from '@tanstack/react-router';
import {ProfileScreen} from '@/components/game-ui';
export const Route=createFileRoute('/profile')({head:()=>({meta:[{title:'My Profile | Checkers Gold'},{name:'description',content:'My Profile in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'My Profile | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:ProfileScreen});
