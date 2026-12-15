const levels = { ambient: .30, dynasty: .64, voice: .88 };
const fadeOut = 175;
const fadeIn = 310;

export class StoryAudio {
  constructor(sources, onChange) {
    this.sources = sources;
    this.onChange = onChange;
    this.player = document.createElement('audio');
    this.player.hidden = true;
    this.player.preload = 'none';
    this.player.setAttribute('playsinline', '');
    document.body.append(this.player);
    this.enabled = false;
    this.scene = 'intro';
    this.voiceWanted = false;
    this.dynastyPaused = false;
    this.positions = { ambient: 0, dynasty: 0, voice: 0 };
    this.current = null;
    this.failure = null;
    this.request = 0;
    this.timer = null;

    this.player.addEventListener('playing', () => this.update());
    this.player.addEventListener('pause', () => this.update());
    this.player.addEventListener('loadedmetadata', () => {
      if (!this.current) return;
      const position = this.positions[this.current];
      if (position > 0) this.player.currentTime = Math.min(position, this.player.duration || position);
      this.update();
    });
    this.player.addEventListener('ended', () => {
      if (this.current === 'voice') this.voiceWanted = false;
      if (this.current === 'dynasty') this.dynastyPaused = true;
      this.reconcile();
    });
    this.player.addEventListener('error', () => {
      if (!this.current) return;
      this.failure = this.current;
      this.update();
    });
    document.addEventListener('visibilitychange', () => this.reconcile(document.hidden));
    this.update();
  }

  unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!this.context) {
      try {
        this.context = new Context();
        this.gain = this.context.createGain();
        this.gain.gain.value = 0;
        this.context.createMediaElementSource(this.player).connect(this.gain).connect(this.context.destination);
      } catch {
        this.gain = null;
      }
    }
    if (this.context?.state !== 'running') this.context?.resume().catch(() => {});
  }

  toggleSound() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.unlock();
    }
    this.reconcile(true);
  }

  retry() {
    this.unlock();
    this.reconcile(true);
  }

  enter(scene) {
    if (scene === this.scene) return;
    if (scene !== 'dynasty') this.dynastyPaused = false;
    if (scene !== 'finale') {
      this.voiceWanted = false;
      this.positions.voice = 0;
    }
    this.scene = scene;
    this.reconcile();
  }

  toggleVoice() {
    if (!this.sources.voice || this.scene !== 'finale') return;
    if (this.voiceWanted && this.enabled && this.failure !== 'voice') {
      this.voiceWanted = false;
    } else {
      this.enabled = true;
      this.voiceWanted = true;
      this.unlock();
    }
    this.reconcile(true);
  }

  target() {
    if (!this.enabled || document.hidden) return null;
    if (this.voiceWanted && this.sources.voice) return 'voice';
    if (this.scene === 'dynasty' && !this.dynastyPaused && this.sources.dynasty) return 'dynasty';
    return this.sources.ambient ? 'ambient' : null;
  }

  volume(value, duration = 0) {
    if (!this.gain) {
      this.player.volume = value;
      return;
    }
    const time = this.context.currentTime;
    const gain = this.gain.gain;
    gain.cancelScheduledValues(time);
    gain.setTargetAtTime(value, time, duration ? duration / 5000 : .001);
  }

  savePosition() {
    if (!this.current || !Number.isFinite(this.player.currentTime)) return;
    this.positions[this.current] = this.player.ended ? 0 : this.player.currentTime;
    if (this.current === 'dynasty' && this.scene !== 'dynasty') this.positions.dynasty = 0;
    if (this.current === 'voice' && this.scene !== 'finale') this.positions.voice = 0;
  }

  reconcile(immediate = false) {
    clearTimeout(this.timer);
    const token = ++this.request;
    const next = this.target();
    if (next === this.current && next && !this.player.paused && !this.failure) {
      this.volume(levels[next], fadeIn);
      this.update();
      return;
    }
    const switchTracks = () => {
      if (token !== this.request) return;
      this.savePosition();
      if (!next) {
        this.failure = null;
        this.player.pause();
        this.update();
        return;
      }
      if (this.current !== next || this.player.error) {
        this.player.pause();
        this.current = next;
        this.player.loop = next === 'ambient';
        this.player.src = this.sources[next];
        this.player.preload = 'auto';
      } else if (this.player.ended) {
        this.player.currentTime = 0;
      }
      this.failure = null;
      this.volume(this.gain ? 0 : levels[next]);
      this.player.play().then(() => {
        if (token !== this.request) return;
        this.volume(levels[next], fadeIn);
        this.update();
      }).catch(() => {
        if (token !== this.request) return;
        this.failure = next;
        this.update();
      });
      this.update();
    };
    if (!immediate && !this.player.paused) {
      if (this.gain) this.volume(0, fadeOut);
      this.timer = setTimeout(switchTracks, this.gain ? fadeOut : 0);
    } else {
      switchTracks();
    }
  }

  chime() {
    if (!this.enabled || document.hidden || !this.context || this.context.state !== 'running') return;
    if (!this.player.paused && this.current !== 'ambient') return;
    const now = this.context.currentTime;
    const tone = this.context.createOscillator();
    const level = this.context.createGain();
    tone.frequency.setValueAtTime(592, now);
    tone.frequency.setTargetAtTime(789, now + .07, .018);
    level.gain.setValueAtTime(.0001, now);
    level.gain.exponentialRampToValueAtTime(.038, now + .016);
    level.gain.exponentialRampToValueAtTime(.0001, now + .22);
    tone.connect(level).connect(this.context.destination);
    tone.start(now);
    tone.stop(now + .24);
  }

  update() {
    this.onChange({
      enabled: this.enabled,
      playing: this.enabled && !document.hidden && !this.player.paused && !this.failure ? this.current : null,
      failure: this.enabled && !document.hidden ? this.failure : null
    });
  }
}
