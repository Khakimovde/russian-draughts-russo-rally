import {createFileRoute} from '@tanstack/react-router';
import {FriendsScreen} from '@/components/game-ui';
export const Route=createFileRoute('/friends')({head:()=>({meta:[{title:'Invite Friends | Checkers Gold'},{name:'description',content:'Invite Friends in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'Invite Friends | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:FriendsScreen});
