// One terminal cell per character. Compose the landscape back to front
// on a text grid, then cache it while the water and stars animate.
export function asciiRiver(canvas, waterline, flowRate) {
  const w = innerWidth, h = innerHeight;
  const ratio = Math.min(2, devicePixelRatio);
  const size = Math.max(11, Math.min(18, Math.round(w / 80)));
  const line = h * waterline;
  const { sin, abs, floor, round } = Math;
  let seed = 592;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = str => str[floor(random()*str.length)];
  const ink = getComputedStyle(canvas).color;

  function setup(layer) {
    layer.width = round(w*ratio);
    layer.height = round(h*ratio);
    const ctx = layer.getContext('2d');
    ctx.scale(ratio,ratio);
    ctx.font = size + 'px "Courier New", monospace';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    return ctx;
  }
  const screen = setup(canvas);
  const sky = document.createElement('canvas');
  const bg = setup(sky);
  const cell = bg.measureText('M').width;
  const cols = Math.ceil(w/cell);
  const rows = floor(line/size);
  const grid = Array.from({length:rows},()=>Array(cols));
  function write(x,y,text,brightness) {
    if (!grid[y]) return;
    for (const char of text) {
      if (x>=0 && x<cols) grid[y][x] = {char,brightness};
      x++;
    }
  }

  const moon = round(cols*.66);
  const disc = [
    '     .-"""-.     ',
    "   .'  .   '.   ",
    '  /  .    :  \\  ',
    ' |    .  .    | ',
    ' | :     .    | ',
    '  \\   .    . /  ',
    "   '.     .'   ",
    "     '-.-'     "
  ];
  disc.forEach((s,i)=>write(moon-7,round(rows*.38)+i,s,.94));

  function peak(center,height,brightness) {
    for (let y=0; y<height; y++) {
      let face = '';
      for (let j=0; j<2*y; j++) {
        if (y<height*.3) face += pick('^/\\ ');
        else if (j<y*.86) face += pick('   .:/');
        else face += pick('         .');
      }
      write(center-y,rows-height+y,'/'+face+'\\',brightness);
    }
  }
  for (let x=-3; x<cols+8; x+=9) peak(x,round(rows*(.12+random()*.14)),.38);
  peak(round(cols*.38),round(rows*.4),.64);
  peak(round(cols*.21),round(rows*.58),.82);
  peak(round(cols*.88),round(rows*.43),.74);

  function pine(x,height,brightness) {
    for (let j=0; j<height; j++) {
      const n = floor(j*.55);
      const branch = '_'.repeat(n);
      write(x-n-1,rows-height-1+j,'/'+branch+'|'+branch+'\\',brightness);
    }
    write(x-1,rows-1,' | ',brightness);
  }
  for (let x=0; x<cols; x+=4+floor(random()*6)) {
    const edge = abs(x-moon)/cols;
    if (edge>.1) pine(x,round(1+random()*rows*edge*.34),.62);
  }
  pine(3,round(rows*.44),1);
  pine(cols-5,round(rows*.33),1);

  bg.fillStyle = '#000';
  bg.fillRect(0,0,w,h);
  bg.fillStyle = ink;
  const stars = [];
  grid.forEach((row,y)=>{
    for (let x=0; x<cols; x++) {
      const top = line-(rows-y)*size;
      const glyph = row[x];
      if (glyph) {
        bg.globalAlpha = glyph.brightness;
        bg.fillText(glyph.char,x*cell,top);
      } else if (top>78 && random()<.043) {
        stars.push({x:x*cell,y:top,mark:pick('.....+*')});
      }
    }
  });

  const currents = [];
  for (let row=0; row<(h-line)/size; row++) {
    const depth = row*size/(h-line);
    const speed = flowRate*(1.5+random()*3.5);
    const offset = floor(random()*6);
    for (let i=0; i<cols+10; i+=8) {
      if (row && random()>Math.max(.06,.85-depth*1.9)) continue;
      currents.push({
        x:i+offset, y:line+row*size, depth, speed,
        mark:row===0?'~~'+pick('~-~')+'~~~~ ':depth>.3?pick('.o:'):pick('~~-=').repeat(2+floor(random()*5))
      });
    }
  }
  const period = Math.ceil((cols+10)/8)*8;
  return (time,splashes) => {
    screen.drawImage(sky,0,0,w,h);
    stars.forEach(({x,y,mark},i)=>{
      screen.globalAlpha = .6+.37*sin(time*1.7+i);
      screen.fillText(mark,x,y);
    });
    currents.forEach(({x,y,depth,speed,mark},i)=>{
      const left = (x-floor(time*speed)%period+period)%period-8;
      const reflection = abs(left-moon)<7 && depth<.22;
      screen.globalAlpha = !depth || reflection ? .93 : (.46+.16*sin(time*1.6+i))*(1-depth*.75);
      screen.fillText(mark,left*cell,y);
    });
    screen.globalAlpha = 1;
    for (const {x,start} of splashes) {
      const t = (time-start)/.64;
      for (let j=-3; j<=3; j++) {
        screen.fillText("\\'.|.'/"[j+3],x*w+cell*(j*t*3-.5),line-4*t*(1-t)*(4-abs(j)*.6)*size);
      }
    }
  };
}
