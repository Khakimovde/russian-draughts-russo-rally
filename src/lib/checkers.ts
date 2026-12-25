export type Side = 'white' | 'black';
export type Piece = { side: Side; king: boolean };
export type Board = (Piece | null)[];
export type Move = { from: number; path: number[]; captures: number[]; king: boolean };
export const other = (side: Side): Side => side === 'white' ? 'black' : 'white';
const dirs = [[-1,-1],[-1,1],[1,-1],[1,1]] as const;
const index = (r: number,c: number) => r >= 0 && r < 8 && c >= 0 && c < 8 ? r*8+c : -1;
export function initialBoard(): Board {
  return Array.from({length:64},(_,i) => (Math.floor(i/8)+i%8)%2 === 1 && (i<24 || i>=40) ? {side:i<24?'black':'white',king:false}:null);
}
function promoted(piece: Piece, cell: number): boolean { return piece.king || (piece.side==='white' ? cell<8 : cell>=56); }
export function legalMoves(board: Board, side: Side): Move[] {
  const captures: Move[] = [];
  function jump(b: Board, from: number, at: number, piece: Piece, path: number[], taken: number[]) {
    let extended = false;
    for (const [dr,dc] of dirs) {
      let r=Math.floor(at/8)+dr,c=at%8+dc, victim=-1;
      while (index(r,c)!==-1) {
        const cell=index(r,c), target=b[cell];
        if (target) {
          if(target.side===side || victim!==-1 || taken.includes(cell)) break;
          victim=cell;
        } else if(victim!==-1) {
          extended=true;
          const next=[...b]; next[at]=null;
          const crowned={...piece,king:promoted(piece,cell)}; next[cell]=crowned;
          jump(next,from,cell,crowned,[...path,cell],[...taken,victim]);
          if(!piece.king) break;
        }
        if(!piece.king && (victim===-1 || Math.abs(r-Math.floor(at/8))>=2)) break;
        r+=dr;c+=dc;
      }
    }
    if(!extended && taken.length) captures.push({from,path,captures:taken,king:piece.king});
  }
  board.forEach((p,i)=> { if(p?.side===side) jump(board,i,i,p,[],[]); });
  if(captures.length) return captures;
  const moves: Move[]=[];
  board.forEach((p,i)=> {
    if(p?.side!==side) return;
    for(const [dr,dc] of dirs) {
      if(!p.king && dr!==(side==='white'?-1:1)) continue;
      let r=Math.floor(i/8)+dr,c=i%8+dc;
      while(index(r,c)!==-1 && !board[index(r,c)]) {
        const cell=index(r,c);moves.push({from:i,path:[cell],captures:[],king:promoted(p,cell)});
        if(!p.king) break; r+=dr;c+=dc;
      }
    }
  });
  return moves;
}
export function applyMove(board: Board, move: Move): Board {
  const piece=board[move.from],last=move.path.at(-1);
  if(!piece || last===undefined) return board;
  const next=[...board];next[move.from]=null;
  move.captures.forEach(i=> {next[i]=null;});next[last]={side:piece.side,king:move.king};return next;
}
export function winner(board: Board, turn: Side): Side | null { return legalMoves(board,turn).length===0 ? other(turn):null; }
function score(board: Board): number { return board.reduce((s,p,i)=>s+(p ? (p.side==='black'?1:-1)*(p.king?300:100)+(p.king?0:(p.side==='black'?Math.floor(i/8):-(7-Math.floor(i/8)))*3):0),0); }
export function computerMove(board: Board, difficulty: string): Move | undefined {
  const depth=difficulty==='hard'?4:difficulty==='easy'?1:3;
  const moves=legalMoves(board,'black');
  if(difficulty==='easy') return moves[Math.floor(Math.random()*moves.length)];
  function search(b: Board,side: Side,d: number,alpha: number,beta: number): number {
    const possible=legalMoves(b,side);
    if(!possible.length) return side==='black'?-10000-d:10000+d;
    if(d===0) return score(b);
    let value=side==='black'?-Infinity:Infinity;
    for(const m of possible) {
      const n=search(applyMove(b,m),other(side),d-1,alpha,beta);
      if(side==='black') {value=Math.max(value,n);alpha=Math.max(alpha,value);} else {value=Math.min(value,n);beta=Math.min(beta,value);}
      if(beta<=alpha) break;
    }
    return value;
  }
  let best=moves[0],value=-Infinity;
  for(const m of moves) {const v=search(applyMove(board,m),'white',depth-1,-Infinity,Infinity);if(v>value){best=m;value=v;}}
  return best;
}
export function spinReady(last: string | null,now=Date.now()): boolean { return last===null || now-new Date(last).getTime()>=86400000; }
