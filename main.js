import { typeDialogue } from './typing.js';
import { createDust } from './dust.js';
import { meeting } from './content.js';
import { StoryAudio } from './audio.js';
import media from './media-manifest.js';
import { render } from './view.js';

const app = document.querySelector('#app');
app.innerHTML = render(media);

const get = id => document.getElementById(id);
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
function smooth(start, end, value) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}
const decimal = value => String(Math.round(value * 1000) / 1000);
const root = document.documentElement;
const dust = createDust(get('dust'));
const progress = get('film-progress');
const soundToggle = get('sound-toggle');
const soundStatus = get('sound-status');
const voicePlay = get('voice-play');
const voiceLabel = get('voice-label');
const voiceStatus = get('voice-status');
let soundBlocked = false;

const sound = soundToggle ? new StoryAudio(media.audio, state => {
  soundBlocked = Boolean(state.failure && state.failure !== 'voice');
  if (media.audio.voice) {
    const playing = state.playing === 'voice';
    const failed = state.failure === 'voice';
    voicePlay.classList.toggle('is-playing', playing);
    voiceLabel.textContent = playing ? 'Поставить на паузу' : failed ? 'Попробовать ещё раз' : 'Послушать послание';
    voiceStatus.textContent = failed ? 'Не удалось воспроизвести запись' : '';
  }
  root.classList.toggle('playing-record', state.playing === 'dynasty');
  soundToggle.setAttribute('aria-pressed', String(state.enabled && !soundBlocked));
  soundToggle.textContent = soundBlocked ? 'Коснись для звука' : state.enabled ? 'Выключить звук' : 'Включить звук';
  soundStatus.textContent = soundBlocked ? 'Воспроизведение остановлено. Коснись экрана для звука.' : '';
}) : null;

voicePlay?.addEventListener('click', () => sound?.toggleVoice());

soundToggle?.addEventListener('click', () => {
  if (soundBlocked) sound.retry();
  else sound.toggleSound();
});

const reels = [...document.querySelectorAll('[data-reel]')].map(element => ({
  element,
  screen: element.querySelector('.screen'),
  shots: [...element.querySelectorAll('.shot')].map(shot => ({
    element: shot,
    dialogue: typeDialogue(shot),
    cut: shot.dataset.cut || 'dissolve'
  })),
  lastIndex: -1,
  lastPosition: NaN,
  loaded: false
}));
let activeReel = -1;
let activeDialogue;
let lastPercent = -1;
let frameRequest = 0;
let filmMotion = false;
let focusSoundPlayed = false;
let gateHeight = 0;
let documentHeight = 0;

function prepareImages(reel) {
  if (!reel || reel.loaded) return;
  for (const image of reel.screen.querySelectorAll('img[loading="lazy"]')) image.loading = 'eager';
  reel.loaded = true;
}

function setCut(index) {
  if (index === activeReel) return;
  activeReel = index;
  const { element } = reels[index];
  sound?.enter(element.id);
  if (element.id !== 'focus') focusSoundPlayed = false;
  if (filmMotion) {
    prepareImages(reels[index]);
    prepareImages(reels[index + 1]);
  }
}

const cuts = {
  dissolve: { width: .30, light: .37 },
  album: { width: .32, light: .21 },
  splice: { width: .19, light: .43 },
  match: { width: .22, light: .09 }
};

function showShot(shot, opacity, phase) {
  const shown = opacity > 0;
  const { style } = shot.element;
  style.setProperty('--shot-opacity', decimal(opacity));
  style.setProperty('--shot-visible', shown ? 'visible' : 'hidden');
  shot.element.toggleAttribute('inert', !shown);
  if (!shown) return;
  style.setProperty('--phase', decimal(phase));
  style.setProperty('--reveal', decimal(smooth(0, .35, phase)));

}

