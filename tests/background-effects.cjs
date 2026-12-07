// Deterministic tests of actual background effects and countdown helpers.
function runEffectTests(source){
  function extract(a,b){const start=source.indexOf(a),end=source.indexOf(b,start);if(start<0||end<0)throw Error("Missing source block "+a);return source.slice(start,end);}
  function equal(a,b,label){if(a!==b)throw Error(`${label}: expected ${b}, got ${a}`);}
  const scheduler=new Function(extract("function createEffectFrameScheduler(","const effectFrames =")+"\nreturn createEffectFrameScheduler;")();
  const helpers=extract("function traceParticleShape(","let fireworksCanvas");
  const countdown=new Function(extract("function createCountdownController(","if (countdownElement)")+"\nreturn createCountdownController;")();
  const passed=[];function test(name,fn){fn();passed.push(name);}
  function frames(){let id=0;const pending=new Map();const host={requestAnimationFrame(fn){pending.set(++id,fn);return id;},cancelAnimationFrame(i){pending.delete(i);}};return {host,pending,step(timestamp){const list=[...pending.values()];pending.clear();list.forEach(fn=>fn(timestamp));}};}
  test("shared scheduler dispatches both effects with one browser frame",()=>{const f=frames(),s=scheduler(f.host),calls=[];s.request(t=>calls.push("petals:"+t));s.request(t=>calls.push("fireworks:"+t));equal(f.pending.size,1,"one frame");f.step(20);equal(calls.join(","),"petals:20,fireworks:20","shared timestamp");equal(f.pending.size,0,"idle");});
  test("scheduler queues recursive effects for the next frame and cancels independently",()=>{const f=frames(),s=scheduler(f.host),calls=[];const tick=()=>{calls.push("petal");s.request(tick);};s.request(tick);const fireworks=s.request(()=>calls.push("fireworks"));s.cancel(fireworks);f.step(16);equal(calls.join(","),"petal","fireworks canceled");equal(f.pending.size,1,"next frame");f.step(32);equal(calls.length,2,"one update per frame");});
  test("last cancellation removes the pending browser callback",()=>{const f=frames(),s=scheduler(f.host);const id=s.request(()=>{throw Error("Canceled callback ran");});s.cancel(id);equal(f.pending.size,0,"cancel RAF");});
  test("vector cache reuses exact-size paths and fallback traces identical commands",()=>{function path(){return {commands:[],moveTo(...a){this.commands.push(["M",...a]);},bezierCurveTo(...a){this.commands.push(["C",...a]);},quadraticCurveTo(...a){this.commands.push(["Q",...a]);}};}let created=0;const win={Path2D:function(){created++;return path();}};const api=new Function("window",helpers+"\nreturn {fillParticleShape,particleOnScreen};")(win);const fills=[];const ctx=Object.assign(path(),{beginPath(){this.commands=[];},fill(p){fills.push(JSON.stringify((p||this).commands));}});const p={size:12};api.fillParticleShape(ctx,p,"falling-petal");api.fillParticleShape(ctx,p,"falling-petal");equal(created,1,"one vector allocation");win.Path2D=undefined;api.fillParticleShape(ctx,{size:12},"falling-petal");equal(fills[0],fills[2],"same path as fallback");const q={size:10};win.Path2D=function(){return path();};api.fillParticleShape(ctx,q,"firework-petal");win.Path2D=undefined;api.fillParticleShape(ctx,{size:10},"firework-petal");equal(fills[3],fills[4],"fireworks shape parity");});
  test("offscreen culling preserves rotated particle edge visibility",()=>{const api=new Function("window",helpers+"\nreturn particleOnScreen;")({});equal(api({x:-5,y:10,size:12},390,844),true,"edge particle");equal(api({x:100,y:-100,size:12},390,844),false,"offscreen");equal(api({x:390,y:844,size:12},390,844),true,"corner");});
  test("countdown updates only changed fields and pauses offscreen/hidden",()=>{let now=0,hidden=false,id=0,writes=0;const intervals=new Map();const fields=Array.from({length:4},()=>({value:"0",get textContent(){return this.value;},set textContent(v){this.value=v;writes++;}}));const element={querySelector(key){return fields[["days","hours","minutes","seconds"].indexOf(key.slice(11))];},textContent:""};const c=countdown(element,100000,()=>now,{setInterval(fn){intervals.set(++id,fn);return id;},clearInterval(i){intervals.delete(i);}},()=>hidden);c.update();equal(intervals.size,0,"no offscreen timer");c.setVisible(true);equal(intervals.size,1,"one timer");const before=writes;now=1000;[...intervals.values()][0]();equal(writes-before,1,"seconds only");c.setVisible(false);equal(intervals.size,0,"offscreen pause");now=5000;c.setVisible(true);equal(fields[3].value,"35","catch up");hidden=true;c.sync();equal(intervals.size,0,"hidden pause");hidden=false;c.sync();equal(intervals.size,1,"resume");now=100000;[...intervals.values()][0]();equal(element.textContent,"The moment is here!","expiry");equal(intervals.size,0,"stop after expiry");c.sync();equal(intervals.size,0,"no restart");});
  return passed;
}

if (require.main === module) {
  const fs = require('node:fs');
  const path = require('node:path');
  const passed = runEffectTests(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'));
  passed.forEach(name => console.log('PASS: ' + name));
  console.log(passed.length + ' effect tests passed.');
}
module.exports = { runEffectTests };
