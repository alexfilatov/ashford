import { paints, lettering, trim } from './frontage-style.js'

const green = paints['Bottle green'], blue = paints['Ink blue']
const ink = '#172e30', oak = '#a8693e', cream = lettering
const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('')
const rect = (x,y,w,h,c,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`
const path = (d,c) => `<path d="${d}" fill="${c}"/>`
const label = (s,x,y,size,style='') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Georgia,serif" font-size="${size}" fill="${cream}" style="${style}">${s.replaceAll('&','&amp;')}</text>`
const at = (x,y,content) => `<g transform="translate(${x} ${y})">${content}</g>`

function upstairs(type) {
  const modern = type === 'optics', ornate = type === 'books'
  const wall = ornate ? '#a95e47' : modern ? '#c9bdaa' : '#e1c59e'
  return rect(0,0,360,120,wall) +
    (modern ? '' : repeat(15, i => rect(0,i*8,360,1,'#fff5dc44') +
      repeat(17,j => rect(j*22+(i%2)*11,i*8,1,8,'#fff5dc44')))) +
    repeat(modern ? 5 : 3, i => {
      const x = modern ? 12+i*68 : 28+i*120
      const frame = modern ? blue : cream
      return rect(x,13,64,86,frame) + rect(x+4,17,56,78,'#50616a') +
        path(`M${x+4} 17h56v12l-56 38Z`,'#778692') +
        (modern ? rect(x,36,64,3,frame) :
          rect(x,54,64,4,frame) + rect(x+30,15,3,82,frame) +
          rect(x-6,98,76,5,cream) + rect(x-5,103,74,4,'#0002') +
          (ornate ? path(`M${x-6} 13l5 -12h66l5 12Z`,cream) :
            rect(x,34,64,2,frame)+rect(x,75,64,2,frame)))
    })
}

function display(type, right) {
  if (type === 'bakery') return repeat(2,j => at(0,59+j*25,
    rect(0,16,112,4,oak) + repeat(4,i => at(3+i*27,0,
      rect(0,3,24,13,j ? '#bf6b2e' : '#dd9848',7) +
      path('M5 4l3 6 1-6h4l3 6 1-6Z','#ffda89')))))
  if (type === 'books') return repeat(3,j => at(0,30+j*27,
    rect(0,22,112,4,oak) + repeat(18,i => {
      const h = 12+(i*7+3*j)%11
      return rect(i*6,22-h,5,h,[oak,cream,green,'#954841',blue][(i+j)%5]) +
        rect(i*6,25-h,5,1,trim)
    })))
  if (type === 'optics') return at(90,52,
    rect(-30,25,102,3,oak)+rect(0,8,42,3,ink)+
    repeat(2,i => rect(i*25,5,20,14,ink,6)+rect(i*25+2,7,16,10,'#fae2bf',4)))
  if (type === 'before') return repeat(4,j => rect(0,21+j*27,104,3,oak) +
    repeat(10,i => rect(i*10,6+j*27,7,15,i%2 ? cream : trim,2))) +
    rect(42,80,18,22,'#c99175') + repeat(9,i => rect(30+(i*17)%35,62+i%4*4,12,12,'#efb0aa',6))
  return rect(4,99,104,19,oak) + (right ?
    repeat(4,i => at(10+i*24,65,rect(0,0,20,34,'#fff7e4',4)+
      rect(1,7+i*2,18,25-i*2,[oak,trim,'#7d7135','#9e4c27'][i],3)+
      rect(1,-2,18,4,ink)+rect(5,14,10,8,cream))) :
    repeat(3,i => at(6+i*34, i===1 ? 55 : 72,
      rect(0,20,32,27,'#ead3ac')+repeat(2,j => at(3+14*j,0,
        rect(0,0,12,20,green,3)+rect(1,-2,10,4,trim)+rect(0,6,12,9,cream)))) ))
}

function elevation(type) {
  const before = type === 'before', modern = type === 'optics', books = type === 'books'
  const close = before || type === 'health'
  const paint = before || modern ? blue : type === 'bakery' ? paints.Oxblood : green
  const name = books ? 'THE READING ROOM' : modern ? 'focus optics' : close ? 'Holland & Barrett' : 'Flour & Field'
  const glass = `url(#glass-${type})`
  const d = modern ? 252 : 132
  const windows = before ? [12,128,244] : modern ? [12] : [12,236]
  let drawing = (close ? rect(0,110,360,12,'#d6bfa0') : upstairs(type)) +
    rect(0,119,360,206,paint) + rect(0,325,360,5,'#bfb19a')
  drawing += windows.map((x,i) => {
    const w = modern ? 232 : before ? 104 : 112
    const y = before ? 182 : 163
    return rect(x,y,w,301-y,glass) + (before ? '' :
      rect(x+w/2,y,1,19,ink) + path(`M${x+w/2-10} 187l7 -9h7l7 9Z`,oak)+
      rect(x+w/2-6,187,13,3,cream,2)) +
      at(x,y+(before ? 7 : 16),display(type,i)) +
      path(`M${x} ${y}h${w*.8}l-${w*.8} 88Z`,'#ffffff21') +
      rect(x,302,w,2,ink) + rect(x+3,307,w-6,14,'#ffffff30') + rect(x+4,308,w-8,12,paint)
  }).join('')
  if (!before) drawing += at(d,163,
    rect(0,0,96,162,ink) + path('M0 0l13 12v138L0 162ZM96 0L83 12v138l13 12Z','#55625b') +
    path('M0 162l13 -12h70l13 12Z','#e0cdb0') +
    rect(13,12,70,138,paint) + rect(18,16,60,24,glass) +
    rect(18,44,60,95,'#49392e') + path('M18 139l16 -28h28l16 28Z','#967051') +
    rect(24,50,47,55,'#77563d') + rect(37,50,19,46,'#b4895d') +
    rect(43,72,12,14,cream) + rect(67,76,4,26,trim,2)+rect(13,148,70,2,trim))
  if (before) drawing += rect(6,124,348,51,trim)+rect(8,126,344,47,blue)
  else drawing += rect(0,117,360,5,ink)+rect(0,122,360,3,'#ffffff38')+rect(0,157,360,3,ink)
  drawing += label(name,180,before ? 160 : 149,before ? 30 : books ? 16 : 22,
    before ? 'font-weight:bold' : modern ? 'font-family:Arial,sans-serif;letter-spacing:1px' : books ? 'letter-spacing:3px' : '')
  if (books) drawing += repeat(2,i => at(i*342,120,
    rect(0,0,18,205,green)+rect(0,36,18,6,ink)+rect(0,173,18,32,ink)+
    repeat(3,j => rect(4+j*4,48,2,120,'#ffffff32')))) +
    rect(298,105,58,3,ink)+rect(312,107,2,16,ink)+rect(340,107,2,16,ink)+
    rect(305,119,44,43,trim,3)+rect(307,121,40,39,green,2)+
    path('M313 132l13 3v16l-13 -3ZM341 132l-13 3v16l13 -3Z',cream)
  return `<svg role="img" aria-label="${name.replaceAll('&','&amp;')} shopfront" viewBox="0 ${close ? '110 360 220' : '0 360 330'}">
    <defs><linearGradient id="glass-${type}" x2="0" y2="1">
    <stop stop-color="#604937"/><stop offset=".55" stop-color="#ffda97"/><stop offset="1" stop-color="#c69867"/>
    </linearGradient></defs>${drawing}</svg>`
}

for (const slot of document.querySelectorAll('[data-front]')) slot.innerHTML = elevation(slot.dataset.front)
document.querySelector('#samples').innerHTML = Object.entries(paints).map(([name,colour]) =>
  `<div style="background:${colour};color:${cream}"><b>${name}</b><br>${colour.toUpperCase()}</div>`).join('')
