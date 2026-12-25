import {createFileRoute} from '@tanstack/react-router';
import {WalletScreen} from '@/components/game-ui';
export const Route=createFileRoute('/wallet')({head:()=>({meta:[{title:'My Wallet | Checkers Gold'},{name:'description',content:'My Wallet in Checkers Gold. Play, capture and conquer.'},{property:'og:title',content:'My Wallet | Checkers Gold'},{property:'og:description',content:'The classic game. A golden twist.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:WalletScreen});