function paintReel(reel, top, height, viewport, scrollY) {
  const travel = height - gateHeight;
  const position = clamp(-top / Math.max(travel, 1));
  // During a chapter boundary both gates occupy the same projection area.
  const entrance = smooth(.12, .87, 1 - top / viewport);
  const exit = smooth(.12, .87, 1 - (top + height) / viewport);
  const blend = top > 0 ? entrance : exit;
  const seam = Math.sin(Math.PI * blend) * .28;
  reel.screen.style.opacity = decimal(entrance);
  reel.screen.style.setProperty('--titles', decimal(1 - smooth(0, .48, exit) - smooth(0, .48, 1 - entrance)));
  reel.screen.style.setProperty('--burn', decimal(blend));
  const numShots = reel.shots.length;
  const time = numShots === 1 ? position : position * (numShots - .13);
  const index = Math.min(numShots - 1, Math.floor(time));
  const phase = numShots === 1 ? position : time - index;
  const city = reel.element.id === 'city';
  const cut = city ? cuts.album : cuts[reel.shots[index].cut];
  const mix = index === 0 ? 1 : smooth(0, cut.width, phase);
  const flare = index === 0 ? 0 : Math.sin(Math.PI * mix) * cut.light;
  const project = reel.screen.style;
  project.setProperty('--arrival', decimal(entrance));
  project.setProperty('--splice', decimal(mix));
  project.setProperty('--travel', decimal(position));
  project.setProperty('--shutter', decimal(Math.max(seam, flare)));
  if (reel.element.id === 'luck') dust.spell(position, entrance * (1 - exit));
  project.setProperty('--light', decimal(seam + flare));
  project.setProperty('--spill', `${decimal(-19 + mix * 30 + seam * 27)}%`);
  const jolt = flare * 4;
  const tick = Math.floor(scrollY / 8);
  project.setProperty('--gate-x', `${decimal(jolt * Math.sin(tick))}px`);
  project.setProperty('--gate-y', `${decimal(jolt * Math.cos(tick))}px`);
  if (reel === reels[activeReel]) {
    const current = index && mix < .5 ? index - 1 : index;
    const dialogue = reel.shots[current].dialogue;
    if (dialogue !== activeDialogue) {
      activeDialogue?.finish();
      activeDialogue = dialogue;
    }
    activeDialogue?.advance(current === index ? phase : 1);
  }
  if (position === reel.lastPosition) return;
  if (reel.lastIndex !== index) {
    for (const [i, shot] of reel.shots.entries()) if (i !== index && i !== index - 1) showShot(shot, 0, 0);
    reel.element.dataset.frame = String(index + 1);
    reel.lastIndex = index;
  }
  if (index > 0) showShot(reel.shots[index - 1], mix < 1 ? 1 : 0, 1);
  showShot(reel.shots[index], mix, phase);
  if (city) {
    const landing = index ? smooth(0, .41, phase) : entrance;
    reel.shots[index].element.style.setProperty('--land', decimal(landing));
    if (index) reel.shots[index - 1].element.style.setProperty('--land', '1');
  }
  if (reel.element.id === 'finale') {
    project.setProperty('--iris', decimal(1 - smooth(.68, .99, position)));
  }
  if (reel.element.id === 'intro') {
    project.setProperty('--opening-title', decimal(1 - smooth(.19,.51,position)));
    project.setProperty('--opening-caption', decimal(smooth(.34,.79,position)));
  }
  if (reel.element.id === 'focus') {
    if (phase < .36 || focusSoundPlayed !== index + 1) focusSoundPlayed = false;
    if (!focusSoundPlayed && phase > .47 && activeReel === reels.indexOf(reel)) {
      focusSoundPlayed = index + 1;
      sound?.chime();
    }
  }
  reel.lastPosition = position;
}

