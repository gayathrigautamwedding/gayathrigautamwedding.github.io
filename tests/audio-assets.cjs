// Verify the delivered audio attenuation and preview metadata without external dependencies.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const original = fs.readFileSync(path.join(root, "assets/wedding-music.mp3"));
const quieter = fs.readFileSync(path.join(root, "assets/wedding-music-quiet-v2.mp3"));
const preview = fs.readFileSync(path.join(root, "assets/social-preview-v3.png"));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const script = fs.readFileSync(path.join(root, "script.js"), "utf8");

assert.equal(quieter.length, original.length, "no audio length change");
const expected = Buffer.from(original);
const gainSteps = 14;
let offset = 0, frames = 0, active = 0;
if (original.subarray(0,3).toString() === "ID3") {
  offset = 10 + ((original[6]&127)<<21) + ((original[7]&127)<<14) + ((original[8]&127)<<7) + (original[9]&127);
  if (original[5]&16) offset += 10;
}
const rates = [44100,48000,32000];
const bitrates = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320,0];
function getBits(bytes, pos, n) {
  let result = 0;
  for (let k=0; k<n; k++) result = (result<<1) | ((bytes[(pos+k)>>3]>>(7-(pos+k)%8))&1);
  return result;
}
function setBits(bytes, pos, n, value) {
  for (let k=0; k<n; k++) {
    const byte = (pos+k)>>3, mask = 1<<(7-(pos+k)%8);
    if (value & (1<<(n-k-1))) bytes[byte] |= mask;
    else bytes[byte] &= ~mask;
  }
}
while (offset < original.length) {
  const b = original;
  assert.equal(b[offset],255,"frame sync");
  assert.equal(b[offset+1]&224,224,"frame sync");
  assert.equal((b[offset+1]>>3)&3,3,"MPEG1");
  assert.equal((b[offset+1]>>1)&3,1,"Layer III");
  assert.equal(b[offset+1]&1,1,"no frame CRC");
  const bitrate = bitrates[b[offset+2]>>4], rate = rates[(b[offset+2]>>2)&3];
  assert.ok(bitrate && rate,"valid frame header");
  const len = Math.floor(144000*bitrate/rate) + ((b[offset+2]>>1)&1);
  assert.ok(offset+len<=b.length,"complete frame");
  const channels = (b[offset+3]>>6)===3 ? 1 : 2;
  let pos = (offset+4)*8+9+(channels===1?5:3)+channels*4;
  for (let g=0;g<2*channels;g++,pos+=59) {
    if (getBits(b,pos,12)===0) continue;
    const gain = getBits(b,pos+21,8);
    assert.ok(gain>=gainSteps,"gain does not underflow");
    setBits(expected,pos+21,8,gain-gainSteps);
    active++;
  }
  frames++;
  offset += len;
}
assert.equal(frames,2634);
assert.equal(active,10530);
assert.ok(expected.equals(quieter),"only expected MP3 gain bits changed");
assert.match(html, /id="background-music" src="assets\/wedding-music-quiet-v2\.mp3"/);
assert.match(script,/const MUSIC_VOLUME = 1;/);
assert.match(script,/const MUSIC_START_SECONDS = 6;/);
assert.match(script,/const FADE_IN_SECONDS = 3;/);
assert.match(script,/const FADE_OUT_SECONDS = 4;/);
assert.equal(preview.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
assert.equal(preview.readUInt32BE(16),1200);
assert.equal(preview.readUInt32BE(20),630);
assert.ok(preview.length<=600000,"preview size budget");
assert.match(html,/property="og:image" content="https:\/\/gayathrigautamwedding\.github\.io\/assets\/social-preview-v3\.png"/);
assert.match(html,/name="twitter:image" content="https:\/\/gayathrigautamwedding\.github\.io\/assets\/social-preview-v3\.png"/);
assert.match(html,/property="og:url" content="https:\/\/gayathrigautamwedding\.github\.io\/"/);
console.log("PASS: 2634 audio frames, 10530 attenuated granules, unchanged music timing, versioned assets and 1200 x 630 PNG");
