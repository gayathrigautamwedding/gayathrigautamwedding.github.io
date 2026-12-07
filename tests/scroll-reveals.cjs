// Deterministic tests of the actual reveal and timeline controllers.
function runScrollTests(source){
  const a=source.indexOf("function createMobileRevealController("),b=source.indexOf('document.addEventListener("DOMContentLoaded"',a);
  const t1=source.indexOf("let timelineSignature"),t2=source.indexOf('window.addEventListener("resize"',t1);
  if(a<0||b<0||t1<0||t2<0)throw Error("Missing source block");
  const create=new Function(source.slice(a,b)+"\nreturn createMobileRevealController;")();
  function equal(a,b,label){if(a!==b)throw Error(`${label}: expected ${b}, got ${a}`);}
  function fixture(){
    const observers=[],sets=[],tweens=[];
    class Observer {
      constructor(cb,options){this.cb=cb;this.options=options;this.targets=new Set();this.disconnected=false;observers.push(this);}
      observe(el){this.targets.add(el);}
      unobserve(el){this.targets.delete(el);}
      disconnect(){this.disconnected=true;this.targets.clear();}
      emit(el,isIntersecting=true){this.cb([{target:el,isIntersecting}]);}
    }
    const gsap={set(el,props){sets.push({el,props});},to(el,props){const tween={el,props,killed:false,kill(){this.killed=true;}};tweens.push(tween);return tween;}};
    const ctl=create(gsap,Observer);return {ctl,observer:observers[0],observers,sets,tweens};
  }
  const passed=[];function test(name,fn){fn();passed.push(name);}
  test("one shared observer starts inside the original viewport boundary",()=>{const f=fixture();equal(f.observers.length,1,"one observer");equal(f.observer.options.rootMargin,"0px 0px -10% 0px","original trigger");});
  test("offscreen items stay hidden until intersecting",()=>{const f=fixture(),el={};f.ctl.add(el,{opacity:0,x:-20,y:20});equal(f.sets[0].props.opacity,0,"initial opacity");equal(f.tweens.length,0,"no premature tween");f.observer.emit(el,false);equal(f.tweens.length,0,"ignore nonintersection");f.observer.emit(el);equal(f.tweens.length,1,"start on entry");equal(f.tweens[0].props.duration,.6,"original duration");equal(f.tweens[0].props.ease,"none","original easing");equal(f.tweens[0].props.opacity,1,"fade target");});
  test("fast swipe never snaps or kills an active reveal",()=>{const f=fixture(),el={};f.ctl.add(el,{opacity:0,y:20});f.observer.emit(el);f.observer.emit(el,false);f.observer.emit(el);equal(f.tweens.length,1,"one tween");equal(f.tweens[0].killed,false,"preserve full animation");equal(f.sets.length,1,"no instant completion write");f.tweens[0].props.onComplete();equal(f.observer.targets.size,0,"unobserve");f.observer.emit(el);equal(f.tweens.length,1,"never replay completed reveal");});
  test("jump and reverse scrolling reveal newly intersecting items independently",()=>{const f=fixture(),el={},other={};f.ctl.add(el,{opacity:0,y:20});f.ctl.add(other,{opacity:0,y:20});f.observer.emit(other);equal(f.tweens.length,1,"only entered item");equal(f.tweens[0].el,other,"correct item");f.observer.emit(el);equal(f.tweens.length,2,"previous item on reverse scroll");});
  test("cleanup disconnects and cancels active work",()=>{const f=fixture(),el={},other={};f.ctl.add(el,{opacity:0});f.ctl.add(other,{opacity:0});f.observer.emit(el);f.ctl.dispose();f.ctl.dispose();equal(f.observer.disconnected,true,"observer disconnected");equal(f.tweens[0].killed,true,"active tween killed");f.observer.emit(other);equal(f.tweens.length,1,"ignore stale callback");});
  test("timeline layout reads are batched and stable geometry skips writes",()=>{
    let hidden=false;let reads=0,writes=0,refresh=0;const order=[],frames=[];
    const style=()=>new Proxy({}, {set(o,k,v){writes++;order.push("write");o[k]=v;return true;}});
    const offsets=[10,100,200];const cards=offsets.map((_,i)=>({get offsetTop(){reads++;order.push("read");return offsets[i];}}));
    const window={innerWidth:390,requestAnimationFrame(cb){frames.push(cb);return frames.length;},ScrollTrigger:{refresh(){refresh++;}}};
    const eventsList={closest(){return hidden?{}:null;}},line={style:style(),setAttribute(){writes++;order.push("write");},querySelector(){return {setAttribute(){writes++;order.push("write");}};}},dots=cards.map(()=>({style:style()}));
    const api=new Function("window","eventsList","eventCards","timelineLine","timelineDots",source.slice(t1,t2)+"\nreturn {positionTimeline,requestScrollLayout};")(window,eventsList,cards,line,dots);
    api.positionTimeline();equal(order.slice(0,3).join(","),"read,read,read","all reads before writes");const before=writes;api.positionTimeline();equal(writes,before,"stable geometry");offsets[1]=120;api.requestScrollLayout();api.requestScrollLayout(true);api.requestScrollLayout(true);equal(frames.length,1,"single frame");frames.shift()();equal(refresh,1,"single refresh");equal(dots[1].style.top,"138px","dot follows expanded card");hidden=true;api.requestScrollLayout(true);equal(frames.length,0,"hidden page ignored");
  });
  return passed;
}

if (require.main === module) {
  const fs = require('node:fs');
  const path = require('node:path');
  const passed = runScrollTests(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'));
  passed.forEach(name => console.log('PASS: ' + name));
  console.log(passed.length + ' scroll tests passed.');
}
module.exports = { runScrollTests };
