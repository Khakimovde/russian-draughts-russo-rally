import {createFileRoute} from '@tanstack/react-router';
import {PlayScreen} from '@/components/game-ui';
export const Route=createFileRoute('/game')({head:()=>({meta:[{title:'Play Russian Checkers | Checkers Gold'},{name:'description',content:'Play Russian Checkers in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'Play Russian Checkers | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:PlayScreen});