function updateFilm() {
  frameRequest = 0;
  const viewport = window.innerHeight;
  const scrollY = window.scrollY;
  const totalScroll = documentHeight - viewport;
  const amount = totalScroll > 0 ? clamp(scrollY / totalScroll) : 0;
  const percent = Math.round(amount * 100);
  progress.style.setProperty('--film-progress', decimal(amount));
  if (percent !== lastPercent) progress.setAttribute('aria-valuenow', String(percent));
  lastPercent = percent;

  dust.spell(0, 0);
  const bounds = reels.map(({element}) => element.getBoundingClientRect());
  let current = 0;
  for (const [i, rect] of bounds.entries()) if (rect.top <= viewport * .5) current = i;
  setCut(current);
  if (!filmMotion) return;

  root.style.setProperty('--feed', `${Math.round(-scrollY * .38)}px`);
  dust.scroll(scrollY);
  const grain = Math.floor(scrollY / 13);
  root.style.setProperty('--grain-x', `${grain % 7 - 3}px`);
  root.style.setProperty('--grain-y', `${(grain * 3) % 9 - 4}px`);
  for (const [i, rect] of bounds.entries()) {
    const visible = rect.bottom > 0 && rect.top < viewport;
    reels[i].screen.classList.toggle('projecting', visible);
    if (!visible) continue;
    paintReel(reels[i], rect.top, rect.height, viewport, scrollY);
  }
}

function queueFilm() {
  if (!frameRequest) frameRequest = requestAnimationFrame(updateFilm);
}

function prepareFilm() {
  const enabled = !motionPreference.matches && (innerHeight >= 515 || innerWidth <= innerHeight);
  if (enabled !== filmMotion) {
    activeDialogue?.finish();
    activeDialogue = null;
    filmMotion = enabled;
    dust.enable(enabled);
    root.classList.toggle('film-motion', enabled);
    for (const reel of reels) {
      reel.screen.removeAttribute('style');
      reel.lastPosition = NaN;
      reel.lastIndex = -1;
      if (!enabled) for (const shot of reel.shots) {
        shot.element.removeAttribute('inert');
        shot.element.removeAttribute('style');
      }
    }
    if (enabled) {
      prepareImages(reels[Math.max(0, activeReel)]);
      prepareImages(reels[Math.max(0, activeReel) + 1]);
    }
  }
  dust.resize();
  gateHeight = window.innerHeight;
  documentHeight = root.scrollHeight;
  queueFilm();
}

window.addEventListener('scroll', queueFilm, { passive:true });
window.addEventListener('resize', prepareFilm, { passive:true });
motionPreference.addEventListener('change', prepareFilm);
new ResizeObserver(prepareFilm).observe(get('film'));
prepareFilm();
updateFilm();
if (sound) {
  sound.toggleSound();
  function resumeSound(event) {
    if (soundToggle.contains(event.target) || voicePlay?.contains(event.target) || !sound.enabled) return;
    if (soundBlocked || sound.context?.state === 'suspended') sound.retry();
  }
  for (const gesture of ['click', 'touchend', 'keydown']) {
    document.addEventListener(gesture, resumeSound, { passive:true });
  }
}

const counters = document.querySelectorAll('[data-count]');
const since = new Date(meeting.iso).getTime();
const units = [86400,3600,60,1];
const forms = [['день','дня','дней'],['час','часа','часов'],['минута','минуты','минут'],['секунда','секунды','секунд']];
function plural(value, words) {
  if (value % 100 >= 11 && value % 100 <= 14) return words[2];
  return value % 10 === 1 ? words[0] : value % 10 >= 2 && value % 10 <= 4 ? words[1] : words[2];
}
function updateCounter() {
  if (document.hidden) return;
  let remaining = Math.max(0, Math.floor((Date.now() - since) / 1000));
  for (const [index, node] of counters.entries()) {
    const value = Math.floor(remaining / units[index]);
    const digits = String(value).padStart(2, '0');
    const label = plural(value,forms[index]);
    if (node.textContent !== digits) node.textContent = digits;
    if (node.nextElementSibling.textContent !== label) node.nextElementSibling.textContent = label;
    remaining %= units[index];
  }
}
updateCounter();
setInterval(updateCounter,1000);
document.addEventListener('visibilitychange',updateCounter);
