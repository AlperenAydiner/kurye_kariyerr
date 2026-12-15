import {
  blockW,
  blockH,
  places,
  width,
  height,
  streetNames,
  crossStreets,
  doors,
  tables,
  clamp,
} from './world.js'

const ink = '#212339',
  white = '#fff3cf',
  gold = '#ffcc26',
  red = '#f33929',
  asphalt = '#515367'
let ctx
function rect(x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}
function frame(x, y, w, h, color, edge = ink, size = 2) {
  rect(x - size, y - size, w + 2 * size, h + 2 * size, edge)
  rect(x, y, w, h, color)
}
function oval(x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  ctx.fill()
}
function path(points, color, size) {
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  if (size) {
    ctx.strokeStyle = color
    ctx.lineWidth = size
    ctx.stroke()
  } else {
    ctx.fillStyle = color
    ctx.fill()
  }
}
function label(text, x, y, size, color = ink, font = 'Barlow', max = 400) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = size + 'px ' + font + ',sans-serif'
  ctx.fillText(text, x, y, max)
}
function tree(x, y, k = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  oval(7, 2, 19, 7, '#33384944')
  frame(-3, -20, 6, 21, '#975136')
  const leaves = [
    [0, -27, 19],
    [-11, -20, 12],
    [10, -22, 13],
    [3, -15, 12],
    [-4, -38, 12],
  ]
  for (const [a, b, r] of leaves) oval(a, b, r + 2, r + 2, '#253936')
  for (const [a, b, r] of leaves) {
    oval(a, b, r, r, '#247254')
    oval(a - 2, b - 4, r - 2, r - 3, '#71a943')
    oval(a - 4, b - 7, r * 0.58, r * 0.43, '#b7cf4a')
  }
  ctx.restore()
}
function plant(x, y) {
  frame(x - 7, y - 11, 14, 10, '#cc593a')
  rect(x - 8, y - 12, 16, 4, '#ff9966')
  for (let i = -1; i <= 1; i++)
    oval(x + i * 5, y - 17 + Math.abs(i) * 3, 4, 7, i === 1 ? '#328563' : '#85ad42')
}
function flag(x, y) {
  rect(x, y, 27, 18, '#ed2338')
  oval(x + 11, y + 9, 6, 6, 'white')
  oval(x + 13, y + 9, 5, 5, '#ed2338')
  label('★', x + 18, y + 9, 7, 'white', 'sans-serif')
}
function windows(x, y, w, h) {
  frame(x, y, w, h, '#487993')
  rect(x + 2, y + 3, w - 4, h - 5, '#88ced4')
  path(
    [
      [x + 3, y + h - 2],
      [x + w - 3, y + 4],
      [x + w - 3, y + h - 2],
    ],
    '#53869c',
  )
  rect(x + w / 2 - 1, y, 2, h, ink)
  rect(x - 3, y + h, w + 6, 3, white)
}
const shopColors = ['#e04b30', '#1a9898', '#ea8427', '#de3b49', '#6562a3']
function facade(p) {
  const color = ['#ffa673', '#ffce79', '#dad5b4', '#ee976c', '#f6c55a', '#97c8c0'][p.id % 6]
  const accent = shopColors[(p.id * 3) % 5]
  rect(78, 65, 194, 141, '#33304639')
  frame(68, 55, 184, 135, color, ink, 3)
  rect(68, 58, 184, 12, '#67373944')
  frame(62, 46, 196, 11, '#bc5439')
  rect(62, 46, 196, 4, '#fb8950')
  for (let i = 0; i < 12; i++) rect(65 + i * 16, 50, 2, 7, '#8a4340')
  for (let i = 0; i < 4; i++) {
    const x = 78 + i * 44
    windows(x, 72, 31, 27)
    if ((p.id + i) % 4 === 1) {
      rect(x + 1, 72, 7, 24, white)
      rect(x + 23, 72, 7, 24, white)
    }
    if ((i + p.id) % 3) {
      rect(x - 4, 104, 38, 4, '#82565566')
      rect(x - 4, 89, 38, 3, ink)
      for (let j = 0; j < 6; j++) rect(x - 3 + j * 7, 90, 2, 12, ink)
      frame(x - 5, 101, 41, 4, white, ink, 1)
      if (i === 0 && p.id % 2 === 0) flag(x, 91)
      else if ((p.id + i) % 4 === 0) plant(x + 15, 102)
    }
  }
  rect(68, 112, 184, 5, '#74544b55')
  if (p.shop) {
    rect(69, 122, 182, 68, ink)
    for (const x of [74, 190]) windows(x, 144, 56, 41)
    for (let i = 0; i < 3; i++) {
      const x = i * 61 + 99
      rect(x - 1, 148, 2, 9, ink)
      oval(x, 157, 4, 4, '#ffdf79')
    }
    frame(140, 140, 40, 50, ink)
    rect(144, 151, 32, 39, '#c87040')
    rect(146, 153, 28, 27, '#ffe187')
    frame(67, 111, 186, 24, accent)
    label(p.name.toLocaleUpperCase('tr'), 160, 123, 19, '#fffafa', 'Race', 176)
    for (let i = 0; i < 16; i++) {
      const x = 64 + i * 12
      rect(x, 137, 12, 13, i % 2 ? white : accent)
      rect(x, 146, 12, 5, i % 2 ? '#ecbc87' : '#963739')
    }
    rect(64, 151, 192, 3, ink)
  } else {
    for (const x of [83, 198]) {
      windows(x, 131, 38, 43)
      rect(x - 3, 166, 45, 4, '#825655')
    }
    frame(136, 128, 48, 62, '#804840')
    windows(143, 141, 34, 42)
    rect(158, 140, 4, 49, ink)
    frame(118, 114, 84, 19, ink)
    label(p.name, 160, 124, 13, white, 'Barlow', 80)
    frame(184, 146, 9, 13, white, ink, 1)
    rect(186, 148, 5, 4, ink)
  }
  frame(131, 191, 58, 7, '#bfa590', ink, 1)
  rect(129, 192, 62, 2, white)
  plant(116, 193)
  plant(203, 193)
}
function block(p) {
  rect(40, 40, 240, 208, '#333349')
  rect(42, 42, 236, 203, '#eee1bc')
  rect(45, 45, 230, 197, '#cebaa1')
  for (let i = 0; i < 10; i++) rect(46, 48 + i * 21, 228, 1, '#ad968777')
  for (let i = 0; i < 11; i++) rect(48 + i * 22, 45, 1, 196, '#ad968777')
  for (let i = 0; i < 12; i++) rect(44 + i * 20, 243, 10, 3, '#f4c53a')
  if (p.park) {
    frame(53, 54, 214, 156, '#91bd51', '#5c985c')
    rect(145, 54, 30, 157, '#efd294')
    rect(53, 125, 214, 25, '#efd294')
    oval(160, 135, 36, 24, ink)
    oval(160, 134, 33, 22, '#fff9df')
    oval(160, 133, 28, 18, '#5ac6dd')
    oval(160, 128, 18, 8, '#99f7ee')
    rect(157, 105, 6, 24, '#efffff')
    for (let i = 0; i < 4; i++) {
      tree(80 + i * 53, 107)
      tree(73 + i * 54, 195, 0.78)
    }
    label(p.name, 160, 224, 14)
  } else facade(p)
  tree(65, 225, 0.88)
  tree(251, 219, 1)
  frame(82, 211, 4, 17, '#546075', ink, 1)
  frame(66, 204, 40, 10, '#11708b', white, 1)
  label(crossStreets[p.id % 5], 86, 209, 7, 'white', 'Barlow', 38)
  rect(214, 225, 20, 7, '#71645455')
  frame(213, 210, 12, 15, '#27766a')
  rect(212, 210, 14, 3, '#69b399')
  rect(217, 218, 4, 4, white)
}
function crossing(x, y) {
  for (let i = -3; i <= 3; i++) {
    for (const side of [-1, 1]) {
      rect(x + i * 10 - 3, y + side * 49 - 7, 6, 14, '#f6e8d3')
      rect(x + side * 49 - 7, y + i * 10 - 3, 14, 6, '#f6e8d3')
    }
  }
}
function road(x, y, row, col) {
  for (let side of [-36, 35]) {
    rect(x + 60, y + side, blockW - 120, 2, '#ebe6d4')
    rect(x + side, y + 60, 2, blockH - 120, '#ebe6d4')
  }
  for (let i = 0; i < 7; i++) {
    rect(x + 64 + i * 29, y - 1, 15, 2, '#f6d880')
    rect(x - 1, y + 62 + i * 25, 2, 12, '#f6d880')
  }
  label(streetNames[row], x + blockW / 2, y + 21, 13, '#eae5daaa')
  ctx.save()
  ctx.translate(x - 19, y + blockH / 2)
  ctx.rotate(-Math.PI / 2)
  label(crossStreets[col], 0, 0, 13, '#eae5daaa')
  ctx.restore()
  crossing(x, y)
}
let city
function bakeCity() {
  city = document.createElement('canvas')
  const scale = 1.5
  city.width = (width + 160) * scale
  city.height = (height + 160) * scale
  const prev = ctx
  ctx = city.getContext('2d')
  ctx.scale(scale, scale)
  ctx.translate(80, 80)
  rect(-80, -80, width + 160, height + 160, '#729a56')
  rect(-42, -42, width + 84, height + 84, asphalt)
  for (let i = 0; i < 5500; i++) {
    rect(
      ((i * 773) % 1680) - 40,
      ((i * 349) % 1520) - 40,
      2 + (i % 5),
      1,
      i % 2 ? '#707285' : '#3c3d51',
    )
  }
  for (let x = 0; x <= 5; x++) for (let y = 0; y <= 5; y++) road(x * blockW, y * blockH, y, x)
  for (const p of places) {
    ctx.save()
    ctx.translate(p.x - 160, p.y - 208)
    block(p)
    ctx.restore()
  }
  for (let x = 0; x < width; x += 44) {
    tree(x, -46)
    tree(x, height + 87)
  }
  for (let y = 0; y < height; y += 48) {
    tree(-61, y)
    tree(width + 61, y)
  }
  ctx = prev
}

