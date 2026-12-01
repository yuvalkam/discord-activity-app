const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const subject = new Module('discord-presence');
subject._compile(ts.transpileModule(fs.readFileSync('src/discord-presence.ts','utf8'), {
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}
}).outputText, 'discord-presence.js');
const {DiscordPresence} = subject.exports;
const ids = {focus:'1527710506343731382',kick:'1527710506343731383'};
function setup(config = ids, failLogin = false) {
 const events=[]; let next=0;
 const service=new DiscordPresence(config,()=>{
  const index=next++;
  return {
   login:async ({clientId})=>{events.push([index,'login',clientId]);if(failLogin)throw Error('failed');},
   setActivity:async p=>events.push([index,'publish',p.details]),
   clearActivity:async ()=>events.push([index,'clear']),
   destroy:async ()=>events.push([index,'destroy'])
  };
 });
 return {service,events};
}
test('switching focus -> Kick -> focus clears and destroys each old connection',async()=>{
 const {service,events}=setup();
 await service.publish('focus',{details:'coding'});
 await service.publish('kick',{details:'Streaming on Kick'});
 await service.publish('focus',{details:'reading'});
 assert.deepEqual(events,[
  [0,'login',ids.focus],[0,'publish','coding'],[0,'clear'],[0,'destroy'],
  [1,'login',ids.kick],[1,'publish','Streaming on Kick'],[1,'clear'],[1,'destroy'],
  [2,'login',ids.focus],[2,'publish','reading']
 ]);
 await service.close();
});
test('missing or reused Kick ID fails before clearing a working focus session',async()=>{
 for(const kick of ['',ids.focus]){
  const {service,events}=setup({...ids,kick});
  await service.publish('focus',{details:'coding'});
  await assert.rejects(service.connect('kick'));
  assert.equal(events.length,2);
 }
});
test('Kick cleanup does not clear focus and repeated updates reuse the client',async()=>{
 const {service,events}=setup();
 await service.publish('focus',{details:'coding'});
 await service.clear('kick');
 await service.publish('focus',{details:'reading'});
 assert.equal(events.length,3);
 await service.clear();
 assert.deepEqual(events.at(-1),[0,'clear']);
});
test('failed connection is destroyed and never publishes activity',async()=>{
 const {service,events}=setup(ids,true);
 await assert.rejects(service.publish('kick',{details:'test'}),/Could not connect/);
 assert.deepEqual(events,[[0,'login',ids.kick],[0,'destroy']]);
});
