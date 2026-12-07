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
    const ctl=create(gsap,Observer,800);return {ctl,early:observers[0],visible:observers[1],sets,tweens};
  }
  const passed=[];function test(name,fn){fn();passed.push(name);}
  test("lead and safety regions use stable viewport pixel margins",()=>{const f=fixture();equal(f.early.options.rootMargin,"200px 0px 200px 0px","lead");equal(f.visible.options.rootMargin,"-120px 0px -120px 0px","inset");});
  test("one-shot early reveal retains original motion",()=>{const f=fixture(),el={};f.ctl.add(el,{opacity:0,x:-20,y:20});f.early.emit(el,false);equal(f.tweens.length,0,"ignore exit");f.early.emit(el);f.early.emit(el);equal(f.tweens.length,1,"one tween");equal(f.tweens[0].props.duration,.6,"duration");equal(f.tweens[0].props.ease,"none","easing");f.tweens[0].props.onComplete();equal(f.visible.targets.size,0,"unobserve completed");f.visible.emit(el);equal(f.sets.length,1,"no redundant writes");});
  test("fast swipe finalizes active tween without blank content",()=>{const f=fixture(),el={};f.ctl.add(el,{opacity:0,y:20});f.early.emit(el);f.visible.emit(el);equal(f.tweens[0].killed,true,"kill unfinished tween");equal(f.sets.at(-1).props.opacity,1,"visible");equal(f.sets.at(-1).props.y,0,"final y");f.tweens[0].props.onComplete();equal(f.sets.length,2,"no stale callback work");});
  test("fast jump before early callback and reverse scroll",()=>{const f=fixture(),el={},other={};f.ctl.add(el,{opacity:0,y:20});f.ctl.add(other,{opacity:0,y:20});f.visible.emit(el);f.early.emit(el);equal(f.tweens.length,0,"no delayed tween");f.early.emit(other);equal(f.tweens.length,1,"remaining element can reveal");});
  test("cleanup disconnects and kills active work",()=>{const f=fixture(),el={},other={};f.ctl.add(el,{opacity:0});f.ctl.add(other,{opacity:0});f.early.emit(el);f.ctl.dispose();f.ctl.dispose();equal(f.early.disconnected,true,"lead disconnected");equal(f.visible.disconnected,true,"safety disconnected");equal(f.tweens[0].killed,true,"active tween killed");f.early.emit(other);f.visible.emit(other);equal(f.tweens.length,1,"no stale callbacks");});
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
