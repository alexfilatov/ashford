// Horizontal distances in model metres, independent of camera position.
export const RANGE=12
export function volume(distance){
  const t=Math.max(0,Math.min(1,(RANGE-distance)/(RANGE-3)))
  return t*t*(3-2*t)
}
