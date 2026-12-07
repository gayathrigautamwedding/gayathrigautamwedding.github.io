// Deterministic tests of actual vine geometry/rendering helpers.
function runVineTests(source) {
  function equal(a,b,label){if(a!==b)throw Error(`${label}: expected ${b}, got ${a}`);}
  function extract(start,end){const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0)throw Error("Missing source block "+start);return source.slice(a,b);}
  const progress=extract("function setVineLeaf(","function queueVineProgress(");
  const gap=extract("function getCountdownGapBounds(","function rebuildVine(");
  const keepouts=extract("function getVineKeepouts(","function vinePointAtLength(");
  const passed=[];function test(name,fn){fn();passed.push(name);}
  function fixture(){
    let writes=0;
    function part(){return {style:new Proxy({}, {set(o,k,v){writes++;o[k]=v;return true;}}),attrs:{},setAttribute(k,v){writes++;this.attrs[k]=v;}};}
    const nodes=Array.from({length:150},(_,i)=>({x:i,y:i,angle:30,tendrilAngle:-40,scale:1.2,at:(i+1)/151,leaf:part(),tendril:i%3===0?part():null}));
    const geometry={nodes,progress:-1,length:8000,stemLength:8045,stem:part()};
    const api=new Function("vineGeometry",progress+"\nreturn {setVineLeaf,applyVineProgress,vineLowerBound};")(geometry);
    nodes.forEach(n=>api.setVineLeaf(n,0));
    return {geometry,api,writes:()=>writes};
  }
  test("forward and reverse progression matches full reference calculation",()=>{
    const f=fixture();const {geometry:g,api}=f;
    const samples=[0,.00001,.01,.08,.2,.5,.73,.99,.99995,1,.99995,.95,.6,.05,.00005,0,1,0];
    for(const p of samples){api.applyVineProgress(p);const effective=g.progress;for(const n of g.nodes){const expected=Math.max(0,Math.min(1,(effective-n.at)/Math.min(.012,24/g.length)));equal(n.growth,expected,"leaf growth");equal(n.leaf.style.opacity,String(.3*expected),"leaf opacity");if(n.tendril)equal(n.tendril.style.opacity,String(.42*expected),"tendril opacity");}}
  });
  test("endpoint progress is never skipped by epsilon",()=>{const f=fixture();f.api.applyVineProgress(.99995);f.api.applyVineProgress(1);equal(f.geometry.stem.style.strokeDasharray,"none","full stem");f.api.applyVineProgress(.00005);f.api.applyVineProgress(0);equal(f.geometry.stem.style.strokeDasharray,"0 8045","empty stem");});
  test("unchanged leaf and stable progress skip SVG writes",()=>{const f=fixture();f.api.applyVineProgress(.5);const before=f.writes();f.api.applyVineProgress(.5);f.api.setVineLeaf(f.geometry.nodes[0],1);equal(f.writes(),before,"no redundant writes");f.api.applyVineProgress(.5002);if(f.writes()-before>5)throw Error("Unexpected stable-leaf writes");});
  test("binary search and large jumps retain all crossed leaves",()=>{const f=fixture();const {nodes}=f.geometry;equal(f.api.vineLowerBound(nodes,0),0,"lower edge");equal(f.api.vineLowerBound(nodes,1),150,"upper edge");equal(f.api.vineLowerBound(nodes,nodes[42].at),42,"exact position");f.api.applyVineProgress(1);equal(nodes.every(n=>n.growth===1),true,"all grown");f.api.applyVineProgress(0);equal(nodes.every(n=>n.growth===0),true,"all reset");});
  test("countdown gap covers eyebrow, heading and complete timer using stable layout offsets",()=>{
    const zone={};const section={offsetTop:700,offsetParent:zone};const items={
      ".eyebrow":{offsetTop:96,offsetHeight:20,offsetParent:section},
      "h2":{offsetTop:130,offsetHeight:45,offsetParent:section},
      ".countdown":{offsetTop:215,offsetHeight:72,offsetParent:section}
    };section.querySelector=key=>items[key];
    const api=new Function(gap+"\nreturn getCountdownGapBounds;")();
    const result=api(section,zone,1200);equal(result.top,784,"before eyebrow");equal(result.bottom,999,"after full timer");
    items[".countdown"].offsetHeight=100;equal(api(section,zone,1005).bottom,1005,"clamped bottom");
  });
  test("countdown clip allows only the regions above and below text",()=>{
    function element(type){return {type,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v;},append(n){this.children.push(n);}};}
    const document={createElementNS(ns,type){return element(type);}};const fn=new Function("document","svgNamespace",gap+"\nreturn createVineCountdownClip;")(document,"svg");
    const c=fn(390,1000,400,600);equal(c.type,"clipPath","clip shape");equal(c.attrs.clipPathUnits,"userSpaceOnUse","coordinates");equal(c.children.length,2,"two allowed rectangles");
    equal(c.children[0].attrs.y,"0","upper start");equal(c.children[0].attrs.height,"400","upper end");equal(c.children[1].attrs.y,"600","lower start");equal(c.children[1].attrs.height,"400","lower end");equal(c.children.every(n=>n.attrs.width==="390"),true,"full width");
  });
  test("keepout translation cache preserves bounds and reads shared ancestors once",()=>{const zone={},parent={parentElement:zone,transform:"5,7"},el1={parentElement:parent,transform:"2,3"},el2={parentElement:parent,transform:"none"};let reads=0;for(const el of [el1,el2]){el.textContent="text";el.closest=()=>null;el.matches=()=>false;el.rect={left:100,right:150,top:200,bottom:220};}zone.querySelectorAll=()=>[el1,el2];const document={createRange(){let node;return {selectNodeContents(n){node=n;},getBoundingClientRect(){return node.rect;}};}};const window={getComputedStyle(n){reads++;return {transform:n.transform};},DOMMatrixReadOnly:class{constructor(v){[this.m41,this.m42]=v.split(",").map(Number);}}};const fn=new Function("ivoryZone","window","document",keepouts+"\nreturn getVineKeepouts;")(zone,window,document);const result=fn({left:10,top:20});equal(result[0].left,69,"left with combined shift");equal(result[0].top,156,"top with combined shift");equal(result[1].left,71,"second left");equal(reads,3,"shared ancestor once");});
  return passed;
}

if (require.main === module) {
  const fs = require('node:fs');
  const path = require('node:path');
  const passed = runVineTests(fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8'));
  passed.forEach(name => console.log('PASS: ' + name));
  console.log(passed.length + ' vine tests passed.');
}
module.exports = { runVineTests };
