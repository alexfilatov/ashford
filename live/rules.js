export const GESTURES=['wave','point','cheer']
const SITE=/^https:\/\/([\w-]+--)?ashford-together\.netlify\.app$|^https:\/\/(www\.)?ashfordtogether\.co\.uk$|^http:\/\/(localhost|127\.0\.0\.1):\d+$/
export const allowed=origin=>SITE.test(origin||'')

// Names float over characters that children may see, so unsuitable ones are refused.
const BLOCKED=['fuck','fuk','shit','cunt','bitch','wank','twat','bastard','whore','slut','penis','vagina','dick','cock','pussy','porn','rape','rapist','pedo','paedo','nonce','nazi','hitler','nigger','nigga','faggot','retard','spastic','paki','kike','tranny','chink','admin','moderator','council','police']
const plain=s=>s.normalize('NFKD').toLowerCase().replace(/[013457@$!]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t','@':'a',$:'s','!':'i'}[c])).replace(/[^a-z]/g,'')
const single=s=>s.replace(/(.)\1+/g,'$1')
// A tidy name, or nothing when it cannot be used.
export function cleanName(value){
  if(typeof value!=='string')return
  const name=value.normalize('NFC').replace(/[^\p{Script=Latin}\p{M}\d '\-.]/gu,'').replace(/\s+/g,' ').trim().slice(0,20)
  const letters=plain(value)
  if(!/[\p{L}\d]/u.test(name)||/www|https?|\.\w{2}/i.test(name))return
  if(BLOCKED.some(w=>letters.includes(w)||single(letters).includes(single(w))))return
  return name
}
// x, z, facing, pace and height of a jump. Anything outside the mapped kilometre is refused.
export function cleanPlace(value){
  if(!Array.isArray(value)||value.length!==5||!value.every(Number.isFinite))return
  const [x,z,facing,pace,air]=value
  if(Math.hypot(x+85.25,z+17.96)>1001||Math.abs(facing)>3.2||pace<0||pace>8||air<0||air>2)return
  return value.map(v=>+v.toFixed(2))
}
