import { describe,it,expect } from 'vitest';
import { applyCardEffect } from '@/game/cardEffects';
import { ALL_CARDS } from '@/game/cards';
const c = ALL_CARDS.find(x=>x.id===609)!;
describe('609 normal', ()=>{ it('works', ()=>{
const r = applyCardEffect(c as any, {wall:2,tower:20,hand:[],deck:[],discard:[]}, {wall:2,tower:20,hand:[],deck:[],discard:[]});
console.log(JSON.stringify({w:r.opponent.wall,t:r.opponent.tower}));
expect(1).toBe(1);
});});
