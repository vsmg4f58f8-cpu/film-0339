import { frames, intro, meeting, scenes } from './content.js';

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const subject = { nika: 'Ника', tema: 'Тёма' };
const photographs = Object.fromEntries(frames.map(frame => [frame.id, frame]));
const lines = (...texts) => texts.filter(Boolean).map(text => `<p>${escape(text)}</p>`).join('');
const eyebrow = text => text ? `<p class="slate">${escape(text)}</p>` : '';
const star = '<span class="spark" aria-hidden="true">✦</span>';
const arrow = '<svg width="12" height="20" viewBox="0 0 12 20" fill="none" aria-hidden="true"><path d="M6 1v17m-4-4 4 4 4-4" stroke="currentColor" stroke-linecap="square"/></svg>';

function image(id, { priority, alt = '', className = 'footage' } = {}) {
  const width = id === 'zsd' ? 853 : 720;
  return `<img class="${className}" src="./${id}.webp" alt="${escape(alt)}" width="${width}" height="1280" decoding="async" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

function photoPrint(id, caption, previous) {
  const { alt } = photographs[id];
  const backing = previous ? image(previous, { className:'previous-print' }) : '';
  return `<div class="print-stack">${backing}<figure class="photo-print">${image(id, { alt, className:'print-image' })}${caption ? `<figcaption>${escape(caption)}</figcaption>` : ''}</figure></div>`;
}

function shot(content, { photo, look = '', cut = '', priority = false } = {}) {
  return `<div class="shot ${look}" ${cut ? `data-cut="${cut}"` : ''}>
    ${photo ? image(photo, { priority }) : ''}
    <div class="shade" aria-hidden="true"></div>${content}</div>`;
}

function title(scene) {
  return `<h2 id="title-${scene.id}">${escape(scene.title)}</h2>`;
}

function subtitles(content, type = '') {
  return `<div class="subtitles ${type}">${content}</div>`;
}

function dialogue(items, { compact = false } = {}) {
  return `<ol class="dialogue${compact ? ' compact' : ''}">${items.map(([who, text, time, reaction], index) => {
    if (who === 'note') return `<li class="dialogue-note" data-line="${index}">${escape(text)}</li>`;
    return `<li class="dialogue-line ${who}" data-line="${index}"><span class="sr-only">${subject[who]}: </span><span class="message-text">${escape(text)}</span>${time ? `<small>${escape(time)}</small>` : ''}${reaction ? '<span class="reaction" aria-label="Реакция: сердце">♥</span>' : ''}</li>`;
  }).join('')}</ol>`;
}

function screen(id, label, titleId, length, shots) {
  return `<section class="reel reel-${id}" id="${id}" data-reel data-label="${escape(label)}" aria-labelledby="${titleId}" style="--length:${length}">
  <div class="screen"><div class="shots">${shots.join('')}</div><div class="light-leak" aria-hidden="true"></div></div></section>`;
}

function prologue() {
  return screen('intro', 'Пролог', 'film-title', 0.88, [
    shot(`<div class="opening"><div class="engraving" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="opening-title"><p class="opening-for">${escape(intro.kicker)} <i>${escape(intro.dedication)}</i></p><h1 id="film-title"><span class="sr-only">${escape(intro.title)} в </span>${escape(meeting.time)}</h1><p class="opening-date">${escape(meeting.date)}<i></i>${escape(intro.city)}</p></div><p class="opening-caption">${escape(intro.description)}</p><p class="scroll-cue">${arrow}<span>Листай, чтобы начался фильм</span></p></div>`, { photo: intro.photo, look:'opening-shot full', priority: true })
  ]);
}

function counter() {
  return `<div class="counter"><p class="slate">С МОМЕНТА ЗНАКОМСТВА</p><div class="counter-digits" role="timer" aria-label="Время с момента знакомства">${['дни','часы','минуты','секунды'].map((unit, index) => `<span><b data-count="${index}">00</b><small>${unit}</small></span>`).join('')}</div></div>`;
}

function beginning(scene) {
  const instagram = scene.chats[0];
  const tiktok = scene.chats[1];
  const telegram = scene.chats[2];
  const total = scene.messageTotal;
  return [
    shot(`<div class="composition chat-split"><div class="story">${eyebrow(scene.date)}${title(scene)}${lines(scene.description)}</div><div class="chat-track">${eyebrow(`${instagram.name} · ${instagram.time}`)}${dialogue(instagram.messages)}</div></div>`, { photo:'street', look:'evening chat-shot' }),
    shot(`<div class="composition chat-split"><div class="story clock-story">${eyebrow('19 ИЮЛЯ 2026')}<p class="frame-clock">${escape(meeting.time)}</p>${eyebrow('Запрос принят')}</div><div class="chat-track">${eyebrow(tiktok.name)}${dialogue(tiktok.messages, { compact:true })}</div></div>`, { look:'golden chat-shot' }),
    shot(`<div class="composition chat-split"><div class="story">${eyebrow(`${telegram.name} · ${telegram.time}`)}<h3>В Telegram.</h3>${lines(scene.after)}</div><div class="chat-track">${dialogue(telegram.messages)}</div></div>`, { photo:telegram.photo, look:'telegram chat-shot' }),
    shot(`<div class="composition center message-total">
      <div>
        <h3>${escape(total.lead)} <strong>${escape(total.number)}</strong> ${escape(total.unit)}</h3>
        <p>${escape(total.ending)}</p>
      </div>
    </div>`, { photo:'zsd', look:'night-letter full' }),
    shot(`<div class="composition center counter-shot">${counter()}</div>`, { photo:telegram.photo, look:'telegram full', cut:'match' })
  ];
}

function firstMeeting(scene) {
  return [
    shot(subtitles(`${eyebrow(scene.date)}${title(scene)}<blockquote>«${escape(scene.quote)}»</blockquote>`, 'lower-left'), { photo:'yachts', look:'day full', cut:'match' }),
    shot(`<div class="composition memory-split"><div class="story">${eyebrow('У СТАРОЙ ДЕРЕВНИ')}<h3>Та самая калитка.</h3>${lines(scene.description)}</div>${photoPrint('temple', '10 августа 2026')}</div>`, { photo:'temple', look:'memory' }),
    shot(`<div class="composition memory-split cola"><div class="story">${eyebrow('10 АВГУСТА 2026')}<h3>${escape(scene.colaTitle)}</h3>${lines(scene.colaText)}</div><figure class="cola-print"><img src="./cola.webp" alt="Стеклянные бутылки колы из нашего видеосообщения" loading="lazy"></figure></div>`, { look:'rust' }),
    shot(`<div class="composition chat-split cola-chats"><div class="chat-track">${eyebrow('Перед встречей')}${dialogue(scene.colaChat, {compact:true})}</div><div class="chat-track">${eyebrow('Про открывашку')}${dialogue(scene.openerChat, {compact:true})}</div></div>`, { look:'rust chat-shot' }),
    shot(subtitles(`${eyebrow(scene.care.time)}<blockquote>«${escape(scene.care.text)}»</blockquote>${lines(scene.care.after)}`, 'lower-left'), { photo:'yachts', look:'blue full' })
  ];
}

function city(scene) {
  return frames.map((frame, index) => {
    const opening = index === 0;
    const october = frame.id === 'zsd';
    const caption = opening ? `${eyebrow(scene.label)}${title(scene)}${lines(scene.description)}` : october
      ? `${eyebrow(scene.october.date)}<h3>${escape(frame.title)}</h3>${lines(scene.october.text)}`
      : `${eyebrow(frame.note)}<h3>${escape(frame.title)}</h3>`;
    const arrangement = index % 2 ? ' print-left' : '';
    return shot(`<div class="composition memory-split city-memory${arrangement}"><div class="story">${caption}</div>${photoPrint(frame.id, null, frames[index - 1]?.id)}</div>`, { photo:frame.id, look:`memory city city-${frame.id}`, cut:opening ? '' : 'splice' });
  });
}

function jokes(scene) {
  return [
    shot(`<div class="composition chat-split"><div class="story">${eyebrow(scene.label)}${title(scene)}${lines(scene.description)}</div><div class="chat-track">${dialogue(scene.jokes[0].messages)}</div></div>`, { look:'rust chat-shot' }),
    shot(subtitles(`${eyebrow(scene.jokes[1].title)}<blockquote>«${escape(scene.jokes[1].quote)}»</blockquote>${lines(scene.jokes[1].note)}`, 'lower-left'), { photo:'yachts', look:'day full', cut:'splice' }),
    shot(`<div class="composition center intertitle"><div class="intertitle-border">${eyebrow(scene.label)}${lines(scene.jokes[2].note)}</div></div>`, { look:'silent-film' })
  ];
}

function dynasty(scene) {
  return [
    shot(`<div class="vinyl" aria-hidden="true"><i><b>Династия</b><small>${escape(scene.artist)}</small></i><span class="needle"></span></div><div class="composition record-title"><div class="story">${eyebrow(scene.artist)}${title(scene)}${lines(scene.description)}</div></div>`, { look:'record-shot' }),
    shot(`<div class="vinyl" aria-hidden="true"><i><b>Династия</b><small>${escape(scene.artist)}</small></i><span class="needle"></span></div><div class="composition chat-split record-chat"><div class="story"><p class="record-echo">Династия</p>${eyebrow(scene.artist)}</div><div class="chat-track">${dialogue(scene.messages)}</div></div>`, { look:'record-shot chat-shot', cut:'splice' })
  ];
}

function luck(scene) {
  return [
    shot(`<div class="constellation" aria-hidden="true">${star.repeat(6)}</div><div class="composition center miracle"><div class="story">${eyebrow(scene.label)}${title(scene)}${lines(scene.description)}</div></div>`, { look:'moss' }),
    ...scene.spells.map(spell => shot(`<div class="constellation" aria-hidden="true">${star.repeat(6)}</div><div class="composition center incantation"><div>${eyebrow(spell.time)}<h3>${escape(spell.title)}</h3>${dialogue(spell.messages)}</div></div>`, { look:'moss', cut:'splice' })),
    shot(`<div class="constellation" aria-hidden="true">${star.repeat(6)}</div><div class="composition center final-wish">${dialogue(scene.reply)}</div>`, { look:'moss' })
  ];
}

function name(scene) {
  return [
    shot(`<div class="composition center intertitle name-intro"><div class="intertitle-border">${eyebrow(scene.locked)}${title(scene)}${lines(scene.description)}</div></div>`, { look:'silent-film' }),
  ];
}

function focus(scene) {
  return [['quiet', scene.mode], ['sleep', scene.sleep]].map(([photo, mode], index) =>
    shot(`<div class="composition memory-split focus-layout">
      <div class="story">${eyebrow(mode)}${index ? '<h3>Даже во сне.</h3>' : title(scene)}${lines(index ? scene.after : scene.description)}</div>
      <div class="lockscreen">
        <img src="./${photo}.webp" alt="Экран блокировки · ${escape(mode)}" loading="lazy">
        <div class="lock-message"><strong>${escape(scene.sender)}</strong><small>${escape(scene.notification)}</small></div>
      </div></div>`, { look:'midnight', cut:'match' })
  );
}

function thanks(scene) {
  return [
    shot(`<div class="composition memory-split thanks-layout"><div class="story">${title(scene)}${lines(scene.description, 'Я случайно скинул тебе эту фотку на днях. Сорян за спойлер 🤍')}</div></div>`, { photo:'eye', look:'eye-shot' }),
    shot(`<div class="composition center archive-memory"><div>${eyebrow(scene.archive.date)}${dialogue(scene.archive.messages)}</div></div>`, { look:'golden', cut:'dissolve' }),
    shot(`<div class="composition center gratitude"><div class="story">${lines(scene.after)}</div></div>`, { photo:'embankment', look:'finale-landscape', cut:'match' })
  ];
}

function finale(scene, audio) {
  const hasVoice = Boolean(audio.voice);
  const dedication = `<section class="voice-dedication">
    <h3 id="voice-title">Для тебя, моим голосом</h3>
    <button id="voice-play" class="voice-play" type="button" aria-describedby="voice-status"${hasVoice ? '' : ' disabled'}>
      <span class="gramophone" aria-hidden="true">
        <span class="gramophone-horn"></span>
        <span class="gramophone-arm"></span>
        <span class="gramophone-base"></span>
        <span class="gramophone-record"></span>
      </span>
      <span id="voice-label" class="voice-label">Послушать послание</span>
    </button>
    <span id="voice-status" class="voice-status" role="status">${hasVoice ? '' : 'Запись появится здесь чуть позже'}</span>
  </section>`;
  return [
    shot(`<div class="composition center final-letter"><div>${eyebrow(scene.date)}${title(scene)}${lines(scene.description)}</div></div>`, { photo:scene.photo, look:'finale-landscape' }),
    shot(`<div class="composition center final-signature"><div>${star}<p>${escape(scene.signature)}</p>${eyebrow(scene.date)}${dedication}</div></div>`, { photo:scene.photo, look:'finale-landscape farewell', cut:'match' })
  ];
}

const lengths = { beginning:4.15, meeting:3.05, city:7.6, jokes:1.6, dynasty:2.1, luck:3.35, name:.55, focus:1.75, thanks:1.95, finale:1.75 };
const sequence = { beginning, meeting:firstMeeting, city, jokes, dynasty, luck, name, focus, thanks, finale };

export function render(media) {
  const hasAudio = Object.values(media.audio).some(Boolean);
  return `<main id="film">${prologue()}${scenes.map(scene => screen(scene.id, scene.label, `title-${scene.id}`, lengths[scene.id], sequence[scene.id](scene, media.audio))).join('')}</main>
  <canvas id="dust" aria-hidden="true"></canvas><div class="film-edge" aria-hidden="true"></div><div class="film-grain" aria-hidden="true"></div><div class="film-scratches" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="projection-bottom"><div class="projection-progress" id="film-progress" role="progressbar" aria-label="Просмотрено" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>${hasAudio ? '<button type="button" class="sound-toggle" id="sound-toggle" aria-pressed="false">Включить звук</button><span class="sr-only" role="status" id="sound-status"></span>' : `<span class="reel-end">${escape(intro.date)}</span>`}</div>`;
}
