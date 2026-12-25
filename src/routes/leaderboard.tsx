import {createFileRoute} from '@tanstack/react-router';
import {LeaderboardScreen} from '@/components/game-ui';
export const Route=createFileRoute('/leaderboard')({head:()=>({meta:[{title:'Leaderboard | Checkers Gold'},{name:'description',content:'Leaderboard in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'Leaderboard | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:LeaderboardScreen});
