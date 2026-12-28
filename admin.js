import {createHash,timingSafeEqual} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest()
// The password lives only in the site's settings. Short ones count as unset.
export const ready=()=>(process.env.ADMIN_PASSWORD||'').length>=12
export async function owner(req){
  const given=req.headers.get('authorization')
  if(!given||!ready())return false
  const ok=timingSafeEqual(hash(given),hash('Bearer '+process.env.ADMIN_PASSWORD))
  if(!ok)await new Promise(r=>setTimeout(r,600)) // slow down guessing
  return ok
}
