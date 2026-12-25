import {createFileRoute} from '@tanstack/react-router';
import {HomeScreen} from '@/components/game-ui';
export const Route=createFileRoute('/')({head:()=>({meta:[{title:'Checkers Gold — Your next great move'},{name:'description',content:'Play Russian checkers in a colorful kingdom. Challenge the computer, capture gold and spin for daily rewards.'},{property:'og:title',content:'Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:HomeScreen});
