import {createFileRoute} from '@tanstack/react-router';
import {WheelScreen} from '@/components/game-ui';
export const Route=createFileRoute('/wheel')({head:()=>({meta:[{title:'Daily Wheel | Checkers Gold'},{name:'description',content:'Daily Wheel in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'Daily Wheel | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:WheelScreen});
