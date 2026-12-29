// Cache the evergreen branches and the cord. Only the light and snow change per frame.
function winterFrame(width, height) {
  const panel = document.createElement('canvas');
  panel.width = width;
  panel.height = height;
  const brush = panel.getContext('2d');
  const forest = document.createElement('canvas');
  const treeHeight = Math.round(Math.min(width * .32, height * .29, 300));
  forest.width = width;
  forest.height = treeHeight + 20;
  const pine = forest.getContext('2d');
  const lights = [];
  let seed = 339;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  const spans = width < 660 ? 2 : 3;
  const span = width / spans;
  const sag = Math.min(height * .058, span * .155, 56);
  const count = Math.max(5, Math.round(span / (width < 660 ? 37 : 54)));
  brush.lineWidth = 1.5;
  brush.strokeStyle = '#211813';
  for (let i = 0; i < spans; i++) {
    const start = i * span;
    brush.beginPath();
    brush.moveTo(start, -3);
    brush.quadraticCurveTo(start + span / 2, sag * 2 - 3, start + span, -3);
    brush.stroke();
    for (let j = 0; j < count; j++) {
      const t = (j + .5) / count;
      const x = start + span * t;
      const y = 4 * sag * t * (1 - t) - 3;
      const stem = 5 + random() * 7;
      const tilt = (1 - t * 2) * .32 + random() * .22 - .11;
      brush.save();
      brush.translate(x,y);
      brush.rotate(tilt);
      brush.fillStyle = '#302018';
      brush.fillRect(-.65,0,1.3,stem);
      brush.fillStyle = '#755032';
      brush.fillRect(-2,stem - 3,4,4);
      brush.restore();
      const colors = ['#ffc05c','#ff7755','#ffdb93','#80ceb3','#ffbd62'];
      lights.push({x:x - Math.sin(tilt) * (stem + 4), y:y + Math.cos(tilt) * (stem + 4),
        tilt, color:colors[lights.length % colors.length], phase:random() * 6.28});
    }
  }

  function fir(x, size, distant) {
    pine.save();
    pine.translate(x,forest.height - size);
    pine.scale(size / 200,size / 200);
    pine.fillStyle = '#211911';
    pine.fillRect(-2,0,4,200);
    pine.lineCap = 'round';
    function twig(x,y,length,angle,depth) {
      const dx = Math.cos(angle) * length;
      const dy = Math.sin(angle) * length;
      pine.lineWidth = depth ? depth * 1.5 : .85;
      pine.strokeStyle = distant ? '#172526' : ['#395449','#203e36','#112822'][depth];
      pine.beginPath();
      pine.moveTo(x,y);
      pine.quadraticCurveTo(x + dx * .6,y + dy * .76 + length * .12,x + dx,y + dy);
      pine.stroke();
      if (!depth) return;
      for (let k = 1; k <= 9; k++) {
        const f = k / 10;
        twig(x + dx*f,y + dy*f + length*.18*f*(1-f),length*(.45-.24*f),
          angle + (k%2 ? -1 : 1)*(.35+random()*.72),depth-1);
      }
      if (!distant && random() < .39) {
        pine.strokeStyle = '#e6e2ce77';
        pine.lineWidth = 1.25;
        pine.beginPath();
        pine.moveTo(x + dx*.55,y + dy*.55);
        pine.lineTo(x + dx,y + dy - 1);
        pine.stroke();
      }
    }
    for (let k=0;k<65;k++) {
      const y = k * 2.85;
      for (const sign of [-1,1]) {
        const angle = 1.26 - y*.0045 + random()*.32;
        twig(0,y,(8+y*.35)*(.55+random()*.55),sign===1 ? angle : Math.PI-angle,2);
      }
    }
    if (!distant) {
      for (let k=0;k<34;k++) {
        const y = 18 + k*5;
        const x = Math.sin(k*.65)*y*.19;
        pine.fillStyle = k%4 ? '#ffd486' : '#f88056';
        pine.shadowColor = '#ffae45';
        pine.shadowBlur = 5;
        pine.beginPath();
        pine.arc(x,y,1+random(),0,Math.PI*2);
        pine.fill();
      }
      pine.fillStyle = '#ffdda0';
      pine.beginPath();
      for (let i=0;i<10;i++) {
        const radius = i%2 ? 3.6 : 9;
        const angle = i*Math.PI/5 - Math.PI/2;
        pine.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius-3);
      }
      pine.fill();
    }
    pine.restore();
  }
  for (const side of [-1,1]) {
    const edge = side === 1 ? 0 : width;
    fir(edge+side*treeHeight*.43,treeHeight*.52,true);
    fir(edge+side*treeHeight*.19,treeHeight*(side===1 ? 1 : .83),false);
  }
  return function paint(ctx,time,emphasis) {
    ctx.save();
    ctx.globalAlpha = emphasis;
    if (emphasis > 0) ctx.drawImage(forest,0,height-forest.height);
    ctx.globalAlpha = .68 + .32*emphasis;
    ctx.drawImage(panel,0,0);
    for (const bulb of lights) {
      ctx.save();
      ctx.translate(bulb.x,bulb.y);
      ctx.rotate(bulb.tilt);
      const pulse = .5 + .5*Math.sin(time*1.65 + bulb.phase + bulb.x*.012);
      ctx.globalAlpha *= .54 + .46*pulse;
      const glow = ctx.createRadialGradient(0,0,1,0,0,18+10*pulse);
      glow.addColorStop(0,bulb.color+'ee');
      glow.addColorStop(.33,bulb.color+'5c');
      glow.addColorStop(1,bulb.color+'00');
      ctx.fillStyle = glow;
      ctx.fillRect(-28,-28,56,56);
      ctx.fillStyle = bulb.color;
      ctx.beginPath();
      ctx.ellipse(0,0,3.3,5.5,0,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#fff6cf';
      ctx.beginPath();
      ctx.ellipse(-.4,.4,1.65,3.4,0,0,Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };
}

// Low-resolution projector dust and a reversible arc of sparks for the luck sequence.
export function createDust(canvas) {
  const ctx = canvas.getContext('2d');
  const motes = Array.from({ length: 76 }, () => ({
    x: Math.random(), y: Math.random(), depth: Math.random(), seed: Math.random() * 6.28
  }));
  let paintFrame;
  let enabled = false;
  let previous = 0;
  let request;
  let scroll = 0;
  let phase = 0;
  let gold = 0;

  function draw(now) {
    if (enabled) request = requestAnimationFrame(draw);
    if (enabled && now - previous < 41) return;
    previous = now;
    const { width, height } = canvas;
    const time = now / 1000;
    const edgeDistance = Math.min(scroll,document.documentElement.scrollHeight-innerHeight-scroll);
    const emphasis = enabled ? Math.max(0,Math.min(1,1-edgeDistance/(innerHeight*.6))) : 0;
    ctx.clearRect(0, 0, width, height);
    paintFrame(ctx,time,emphasis);
    if (!enabled) return;
    ctx.fillStyle = '#fff8e9';
    for (const mote of motes) {
      const { depth, seed } = mote;
      const x = width * mote.x + 14 * Math.sin(seed + time * .24);
      const drift = time * (12 + 29 * depth) - scroll * .025;
      const y = ((height * mote.y + drift) % height + height) % height;
      ctx.globalAlpha = (.31 + .12 * Math.sin(time + seed)) * (.42 + depth) * (.68 + .32*emphasis);
      ctx.beginPath();
      ctx.arc(x, y, .5 + 1.6 * depth, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!gold) return;
    ctx.fillStyle = '#ffdda4';
    const radius = Math.min(width, height) * .41;
    for (let i = 0; i < motes.length; i++) {
      const tail = i / motes.length;
      const angle = (phase * 2.5 - tail * .31) * Math.PI * 2;
      const spread = tail * radius * .22 * Math.sin(motes[i].seed + time);
      const x = width / 2 + Math.cos(angle) * (radius + spread);
      const y = height / 2 + Math.sin(angle) * (height * .32 + spread);
      const size = i ? 1 + motes[i].depth : 5;
      ctx.globalAlpha = gold * (1 - tail);
      ctx.fillRect(x - size, y, size * 2, 1);
      ctx.fillRect(x, y - size, 1, size * 2);
    }
  }

  function schedule() {
    cancelAnimationFrame(request);
    if (enabled && !document.hidden) request = requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', schedule);
  return {
    enable(value) {
      enabled = value;
      schedule();
    },
    resize() {
      const scale = Math.min(1, 1200 / innerWidth);
      const width = Math.round(innerWidth * scale);
      const height = Math.round(innerHeight * scale);
      if (!paintFrame || canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        paintFrame = winterFrame(width, height);
      }
      if (!enabled) draw(0);
    },
    scroll(value) { scroll = Math.max(0, value); },
    spell(position, strength) {
      phase = position;
      gold = strength;
    }
  };
}
