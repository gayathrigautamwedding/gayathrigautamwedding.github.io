// Deterministic tests against the actual opening controller in script.js.
function runOpeningTests(source) {
  const start=source.indexOf("let opening = false;");
  const end=source.indexOf("const ivoryZone =",start);
  if(start<0||end<0) throw Error("Opening source block missing");
  const implementation=source.slice(start,end);
  function equal(a,b,label){if(a!==b)throw Error(`${label}: expected ${b}, got ${a}`);}
  function fixture({reduced=false,supported=true,frames=true}={}) {
    const calls=[], jobs=new Map();let now=0,id=0;
    const schedule=(cb,delay)=>{jobs.set(++id,{at:now+delay,cb});return id;};
    const cancel=id=>jobs.delete(id);
    const advance=target=>{while(true){const next=[...jobs].filter(([,j])=>j.at<=target).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!next)break;now=next[1].at;jobs.delete(next[0]);next[1].cb(now);}now=target;};
    function element(hidden=false) {
      const listeners=new Map(),classes=new Set();
      const e={hidden,inert:true,offsetWidth:390,attributes:{},classes,
        classList:{add(...names){names.forEach(n=>classes.add(n));},remove(...names){names.forEach(n=>classes.delete(n));}},
        addEventListener(type,fn){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn);},
        removeEventListener(type,fn){listeners.get(type)?.delete(fn);},
        emit(type,propertyName,target=e){for(const fn of [...(listeners.get(type)||[])])fn({target,propertyName});},
        setAttribute(k,v){e.attributes[k]=v;}, focus(){calls.push("focus");},
        count(type){return listeners.get(type)?.size||0;}};
      return e;
    }
    const cover=element(),flap=element(),invitation=element(true),hero=element(),musicToggle=element(true),openButton=element(),skipButton=element(),focus=element();
    cover.querySelector=()=>flap;invitation.querySelector=()=>hero;
    const window={scrollTo(){calls.push("scrollTop");},setTimeout:schedule,clearTimeout:cancel,
      requestAnimationFrame:cb=>schedule(cb,frames?16:100000),cancelAnimationFrame:cancel};
    const document={documentElement:{style:{}},querySelector:()=>focus};
    const env={window,document,cover,invitation,musicToggle,openButton,skipButton,
      reducedMotionPreference:{matches:reduced},flapSupported:supported,
      positionTimeline:()=>calls.push("timeline"),resizePetalsCanvas:()=>calls.push("resize"),
      ensureVine:()=>calls.push("vine"),startPetals:()=>calls.push("petals"),
      startMusicOnGesture:()=>calls.push("music")};
    const build=new Function(...Object.keys(env),`
      let musicStarted = true, petalsStarted = false, petalsWidth = 390, previousPetalsWidth = 0;
      ${implementation}
      return {openInvitation, finishOpening, setInitialize: fn => { initializeScrollEffects = fn; }};
    `);
    const api=build(...Object.values(env));api.setInitialize(()=>calls.push("scrollEffects"));
    return {api,calls,advance,cover,flap,invitation,hero,musicToggle,document,jobs};
  }
  const tests=[];
  function test(name,fn){fn();tests.push(name);}
  test("normal: preparation before hero and fade; transitions finish once",()=>{
    const f=fixture();f.api.openInvitation();
    equal(f.calls.join(","),"scrollTop,music","gesture work");
    equal(f.invitation.inert,true,"locked during opening");
    equal(f.invitation.classes.has("is-revealing"),true,"reveal initial state");
    f.advance(100);
    equal(f.calls.join(","),"scrollTop,music,timeline,resize,vine,scrollEffects","staged preparation");
    f.advance(950);equal(f.invitation.classes.has("hero-visible"),true,"hero visible");
    equal(f.cover.classes.has("is-away"),false,"cover overlap");
    f.advance(1150);equal(f.cover.classes.has("is-away"),true,"cover fade");
    f.flap.emit("transitionend","transform");equal(f.cover.classes.has("flap-settled"),true,"flap hint released");
    f.advance(2250);f.cover.emit("transitionend","opacity");equal(f.cover.hidden,false,"ignore opacity");
    f.cover.emit("transitionend","transform",f.flap);equal(f.cover.hidden,false,"ignore child event");
    f.cover.emit("transitionend","transform");equal(f.cover.hidden,false,"wait for hero");
    f.advance(2550);f.hero.emit("transitionend","transform");
    equal(f.cover.hidden,true,"cover hidden");equal(f.invitation.inert,false,"unlocked");
    equal(f.musicToggle.hidden,false,"music control");
    equal(f.document.documentElement.style.overflowY,"","scroll restored");
    equal(f.cover.count("transitionend"),0,"listeners cleaned");
    f.advance(4000);equal(f.calls.filter(x=>x==="vine").length,1,"vine once");
    equal(f.calls.filter(x=>x==="focus").length,1,"focus once");
  });
  test("fallback: no transition events and no animation frames",()=>{
    const f=fixture({frames:false});f.api.openInvitation();f.advance(950);
    equal(f.calls.includes("scrollEffects"),true,"synchronous fallback preparation");
    f.advance(2799);equal(f.cover.hidden,false,"fallback not early");
    f.advance(2800);equal(f.cover.hidden,true,"fallback finished");
    equal(f.invitation.inert,false,"fallback unlock");equal(f.jobs.size,0,"no pending work");
  });
  test("skip immediately",()=>{
    const f=fixture();f.api.openInvitation(true);
    equal(f.cover.hidden,true,"skip hides");equal(f.invitation.inert,false,"skip unlocks");
    equal(f.calls.join(","),"scrollTop,music,timeline,resize,vine,scrollEffects,petals,focus","skip order");
  });
  test("skip while opening and repeated taps",()=>{
    const f=fixture();f.api.openInvitation();f.advance(32);f.api.openInvitation();f.api.openInvitation(true);
    f.advance(4000);equal(f.cover.hidden,true,"skip hides");
    for(const name of ["music","timeline","resize","vine","scrollEffects","petals","focus"])equal(f.calls.filter(x=>x===name).length,1,name+" once");
    equal(f.jobs.size,0,"cancel pending jobs");
  });
  test("reduced motion crossfade with transition event",()=>{
    const f=fixture({reduced:true});f.api.openInvitation();
    equal(f.cover.classes.has("is-simple-opening"),true,"simple cover");
    equal(f.invitation.classes.has("hero-visible"),true,"simple hero");
    equal(f.invitation.inert,true,"simple locked");
    f.advance(400);f.cover.emit("transitionend","opacity");
    equal(f.cover.hidden,true,"simple completion");equal(f.invitation.inert,false,"simple unlock");
    f.advance(500);equal(f.calls.filter(x=>x==="focus").length,1,"simple focus once");
  });
  test("unsupported flap uses crossfade fallback",()=>{
    const f=fixture({supported:false});f.api.openInvitation();f.advance(420);
    equal(f.cover.hidden,true,"simple deadline");equal(f.invitation.inert,false,"simple unlock");
    equal(f.calls.filter(x=>x==="vine").length,1,"vine once");
  });
  return tests;
}

if (require.main === module) {
  const fs = require('node:fs');
  const path = require('node:path');
  const tests = runOpeningTests(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'));
  tests.forEach(name => console.log('PASS: ' + name));
  console.log(tests.length + ' opening tests passed.');
}
module.exports = { runOpeningTests };