function person(x, y, color, walk = 0, helmet = false, chef = false, gear = 0) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  oval(1, 0, 12, 4, '#14152d55')
  const skin = '#f39f63'
  for (const side of [-1, 1]) {
    frame(side * 4 - 2, -11, 4, 10 - Math.max(0, walk * side), '#435482')
    rect(side * 4 - 3, -3 - Math.max(0, walk * side), 7, 4, ink)
    frame(side * 9 - 2, -21 + side * walk, 4, 9, color, ink, 1)
    rect(side * 9 - 2, -14 + side * walk, 4, 4, skin)
  }
  ctx.translate(0, -Math.abs(walk) * 0.45)
  frame(-7, -23, 14, 13, color)
  rect(-1, -21, 2, 11, chef ? '#4c4255' : ink)
  if (gear) rect(-7, -16, 14, 3, white)
  if (helmet) {
    oval(0, -30, 12, 12, ink)
    oval(-1, -31, 10, 10, gear > 1 ? gold : '#38374b')
    rect(-3, -41, 5, 8, color)
    frame(-9, -33, 18, 8, '#267c9d')
    rect(-7, -32, 12, 3, '#8ef1ff')
    rect(-4, -23, 8, 2, ink)
  } else {
    frame(-7, -36, 14, 13, skin)
    rect(-8, -37, 16, 6, ink)
    rect(-7, -32, 3, 4, ink)
    rect(-3, -29, 2, 3, ink)
    rect(4, -29, 2, 3, ink)
    if (chef) {
      frame(-8, -40, 16, 6, white)
      for (let i = -1; i <= 1; i++) oval(i * 6, -41, 5, 5, white)
    }
  }
  ctx.restore()
}
function parcel(x, y, k = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  frame(-9, -12, 18, 17, '#f5ac4f')
  rect(-9, -12, 18, 3, white)
  rect(-4, -6, 8, 7, '#fff9db')
  rect(-3, -5, 6, 2, red)
  rect(-5, -18, 10, 6, ink)
  rect(-3, -16, 6, 4, '#f5ac4f')
  ctx.restore()
}
function verticalMotor(s, company, color, time) {
  const back = s.vertical < 0
  oval(0, 1, 18, 7, '#20203d66')
  for (let side of [-1, 1]) {
    frame(side * 18 - 3, -32, 5, 8, ink)
    rect(side * 18 - 2, -32, 3, 4, '#81d7ef')
    rect(side * 15 - 2, -27, 4, 12, ink)
    rect(side * 14 - 2, -14, 4, 7, company.color)
  }
  frame(-5, -9, 10, 19, '#353440')
  rect(-4, (Math.floor(time / 44) % 6) - 2, 8, 2, '#76727b')
  person(0, -13, company.color, 0, true, false, s.gear.length)
  frame(-12, -17, 24, 16, color)
  if (back) {
    oval(0, -43, 10, 10, ink)
    rect(-3, -52, 6, 17, company.color)
    frame(-13, -34, 26, 25, company.color)
    rect(-12, -30, 24, 3, white)
    path(
      [
        [1, -27],
        [-5, -19],
        [0, -19],
        [-3, -13],
        [6, -22],
        [1, -22],
      ],
      white,
    )
    rect(-7, -6, 14, 4, red)
    if (s.cargo) rect(-12, -14, 24, 3, gold)
  } else {
    frame(-14, -25, 28, 12, color)
    frame(-10, -21, 20, 6, white, ink, 1)
    rect(-6, -11, 12, 8, color)
  }
}
function motor(x, y, s, company, time, anim) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.scale(s.facing, 1)
  const color = [red, '#139adc', '#fbac16'][s.bike]
  if (s.riding && s.vertical) {
    verticalMotor(s, company, color, time)
    ctx.restore()
    return
  }
  oval(0, 1, 34, 7, '#25203a66')
  const box = company.color
  const open = anim && ['load', 'unload'].includes(anim.kind)
  for (const ax of [-20, 20]) {
    oval(ax, -6, 10, 11, ink)
    oval(ax, -6, 6, 6, '#b0b0be')
    oval(ax, -6, 4, 4, ink)
    if (s.riding) rect(ax - 3, -7, 6, 2, white)
  }
  path(
    [
      [-28, -22],
      [2, -22],
      [17, -32],
      [26, -24],
      [13, -6],
      [-10, -6],
      [-26, -15],
    ],
    ink,
  )
  path(
    [
      [-25, -20],
      [1, -20],
      [14, -10],
      [-9, -9],
      [-24, -16],
    ],
    color,
  )
  frame(-31, -39, 21, 18, box)
  rect(-30, -37, 19, 3, white)
  path(
    [
      [-19, -35],
      [-25, -28],
      [-21, -28],
      [-23, -23],
      [-16, -30],
      [-20, -30],
    ],
    white,
  )
  if (s.cargo) rect(-30, -25, 19, 3, gold)
  if (open) {
    frame(-35, -54, 5, 17, box)
    frame(-31, -40, 21, 5, ink)
  }
  if (s.riding) {
    person(-1, -5, box, 0, true, false, s.gear.length)
    frame(3, -24, 13, 4, box, ink, 1)
    rect(14, -25, 5, 6, ink)
  }
  path(
    [
      [11, -25],
      [19, -31],
      [29, -15],
      [20, -13],
      [11, -9],
    ],
    ink,
  )
  path(
    [
      [13, -23],
      [18, -28],
      [26, -17],
      [13, -13],
    ],
    color,
  )
  rect(19, -24, 5, 5, '#fffbc3')
  rect(14, -33, 4, 7, ink)
  rect(12, -36, 7, 4, '#9fdce5')
  if (s.riding && s.moving) {
    for (let i = 0; i < 3; i++) rect(-36 - ((time / 20 + i * 7) % 15), -7 - i * 6, 10, 2, '#fff6d3b0')
  }
  ctx.restore()
}
function car(x, y, color) {
  rect(x - 24, y - 10, 54, 26, '#12172466')
  frame(x - 25, y - 14, 50, 23, color)
  frame(x - 16, y - 12, 30, 19, '#274865', ink, 1)
  rect(x - 11, y - 12, 18, 19, color)
  rect(x - 11, y - 10, 17, 3, '#fff9df80')
  for (let side of [-11, 4]) {
    rect(x + 22, y + side, 4, 4, white)
    rect(x - 25, y + side, 3, 4, red)
  }
  if (color === gold) frame(x - 8, y - 5, 10, 5, white, ink, 1)
}
function room(s, p) {
  const shop = s.scene === 'shop',
    hall = s.scene === 'floor'
  frame(0, 0, 320, 240, '#bc926e', ink, 5)
  for (let i = 0; i < 10; i++)
    for (let j = 2; j < 8; j++) rect(i * 32, j * 30, 31, 29, (i + j) % 2 ? white : '#f1d5ad')
  rect(0, 0, 320, 82, shop ? '#489a98' : '#81abba')
  rect(0, 82, 320, 8, '#734739')
  rect(0, 0, 320, 8, ink)
  if (shop) {
    frame(85, 16, 150, 26, ink, white)
    label(p.name, 160, 29, 19, white, 'Race')
    for (let i = 0; i < 2; i++) {
      const x = i * 236 + 14
      frame(x, 24, 56, 47, '#8d4a30')
      for (let j = 0; j < 5; j++) {
        rect(x + j * 10 + 4, 34, 7, 14, [red, gold, white][j % 3])
        rect(x + j * 10 + 4, 53, 7, 14, '#ffce89')
      }
      rect(x, 48, 56, 3, ink)
    }
    person(160, 91, white, 0, false, true)
    person(218, 90, red)
    frame(25, 81, 270, 30, '#c36339')
    rect(25, 81, 270, 9, '#723f30')
    rect(25, 91, 270, 3, '#ffb359')
    for (let i = 0; i < 15; i++) rect(30 + i * 18, 95, 2, 14, '#82362d')
    frame(190, 73, 18, 12, ink)
    rect(191, 74, 16, 8, '#79dfce')
    for (const { x, y } of tables) {
      person(x - 23, y + 5, '#b24560')
      person(x + 25, y + 6, '#528fbe')
      frame(x - 17, y - 11, 34, 25, '#ce7f47')
      oval(x, y, 11, 7, white)
      oval(x, y, 8, 4, '#dd6231')
      rect(x + 9, y - 9, 5, 9, gold)
    }
  } else if (hall) {
    for (const [i, d] of doors.entries()) {
      frame(d.x - 23, 23, 46, 65, '#8a4a38', ink, 3)
      frame(d.x - 16, 30, 32, 54, '#ae694b', '#713d37')
      frame(d.x - 12, 38, 24, 14, ink)
      label(String(s.order.floor * 3 - 2 + i), d.x, 45, 12, white)
      rect(d.x + 12, 61, 5, 5, gold)
      rect(d.x - 20, 91, 40, 10, '#9a6e54')
      if (i === s.order.door && s.stage === 'return') person(d.x, 98, '#91539a')
    }
    rect(40, 134, 240, 42, '#9f4442')
    frame(46, 141, 228, 28, '#993c3c', '#fcc083')
    label(s.order.floor + '. KAT', 160, 155, 18, white)
    label('ASANSÖR', 160, 207, 15)
  } else {
    frame(120, 23, 80, 67, '#4c5669')
    frame(127, 29, 66, 59, '#aabcc5')
    rect(158, 29, 3, 60, ink)
    rect(127, 32, 65, 5, '#dfe2d6')
    frame(147, 12, 26, 12, ink)
    label('0', 160, 18, 12, gold)
    frame(207, 53, 9, 20, ink)
    rect(209, 56, 5, 5, red)
    label(p.name, 61, 35, 18, white, 'Race', 102)
    flag(241, 27)
    for (const x of [29, 243]) {
      frame(x, 129, 50, 44, '#457578')
      frame(x, 149, 50, 22, '#70b2ab')
      plant(x + 25, 118)
    }
  }
  rect(129, 224, 62, 17, '#965037')
  label(hall ? '↓' : 'ÇIKIŞ', 160, 232, 12, white)
  plant(16, 230)
  plant(304, 230)
}

