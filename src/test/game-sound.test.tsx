import {fireEvent,render,screen,cleanup} from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {GameProvider,usePlayer} from '@/components/game-context';
vi.mock('@/lib/api',()=>({api:()=>new Promise(()=>{}),authHeader:()=>'dev',telegramApp:()=>undefined}));
afterEach(cleanup);
function SoundControl(){const {sound,setSound}=usePlayer();return <button onClick={()=>setSound(!sound)}>{sound?'Sound on':'Sound off'}</button>;}
describe('Game sound preference',()=>{
 it('starts enabled and can be disabled and enabled for the shared game controls',()=>{
  render(<GameProvider><SoundControl/></GameProvider>);
  fireEvent.click(screen.getByRole('button',{name:'Sound on'}));
  expect(screen.getByRole('button',{name:'Sound off'})).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Sound off'}));
  expect(screen.getByRole('button',{name:'Sound on'})).toBeVisible();
 });
});
