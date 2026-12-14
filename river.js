import { asciiRiver } from './ascii.js';

// Draw at a low, integer resolution and let CSS enlarge the pixels.
export const waterline = 0.49;
export const flowRate = 0.85;

export function landscape(canvas, ascii) {
  const screen = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  const mountains = document.createElement('canvas');
  const bank = document.createElement('canvas');
  let ctx, w, h, line, sun, seed, last = -1;
  const splashes = [];
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const { round, sin, abs, sqrt } = Math;

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(width), round(height));
  }

  function disc(x, y, radius, color) {
    for (let i = -radius; i <= radius; i++) {
      const r = round(sqrt(radius * radius - i * i));
      rect(x - r, y + i, r * 2 + 1, 1, color);
    }
  }

  function pine(x, y, height, color) {
    rect(x, y - height, Math.max(1, height / 28), height, color);
    for (let i = 2; i < height * .92; i++) {
      const spread = i * .18 * (.52 + .32 * random() + .25 * sin(i * 38 / height));
      rect(x - spread, y - height + i, spread * (1.6 + random()), 1, color);
    }
  }

  function paint() {
    const pixel = Math.max(2, round(Math.max(innerWidth, innerHeight) / 440));
    w = round(innerWidth / pixel);
    h = round(innerHeight / pixel);
    for (const layer of [canvas, backdrop, mountains, bank]) {
      layer.width = w;
      layer.height = h;
    }
    line = round(h * waterline);
    sun = round(w * .65);
    seed = 512;
    ctx = backdrop.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    for (const [stop, color] of [
      [0,'#29245f'], [.14,'#85529c'], [.27,'#ec7999'], [.39,'#ffb27e'],
      [.49,'#ffdc95'], [.52,'#b976a2'], [.59,'#5060a0'], [.71,'#244678'],
      [.85,'#102651'], [1,'#080e2c']
    ]) gradient.addColorStop(stop, color);
    rect(0, 0, w, h, gradient);
    for (let i = 0; i < w / 3; i++) {
      rect(random()*w, random()*line*.52, 1, 1, '#ffdfc077');
    }
    const r = round(Math.min(h*.093, w*.135));
    const y = line - r * 1.34;
    for (let i = 8; i > 0; i--) disc(sun, y, round(r*(1+i*.18)), '#ffbc6212');
    disc(sun, y, r, '#fff6bb');
    for (let i = 0; i < 8; i++) {
      rect(sun - r * (1.5 - random()), y + r * random(), r * random()*2, 1, '#ffba87');
    }

    ctx = mountains.getContext('2d');
    // Uneven ridges, sunlit on the slopes facing the valley.
    for (const [base, rise, shade, light] of [
      [.90,.36,'#ab5485','#d96b89'], [.96,.29,'#69417d','#935082'],
      [1,.22,'#372e64','#523774']
    ]) {
      const offset = random()*100;
      let prev = 0;
      for (let x = 0; x < w; x++) {
        const t = x / line + offset;
        const ridge = abs(sin(t*4))*.53 + abs(sin(t*9))*.25 + sin(t*50)*.045 + random()*.045;
        const top = round(line * (base - rise * (ridge + .42) * Math.min(1,abs(x-sun)/w*2.8+.09)));
        rect(x, top, 1, line-top, shade);
        if ((top-prev)*(sun-x)>0) rect(x, top, 1, 1 + random()*rise*line*.24, light);
        prev = top;
        if (base === 1 && random()<.45) pine(x, top+2, 4+random()*line*.08, shade);
      }
    }
    for (let x = 0; x < w; x++) {
      const edge = Math.max(0, 1-Math.min(x,w-x)/(w*.28));
      if (edge && random()<.44) pine(x,line,edge*line*(.25+random()*.48), '#181d46');
      for (let i = 0; i < edge * line * .23; i++) {
        rect(x,line+i,1,1,'#29215299');
      }
    }

    ctx = bank.getContext('2d');
    for (let x = 0; x < w; x++) {
      const edge = Math.pow(abs(2*x/w-1), 6);
      const floor = round(h*(.98-.13*edge)+sin(x*.1)*2-random()*3);
      rect(x,floor,1,h-floor,'#080e28');
      if (random()<.22) {
        const radius = round(1+random()*(3+edge*10));
        disc(x,floor,radius,'#213059');
        disc(x,floor+2,radius,'#090f2b');
      }
      if (random()<edge*.45) {
        const length = h*(.03+random()*.13)*edge;
        for (let i=0; i<length; i++) {
          const stem = x - i*.18 + sin(i*.22)*2;
          rect(stem,floor-i,1,1,'#0b1738');
          if (i%4===0) rect(stem-3,floor-i,4,2,'#10234a');
        }
      }
    }
    last = -1;
  }

  let renderText;
  function resize() {
    last = -1;
    if (ascii) renderText = asciiRiver(canvas, waterline, flowRate);
    else {
      renderText = null;
      paint();
    }
  }

  function draw(time) {
    if (time-last < 1/24) return;
    last = time;
    while (splashes.length && time-splashes[0].start >= .64) splashes.shift();
    if (renderText) return renderText(time,splashes);
    ctx = screen;
    ctx.drawImage(backdrop,0,0);
    seed = 149;
    // Drifting banks of stepped, pink-edged cloud.
    for (let n=0; n<12; n++) {
      const x = (random()*(w+100)-time*(.6+random())%(w+100)+w+100)%(w+100)-50;
      const y = line*(.23+random()*.45);
      for (let i=0; i<6; i++) {
        const width = 6+random()*29;
        const left = x+random()*39-30;
        const height = round(1+random()*6);
        rect(left,y-height,width,height,'#bd6095');
        rect(left-4,y,width+9,1,'#ffac9b');
      }
    }
    ctx.drawImage(mountains,0,0);
    for (let i=0; i<5; i++) {
      const x = (w*.38+time*4+i*9)%(w+50)-20;
      const y = line*.52+sin(i*1.2)*5+sin(time+i);
      const wing = round(sin(time*5+i));
      rect(x,y,2,1,'#422956');
      rect(x-2,y+wing,2,1,'#422956');
      rect(x+2,y+wing,2,1,'#422956');
    }
    rect(0,line,w,1,'#ffce9b');
    for (let i=0; i<w*1.6; i++) {
      const depth = random()**2;
      const x = (random()*(w+24)-time*flowRate*(5+random()*10)%(w+24)+w+24)%(w+24)-12;
      const glow = abs(x-sun)<(1-depth)*(.03+random()*.1)*w;
      ctx.globalAlpha = (.55+.35*sin(time*2+i))*(1-depth);
      rect(x,line+depth*h*.38,1+random()*12,1,glow?'#ffdd94':depth<.18?'#ffaab0':'#79bde5');
    }
    ctx.globalAlpha = 1;
    // Tile a closer bed of pebbles moving faster than the far bank.
    for (let i=0; i<w/3; i++) {
      const x = (random()*w - (time*flowRate*4)%w + w)%w;
      const radius = round(1+random()*4);
      const y = h - random()*5;
      disc(x,y,radius,'#283961');
      disc(x,y+1,radius,'#0c132e');
    }
    ctx.drawImage(bank,0,0);
    for (let i=0; i<w*.17; i++) {
      const x = random()*w;
      const y = random()*h;
      if (y>line*.39 && y<line*1.42) continue;
      const color = y<line?'#fff5d1':'#77cdef';
      ctx.globalAlpha = .52+.48*sin(time*1.8+i);
      rect(x,y,1,1,color);
      if (i%6===0) {
        rect(x-1,y,3,1,color);
        rect(x,y-1,1,3,color);
      }
    }
    ctx.globalAlpha = 1;
    for (let i=splashes.length-1; i>=0; i--) {
      const {x,start} = splashes[i];
      const age = (time-start)/.64;

      for (let j=-6; j<=6; j++) {
        rect(x*w+age*j*4,line-(10+j*j%17)*4*age*(1-age),1,2,'#fff6cc');
      }
      for (const sign of [-1,1]) rect(x*w+sign*age*28-4,line+2,8,1,'#fff6cc');
    }
  }
  function repaint() {
    const time = Math.max(0,last);
    resize();
    draw(time);
  }
  repaint();
  addEventListener('resize', repaint);
  return {
    draw,
    repaint,
    setAscii(enabled) { ascii = enabled; repaint(); },
    splash: (x,start) => splashes.push({x,start})
  };
}
