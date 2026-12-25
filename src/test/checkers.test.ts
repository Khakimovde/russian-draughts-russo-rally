import {describe,it,expect} from 'vitest';
import {initialBoard,legalMoves,applyMove,winner,computerMove,spinReady,type Board} from '../lib/checkers';
const empty=():Board=>Array(64).fill(null);
describe('Russian checkers',()=>{
 it('starts with 12 pieces each and 7 legal moves',()=>{const b=initialBoard();expect(b.filter(p=>p?.side==='white')).toHaveLength(12);expect(b.filter(p=>p?.side==='black')).toHaveLength(12);expect(legalMoves(b,'white')).toHaveLength(7);});
 it('captures backwards and makes captures mandatory',()=>{const b=empty();b[26]={side:'white',king:false};b[35]={side:'black',king:false};b[56]={side:'white',king:false};const m=legalMoves(b,'white');expect(m).toHaveLength(1);expect(m[0]?.path).toEqual([44]);expect(m[0]?.captures).toEqual([35]);});
 it('king moves across an entire diagonal',()=>{const b=empty();b[56]={side:'white',king:true};expect(legalMoves(b,'white').map(m=>m.path[0])).toContain(7);});
 it('king lands anywhere beyond a captured piece',()=>{const b=empty();b[56]={side:'white',king:true};b[35]={side:'black',king:false};expect(legalMoves(b,'white').map(m=>m.path[0])).toEqual([28,21,14,7]);});
 it('completes multiple captures',()=>{const b=empty();b[42]={side:'white',king:false};b[35]={side:'black',king:false};b[21]={side:'black',king:false};const m=legalMoves(b,'white')[0];expect(m?.path).toEqual([28,14]);if(!m)throw Error('Move missing');expect(applyMove(b,m).filter(p=>p?.side==='black')).toHaveLength(0);});
 it('crowns during a capture and continues as a flying king',()=>{const b=empty();b[17]={side:'white',king:false};b[10]={side:'black',king:false};b[21]={side:'black',king:false};const m=legalMoves(b,'white');expect(m.every(x=>x.king)).toBe(true);expect(m.some(x=>x.path.join(',')==='3,30')).toBe(true);});
 it('does not capture the same piece twice',()=>{const b=empty();b[42]={side:'white',king:true};b[35]={side:'black',king:false};expect(legalMoves(b,'white').every(m=>new Set(m.captures).size===m.captures.length)).toBe(true);});
 it('wins when opponent cannot move',()=>{const b=empty();b[0]={side:'white',king:true};expect(winner(b,'black')).toBe('white');});
 it('computer returns a legal move',()=>{const b=initialBoard();expect(legalMoves(b,'black')).toContainEqual(computerMove(b,'medium'));});
 it('daily spin requires 24 hours',()=>{expect(spinReady(null,0)).toBe(true);expect(spinReady(new Date(0).toISOString(),86399999)).toBe(false);expect(spinReady(new Date(0).toISOString(),86400000)).toBe(true);});
});
