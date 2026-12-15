// Low-resolution projector dust and a reversible arc of sparks for the luck sequence.
export function createDust(canvas) {
  const ctx = canvas.getContext('2d');
  const motes = Array.from({ length: 76 }, () => ({
    x: Math.random(), y: Math.random(), depth: Math.random(), seed: Math.random() * 6.28
  }));
  let enabled = false;
  let previous = 0;
  let request;
  let scroll = 0;
  let phase = 0;
  let gold = 0;

  function draw(now) {
    request = requestAnimationFrame(draw);
    if (now - previous < 41) return;
    previous = now;
    const { width, height } = canvas;
    const time = now / 1000;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffdda4';
    for (const mote of motes) {
      const { depth, seed } = mote;
      const x = width * mote.x + 14 * Math.sin(seed + time * .24);
      const drift = time * (2 + 5 * depth) + scroll * (.03 + .13 * depth);
      const y = height - (height * mote.y + drift) % height;
      ctx.globalAlpha = (.18 + .16 * Math.sin(time + seed)) * (.3 + depth);
      ctx.beginPath();
      ctx.arc(x, y, .35 + 1.15 * depth, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!gold) return;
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
      canvas.hidden = !value;
      schedule();
    },
    resize() {
      const scale = Math.min(1, 1200 / innerWidth);
      canvas.width = Math.round(innerWidth * scale);
      canvas.height = Math.round(innerHeight * scale);
    },
    scroll(value) { scroll = Math.max(0, value); },
    spell(position, strength) {
      phase = position;
      gold = strength;
    }
  };
}
