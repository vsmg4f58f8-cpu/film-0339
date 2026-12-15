const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('ru', { granularity: 'grapheme' }) : null;

// Keep the unread suffix in the layout so wrapping never shifts while typing.
export function typeDialogue(shot) {
  const bubbles = shot.querySelectorAll('[data-line]');
  if (!bubbles.length) return null;
  let duration = 0;
  let elapsed = 0;
  let active = false;
  let frame;
  let lastTime;
  const lines = Array.from(bubbles, bubble => {
    const message = bubble.querySelector('.message-text');
    const text = message?.textContent ?? '';
    const offsets = segmenter
      ? Array.from(segmenter.segment(text), part => part.index)
      : Array.from(text, (_, index) => index);
    const start = duration;
    const typing = Math.min(1400, offsets.length * 38);
    duration += typing + (message ? 145 : 110);
    if (message) {
      const remaining = document.createElement('span');
      remaining.className = 'unread';
      remaining.textContent = text;
      message.replaceChildren(document.createTextNode(''), remaining);
    }
    return { bubble, message, text, offsets, start, typing };
  });

  function paint() {
    for (const { bubble, message, text, offsets, start, typing } of lines) {
      const age = elapsed - start;
      const opacity = Math.min(1, Math.max(0, age / 100));
      bubble.style.setProperty('--line-opacity', opacity);
      bubble.style.setProperty('--line-offset', `${(1 - opacity) * 9}px`);
      if (!message) continue;
      const count = age >= typing ? offsets.length : Math.max(0, Math.floor(age / typing * offsets.length));
      const split = offsets[count] ?? text.length;
      bubble.classList.toggle('writing', age >= 0 && age < typing);
      if (message.firstChild.length !== split) {
        message.firstChild.data = text.slice(0, split);
        message.lastChild.textContent = text.slice(split);
      }
    }
  }

  function tick(now) {
    elapsed = Math.min(duration, elapsed + Math.min(80, now - lastTime));
    lastTime = now;
    paint();
    frame = elapsed < duration ? requestAnimationFrame(tick) : null;
  }

  return {
    advance(phase) {
      if (!active) {
        active = true;
        elapsed = 0;
        paint();
      }
      // Scroll can fast-forward the sequence. A pause lets the clock take over.
      const target = Math.min(1, Math.max(0, (phase - .09) / .72)) * duration;
      if (target > elapsed) {
        elapsed = target;
        paint();
      }
      if (!frame && elapsed < duration) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    finish() {
      active = false;
      cancelAnimationFrame(frame);
      frame = null;
      elapsed = duration;
      paint();
    }
  };
}