function marker(p, time) {
  const y = p.y - 59 + 4 * Math.sin(time / 200)
  oval(p.x, p.y, 22, 9, '#ffcc2166')
  ctx.lineWidth = 2
  ctx.strokeStyle = gold
  ctx.stroke()
  path(
    [
      [p.x - 12, y],
      [p.x + 12, y],
      [p.x, y + 20],
    ],
    ink,
  )
  oval(p.x, y, 14, 14, ink)
  oval(p.x, y, 11, 11, gold)
  label('!', p.x, y, 20, ink, 'Race')
}
function trail(s, points, time, weight) {
  if (!points.length) return
  const line = [s, ...points].map((p) => [p.x, p.y])
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  path(line, '#102c54', weight * 1.65)
  path(line, '#24e2ff', weight)
  if (time) {
    ctx.setLineDash([3, 16])
    ctx.lineDashOffset = -time / 36
    path(line, '#eaffff', weight / 2)
    ctx.setLineDash([])
  }
}
function drawPackage(s, anim) {
  const held = { x: s.x + 8, y: s.y - 16 }
  if (s.scene === 'shop' && s.stage === 'pickup' && !anim) parcel(160, 82)
  if (!anim) {
    if (s.held) parcel(held.x, held.y, 0.85)
    return
  }
  const box = { x: s.park.x - 21 * s.facing, y: s.park.y - 37 }
  const receiver = doors[s.order.door]
  const [a, b] = {
    load: [held, box],
    unload: [box, held],
    pickup: [{ x: 160, y: 81 }, held],
    give: [held, { x: receiver.x, y: 75 }],
  }[anim.kind]
  const t = anim.progress
  parcel(
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t - 32 * Math.sin(t * Math.PI),
    1 + Math.sin(t * Math.PI) * 0.45,
  )
}
function drawLift(anim) {
  const progress = anim.progress
  frame(80, 0, 160, 240, '#738590', ink, 5)
  rect(90, 4, 140, 224, '#bdcdd6')
  rect(155, 6, 10, 210, '#536170')
  rect(85, 180, 150, 55, '#637284')
  person(160, 194, anim.color, 0, true)
  const slide = Math.min(1, Math.min(progress, 1 - progress) * 5)
  for (let x of [83, 237 - 77 * slide]) {
    rect(x, 5, 77 * slide, 229, '#8da0ae')
    rect(x, 5, 77 * slide, 12, '#c2d3df')
  }
  frame(134, 27, 52, 37, ink)
  const floor = Math.round(anim.floor * clamp((progress - 0.2) / 0.6, 0, 1))
  label(String(anim.up ? floor : anim.floor - floor), 160, 46, 28, gold, 'Race')
}

export function draw(canvas, s, company, points, time, anim, place) {
  const w = innerWidth,
    h = innerHeight
  const d = Math.min(devicePixelRatio, 2)
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d)
    canvas.height = Math.round(h * d)
  }
  ctx = canvas.getContext('2d')
  ctx.setTransform(d, 0, 0, d, 0, 0)
  const outside = s.scene === 'city'
  const zoom = outside
    ? clamp(Math.min(w, h) / 299, 1.15, 2.4)
    : Math.min((w - 16) / 320, (h - (h < 550 ? 112 : 220)) / 240, 2.5)
  const focusX = outside ? s.x : 160,
    focusY = outside ? s.y : 120
  rect(0, 0, w, h, outside ? '#729a56' : '#222639')
  if (!outside) {
    for (let i = -h; i < w; i += 22)
      path(
        [
          [i, h],
          [i + h, 0],
        ],
        '#262b40',
        6,
      )
  }
  ctx.translate(
    Math.round(w / 2 - focusX * zoom),
    Math.round(h / 2 - focusY * zoom - (h < 550 ? 6 : 0)),
  )
  ctx.scale(zoom, zoom)
  if (outside) {
    if (!city) bakeCity()
    for (let i = -640; i <= width + 640; i += 95) {
      for (let j = -640; j <= height + 640; j += 94) {
        if (
          (i < -80 || j < -80 || i > width + 80 || j > height + 80) &&
          Math.abs(i - s.x) < w / (2 * zoom) + 50 &&
          Math.abs(j - s.y) < h / (2 * zoom) + 80
        ) {
          tree(i, j, 1.2)
          tree(i + 40, j + 45, 0.95)
        }
      }
    }
    ctx.drawImage(city, -80, -80, width + 160, height + 160)
    for (let i = 0; i <= 5; i++) {
      const offset = ((time * 0.047 + i * 333) % (width + 140)) - 70
      car(offset, i * blockH + 25, i % 2 ? gold : '#e8ddc4')
      car(width - offset, i * blockH - 22, i % 2 ? '#bb5236' : '#5caac1')
    }
    for (const p of places) {
      if (Math.abs(s.x - p.x) > w / zoom / 2 + 150 || Math.abs(s.y - p.y) > h / zoom / 2 + 240) continue
      const phase = time / 1600 + p.id * 13
      person(
        p.x + Math.sin(phase) * 74,
        p.y + 21,
        p.id % 2 ? '#5a78ac' : '#af384d',
        Math.sin(time / 120) * 3,
      )
    }
  } else room(s, place)
  if (points.length && !anim) {
    trail(s, points, time, 5)
    marker(points.at(-1), time)
  }
  if (outside) {
    const bike = s.riding ? s : s.park
    motor(bike.x, bike.y, s, company, time, anim)
  }
  if (!s.riding)
    person(s.x, s.y, company.color, s.moving ? Math.sin(time / 68) * 4 : 0, true, false, s.gear.length)
  if (anim?.kind === 'give') person(doors[s.order.door].x, 97, '#91539a')
  if (anim?.kind === 'lift') drawLift(anim)
  else drawPackage(s, anim)
}

export function map(canvas, s, points, full = false) {
  ctx = canvas.getContext('2d')
  const size = canvas.width,
    zoom = size / (full ? width + 160 : 900)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  rect(0, 0, size, size, '#779659')
  ctx.translate(size / 2 - (full ? width / 2 : s.x) * zoom, size / 2 - (full ? height / 2 : s.y) * zoom)
  ctx.scale(zoom, zoom)
  rect(-46, -46, width + 92, height + 92, '#4f5568')
  for (const p of places) {
    const x = p.x - 120,
      y = p.y - 168
    rect(x, y, 240, 208, '#c4b8a6')
    rect(x + 13, y + 13, 214, 182, p.park ? '#80b552' : p.shop ? '#ea8751' : '#e3dacc')
    if (full) {
      const words = p.name.split(' ')
      const symbol = words.pop()
      label(words.join(' '), p.x, p.y - 96, 47, ink, 'Race', 196)
      label(symbol, p.x, p.y - 52, 44, ink, 'Race', 196)
    }
  }
  if (full) {
    streetNames.forEach((name, i) => label(name, width / 2, i * blockH + 21, 35, white))
    crossStreets.forEach((name, i) => {
      ctx.save()
      ctx.translate(i * blockW - 19, blockH * 1.5)
      ctx.rotate(-Math.PI / 2)
      label(name, 0, 0, 34, white)
      ctx.restore()
    })
  }
  if (!s.riding) {
    frame(s.park.x - 16, s.park.y - 16, 32, 32, red, ink, 6)
    label('M', s.park.x, s.park.y, 28, white, 'Race')
  }
  trail(s, points, 0, full ? 16 : 28)
  if (points.length) {
    const p = points.at(-1)
    const dx = p.x - s.x,
      dy = p.y - s.y
    const factor = full ? 1 : Math.min(1, 372 / Math.max(Math.abs(dx), Math.abs(dy)))
    const tx = s.x + dx * factor,
      ty = s.y + dy * factor
    oval(tx, ty, 43, 43, ink)
    oval(tx, ty, 32, 32, gold)
  }
  const r = full ? 23 : 48
  oval(s.x, s.y, r, r, ink)
  oval(s.x, s.y, r * 0.82, r * 0.82, white)
  oval(s.x, s.y, r * 0.58, r * 0.58, '#0071ff')
}
