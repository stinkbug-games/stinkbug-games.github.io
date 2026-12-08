/*
 * Stinkbug Games: everything my page does, in plain JavaScript (no libraries).
 *
 * Sections, in order:
 *   1. Intro              start the title and card entrance animations
 *   2. Holo card          tilt the hero card and move its foil with the pointer
 *   3. Scatter            give each file card its own messy position
 *   4. Mat rulers         number the ruler marks on the cutting mat
 *   5. Dropper            drop the files onto the desk as they scroll into view
 *   6. Filters            show one category of work at a time
 *   7. Sticky bar         keep the title and filters on screen down the desk
 *   8. 3D camera          keep the tilted desk looking right while scrolling
 *   9. CD player          play/pause the mixtape on the desk
 *  10. Open-file view     spill a file's contents out over the desk
 *  11. Placeholder links  "coming soon" until the social links are added
 *
 * Most of the look lives in style.css. This file mostly adds and removes
 * classes (like `is-in` or `is-playing`) and sets CSS variables (like --x),
 * and the stylesheet does the rest.
 */
(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = root.classList.contains('js-motion');

  /* ---------- Intro ---------- */
  // Wait two frames so the browser paints the starting state first; otherwise
  // the entrance animations would be skipped.
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));

  /* ---------- Holo card tilt + foil ---------- */
  const holo = document.querySelector('[data-holo]');
  if (holo && !calm) {
    const area = holo.parentElement;
    let interacting = false;
    let visible = true;
    let raf = 0;

    // x and y are where the light hits, from 0 to 1 across the card; o is foil strength.
    // The CSS turns these variables into the tilt, foil position and glare.
    const set = (x, y, o) => {
      holo.style.setProperty('--rx', ((x - 0.5) * 26).toFixed(2) + 'deg');
      holo.style.setProperty('--ry', ((0.5 - y) * 22).toFixed(2) + 'deg');
      holo.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      holo.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      holo.style.setProperty('--o', o);
    };

    const fromEvent = (e) => {
      const r = holo.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      set(x, y, 1);
    };

    area.addEventListener('pointerenter', () => { interacting = true; holo.classList.add('is-active'); });
    area.addEventListener('pointermove', fromEvent);
    area.addEventListener('pointerdown', (e) => { interacting = true; holo.classList.add('is-active'); fromEvent(e); });
    const release = () => {
      interacting = false;
      holo.classList.remove('is-active');
      set(0.5, 0.5, 0);
      idle();
    };
    area.addEventListener('pointerleave', release);
    area.addEventListener('pointercancel', release);
    area.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') release(); });

    // Keyboard: arrow keys tilt the focused card.
    let kx = 0.5, ky = 0.5;
    holo.addEventListener('keydown', (e) => {
      const step = 0.12;
      if (e.key === 'ArrowLeft') kx -= step;
      else if (e.key === 'ArrowRight') kx += step;
      else if (e.key === 'ArrowUp') ky -= step;
      else if (e.key === 'ArrowDown') ky += step;
      else return;
      e.preventDefault();
      kx = Math.min(1, Math.max(0, kx)); ky = Math.min(1, Math.max(0, ky));
      set(kx, ky, 1);
    });
    holo.addEventListener('blur', () => { kx = ky = 0.5; set(0.5, 0.5, 0); });

    // Gentle idle sway so the foil catches the light on phones too.
    const t0 = performance.now();
    function idle() {
      cancelAnimationFrame(raf);
      if (interacting || !visible || document.hidden) return;
      raf = requestAnimationFrame(function loop(now) {
        if (interacting || !visible) return;
        const t = (now - t0) / 1000;
        set(0.5 + Math.sin(t * 0.7) * 0.22, 0.5 + Math.cos(t * 0.5) * 0.16, 0.35);
        raf = requestAnimationFrame(loop);
      });
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) idle(); else cancelAnimationFrame(raf);
    }).observe(holo);
    document.addEventListener('visibilitychange', idle);
    holo.addEventListener('transitionend', () => holo.classList.add('is-settled'), { once: true });
  }

  /* ---------- Scatter the files across the desk (same mess every visit) ---------- */
  const pieces = [...document.querySelectorAll('.piece')];
  // A tiny seeded random number generator (a "linear congruential generator").
  // The same seed always gives the same numbers, so the mess looks the same
  // on every visit and never jumps around between page loads.
  let seed = 20261208;
  const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const nudges = pieces.map(() => Math.round((rand() - 0.5) * 34));
  pieces.forEach((p, i) => {
    p.style.setProperty('--y', Math.round((rand() - 0.3) * 40) + 'px');
    p.style.setProperty('--r', ((rand() - 0.5) * 16).toFixed(1) + 'deg');
    p.style.setProperty('--z', (3 + i * 0.4).toFixed(1) + 'px');
  });
  // Sideways nudges point inward on the outer columns, so nothing slides off the desk edge.
  const grid = document.querySelector('.pieces');
  const nudge = () => {
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    let n = 0;
    pieces.forEach((p, i) => {
      if (p.hidden) return;
      const col = n++ % cols;
      let x = nudges[i];
      if (col === 0) x = Math.abs(x);
      else if (col === cols - 1) x = -Math.abs(x);
      p.style.setProperty('--x', x + 'px');
    });
  };
  nudge();
  addEventListener('resize', nudge);
  pieces.forEach((p) => {
    const btn = p.querySelector('.piece__btn');
    btn.addEventListener('transitionend', (e) => {
      if (e.target === btn && p.classList.contains('is-in')) p.classList.add('is-settled');
    });
  });

  /* ---------- Number the mat's rulers ---------- */
  document.querySelectorAll('[data-ruler]').forEach((r) => {
    const horizontal = r.dataset.ruler === 'x';
    const length = horizontal ? r.clientWidth : r.clientHeight;
    const frag = document.createDocumentFragment();
    for (let n = 1, at = 24; at < length - 6; n++, at += 24) {
      const s = document.createElement('span');
      s.textContent = n;
      s.style[horizontal ? 'left' : 'top'] = at + 'px';
      frag.append(s);
    }
    r.replaceChildren(frag);
  });

  /* ---------- Files drop onto the desk as they come into view ---------- */
  let dropper = null;
  if (motion && 'IntersectionObserver' in window) {
    dropper = new IntersectionObserver((entries) => {
      let i = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.style.setProperty('--d', (i++ * 70) + 'ms');
        entry.target.classList.add('is-in');
        dropper.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    pieces.forEach((p) => dropper.observe(p));
  } else {
    pieces.forEach((p) => p.classList.add('is-in', 'is-settled'));
  }

  /* ---------- Filters ---------- */
  const chips = [...document.querySelectorAll('.chip')];
  chips.forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    pieces.forEach((p) => {
      const show = f === 'all' || p.dataset.cat === f;
      p.hidden = !show;
      if (show && dropper) {
        p.classList.remove('is-in', 'is-settled');
        dropper.observe(p);
      }
    });
    nudge();
    // If you're already partway down the desk, jump back to the top of it so
    // you can see the newly filtered files land.
    const deskTop = document.querySelector('[data-scene]').getBoundingClientRect().top;
    if (deskTop < 0) scrollTo({ top: scrollY + deskTop, behavior: calm ? 'auto' : 'smooth' });
  }));

  /* ---------- Sticky title and filters ---------- */
  // The bar scrolls normally until it reaches the middle of the screen. From
  // there it drifts up at half the scroll speed until it reaches the top, and
  // CSS (position: sticky) holds it there. About three-quarters of the way down
  // the desk it lets go and leaves with the page, as if it had hit an edge.
  const bar = document.querySelector('[data-work-bar]');
  if (bar) {
    const work = bar.parentElement;
    const desk = document.querySelector('[data-scene]');
    const DRIFT = 0.5;   // how fast it drifts up after the middle (1 = normal scrolling)
    let pinQueued = false;
    const pin = () => {
      pinQueued = false;
      const natural = work.getBoundingClientRect().top;   // where the bar would be with no sticking
      const stuck = Math.max(0, natural);                  // where sticky CSS puts it
      const mid = innerHeight * 0.5 - bar.offsetHeight / 2;
      let want = natural;                                  // where I want it
      if (!calm && natural < mid) want = Math.max(0, mid - (mid - natural) * DRIFT);
      else if (natural < 0) want = 0;
      const stop = desk.getBoundingClientRect().top + desk.offsetHeight * 0.75;
      const lift = Math.min(0, stop - (want + bar.offsetHeight));
      const shift = Math.round(want - stuck + lift);
      bar.style.transform = shift ? `translateY(${shift}px)` : '';
    };
    const queuePin = () => { if (!pinQueued) { pinQueued = true; requestAnimationFrame(pin); } };
    addEventListener('scroll', queuePin, { passive: true });
    addEventListener('resize', queuePin);
    pin();
  }

  /* ---------- 3D table: the camera glides with the scroll ---------- */
  const scene = document.querySelector('[data-scene]');
  if (scene && !calm) {
    const table = scene.querySelector('.table');
    let queued = false;
    // A tall desk tipped back 45 degrees bends badly if the camera stays put.
    // So as you scroll, move the hinge point and the camera's aim (both use --py)
    // to the part of the desk that's 80% of the way down the screen.
    const aim = () => {
      queued = false;
      const top = scene.getBoundingClientRect().top;
      const y = Math.min(table.offsetHeight, Math.max(0, innerHeight * 0.8 - top));
      scene.style.setProperty('--py', Math.round(y) + 'px');
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(aim); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    if ('ResizeObserver' in window) new ResizeObserver(queue).observe(table);
    aim();
  }

  /* ---------- The CD player: my mixtape, streamed from SoundCloud ---------- */
  // The mix lives on SoundCloud. Nothing loads until someone presses play:
  // then a hidden SoundCloud player is added to the page, and its Widget API
  // (https://developers.soundcloud.com/docs/api/html5-widget) lets my own
  // buttons and little screen control it.
  const stereo = document.querySelector('[data-stereo]');
  if (stereo) {
    const play = stereo.querySelector('[data-stereo-play]');
    const time = stereo.querySelector('[data-stereo-time]');
    const label = stereo.querySelector('[data-stereo-label]');
    const track = stereo.dataset.stereo;
    const fmt = (ms) => {
      const s = Math.floor(ms / 1000);
      if (!isFinite(s)) return '--:--';
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    };
    let widget = null;    // the SoundCloud player, once it's loaded
    let loading = null;   // a promise while it's still loading
    let playing = false;
    let total = NaN;

    // If SoundCloud can't be reached, say so on the screen instead of doing nothing.
    const noMix = () => {
      if (stereo.classList.contains('is-missing')) return;
      stereo.classList.add('is-missing');
      stereo.classList.remove('is-playing');
      label.textContent = label.nextElementSibling.textContent = 'mix offline · try again later · ';
      time.textContent = '--:--';
      play.setAttribute('aria-label', 'My mixtape is offline right now');
      play.setAttribute('aria-disabled', 'true');
    };

    const sync = () => {
      stereo.classList.toggle('is-playing', playing);
      play.setAttribute('aria-pressed', String(playing));
      play.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' my mixtape, warm is when im w u');
    };

    const loadScript = (url) => new Promise((ok, fail) => {
      const el = document.createElement('script');
      el.src = url; el.onload = ok; el.onerror = fail;
      document.head.append(el);
    });

    function load() {
      if (!loading) {
        loading = loadScript('https://w.soundcloud.com/player/api.js').then(() => new Promise((ok, fail) => {
          const frame = document.createElement('iframe');
          frame.className = 'stereo__sc';
          frame.title = 'SoundCloud player for my mixtape';
          frame.allow = 'autoplay';
          frame.tabIndex = -1;
          frame.setAttribute('aria-hidden', 'true');
          frame.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(track) +
            '&auto_play=false&show_artwork=false&visual=false';
          stereo.append(frame);
          const w = window.SC.Widget(frame);
          const giveUp = setTimeout(() => fail(new Error('SoundCloud took too long')), 15000);
          w.bind(window.SC.Widget.Events.READY, () => {
            clearTimeout(giveUp);
            w.setVolume(80);
            w.getDuration((ms) => { total = ms; time.textContent = '00:00 / ' + fmt(total); });
            w.bind(window.SC.Widget.Events.PLAY, () => { playing = true; sync(); });
            w.bind(window.SC.Widget.Events.PAUSE, () => { playing = false; sync(); });
            w.bind(window.SC.Widget.Events.FINISH, () => { playing = false; sync(); });
            let last = -1;
            w.bind(window.SC.Widget.Events.PLAY_PROGRESS, (e) => {
              const s = Math.floor(e.currentPosition / 1000);
              if (s !== last) { last = s; time.textContent = fmt(e.currentPosition) + ' / ' + fmt(total); }
            });
            widget = w;
            ok(w);
          });
        }));
        loading.catch(noMix);
      }
      return loading;
    }

    const toggle = () => {
      if (stereo.classList.contains('is-missing')) return;
      if (widget) { if (playing) widget.pause(); else widget.play(); return; }
      time.textContent = 'load…';
      load().then((w) => w.play(), () => {});
    };
    play.addEventListener('click', toggle);
    stereo.querySelector('[data-stereo-toggle]').addEventListener('click', toggle);
    // Start loading early if someone hovers over the player, so play feels instant.
    play.addEventListener('pointerenter', () => load().catch(() => {}), { once: true });
  }

  /* ---------- Open a file: its contents spill out in front of the desk ---------- */
  const viewer = document.getElementById('viewer');
  if (!viewer || typeof viewer.showModal !== 'function') return;
  const spill = viewer.querySelector('[data-spill]');
  const note = spill.querySelector('.spill__note');
  const zoom = viewer.querySelector('[data-zoom]');
  const tab = note.querySelector('.spill__tab');
  const title = note.querySelector('.viewer__title');
  const text = note.querySelector('.viewer__text');
  const story = note.querySelector('.viewer__story');
  const credit = note.querySelector('.viewer__credit');
  let list = [];
  let current = 0;
  let openBtn = null;
  let media = [];      // the spilled media buttons, in order
  let zoomed = -1;     // index into media, or -1

  // A media name can be a picture ("lori-card"), a clip in assets/work
  // ("video:ap-board") or a YouTube video by its id ("youtube:_mVBISuvDSA").
  const isVideo = (slug) => slug.startsWith('video:');
  const isTube = (slug) => slug.startsWith('youtube:');
  const bare = (slug) => slug.replace(/^(video|youtube):/, '');
  const tubeThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  // youtube-nocookie.com is YouTube's privacy-friendlier player: no tracking
  // cookies until someone actually presses play.
  const tubeSrc = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${calm ? '' : '&autoplay=1'}`;
  // In the open file, pictures use the dithered "-dither" copy so they keep the
  // same crunchy PS2 look as the desk. The close-up uses the sharp "-lg" copy.
  const src = (slug, big) => `assets/work/${slug}${big ? '-lg' : '-dither'}.webp`;
  let tilt = 7;
  const wobble = () => { tilt = (tilt * 9301 + 49297) % 233280; return ((tilt / 233280) - 0.5) * 9; };

  function makeMedia(btn, slug, n, alts) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'spill__item spill__media';
    b.style.setProperty('--r', wobble().toFixed(1) + 'deg');
    const alt = n === 0 ? btn.querySelector('img').alt : (alts[n - 1] || `${btn.dataset.title}, picture ${n + 1}`);
    if (isVideo(slug)) {
      const v = document.createElement('video');
      const s = bare(slug);
      v.src = `assets/work/${s}.mp4`;
      v.poster = `assets/work/${s}-poster.webp`;
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
      v.autoplay = !calm;
      v.setAttribute('aria-label', alt);
      b.append(v);
    } else {
      const i = document.createElement('img');
      i.alt = alt; i.decoding = 'async';
      // Until the picture arrives it has no size, so CSS gives it a stand-in
      // shape (see .spill__media img:not(.is-loaded)) instead of a thin strip.
      const loaded = () => i.classList.add('is-loaded');
      i.addEventListener('load', loaded, { once: true });
      if (isTube(slug)) {
        // On the desk a YouTube video is just its thumbnail with a play button;
        // the actual player only loads once it's clicked (see openZoom).
        b.classList.add('spill__media--tube');
        i.src = tubeThumb(bare(slug));
      } else {
        i.src = src(slug, false);
      }
      if (i.complete && i.naturalWidth) loaded();
      b.append(i);
    }
    b.setAttribute('aria-label', (isTube(slug) ? 'Play: ' : 'Look closer: ') + alt);
    b.dataset.slug = slug;
    b.dataset.alt = alt;
    b.addEventListener('click', () => openZoom(media.indexOf(b)));
    return b;
  }

  // Everything flies out of the card that was clicked (or fades in, in calm mode).
  // This is the "FLIP" trick: the items are already laid out in their final
  // places, so I measure each one, work out how far it is from the card, and
  // animate from there (transform only) back to where it really is.
  function flyOut(from) {
    const items = [...spill.children];
    if (calm || !from || !items[0].animate) return;
    const o = from.getBoundingClientRect();
    const ox = o.left + o.width / 2, oy = o.top + o.height / 2;
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const dx = ox - (r.left + r.width / 2), dy = oy - (r.top + r.height / 2);
      const rot = getComputedStyle(el).getPropertyValue('--r') || '0deg';
      el.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(.2) rotate(${i % 2 ? 30 : -30}deg)`, opacity: 0 },
        { transform: `rotate(${rot})`, opacity: 1 },
      ], { duration: 620, delay: 40 + i * 55, easing: 'cubic-bezier(.3, 1.25, .5, 1)', fill: 'backwards' });
    });
  }

  function show(index, from) {
    current = (index + list.length) % list.length;
    const btn = list[current];
    const slugs = btn.dataset.images.split(/\s+/);
    const alts = (btn.dataset.alts || '').split('|');
    closeZoom();
    tilt = 7 + current;
    tab.textContent = btn.querySelector('.piece__tab')?.textContent || '';
    title.textContent = btn.dataset.title;
    text.textContent = btn.dataset.caption;
    story.textContent = btn.dataset.story || '';
    credit.textContent = btn.dataset.credit || '';
    note.style.setProperty('--r', wobble().toFixed(1) + 'deg');
    media = slugs.map((slug, n) => makeMedia(btn, slug, n, alts));
    // the first picture leads, then the note, then the rest
    spill.replaceChildren(media[0], note, ...media.slice(1));
    spill.dataset.size = slugs.length === 1 ? 'solo' : slugs.length <= 3 ? 'few' : 'many';
    viewer.scrollTop = 0;
    flyOut(from);
    if (openBtn) openBtn.closest('.piece').classList.remove('is-open');
    openBtn = btn;
    btn.closest('.piece').classList.add('is-open');
    // warm the next file's first picture
    const next = list[(current + 1) % list.length];
    if (next) { const s = next.dataset.images.split(/\s+/)[0]; if (!isVideo(s) && !isTube(s)) new Image().src = src(s, false); }
  }

  function openZoom(i) {
    if (i < 0) return;
    zoomed = (i + media.length) % media.length;
    const item = media[zoomed];
    const slug = item.dataset.slug;
    let el;
    if (isVideo(slug)) {
      el = document.createElement('video');
      el.src = `assets/work/${bare(slug)}.mp4`;
      el.poster = `assets/work/${bare(slug)}-poster.webp`;
      el.muted = true; el.loop = true; el.playsInline = true; el.controls = true; el.autoplay = !calm;
      el.setAttribute('aria-label', item.dataset.alt);
    } else if (isTube(slug)) {
      el = document.createElement('iframe');
      el.src = tubeSrc(bare(slug));
      el.title = item.dataset.alt;
      el.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      el.allowFullscreen = true;
    } else {
      el = document.createElement('img');
      el.src = src(slug, true); el.alt = item.dataset.alt;
    }
    zoom.replaceChildren(el);
    zoom.hidden = false;
    if (!calm && el.animate) {
      const a = item.getBoundingClientRect();
      requestAnimationFrame(() => {
        const b = el.getBoundingClientRect();
        if (!b.width) return;
        const s = a.width / b.width;
        el.animate([
          { transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${s})` },
          { transform: 'none' },
        ], { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
        zoom.animate([{ backgroundColor: 'rgba(6,8,12,0)' }, {}], { duration: 300 });
      });
    }
  }
  function closeZoom() {
    if (zoomed < 0) return;
    const back = media[zoomed];
    zoomed = -1;
    zoom.hidden = true;
    zoom.replaceChildren();
    if (back && viewer.open) back.focus({ preventScroll: true });
  }

  function open(btn) {
    list = pieces.filter((p) => !p.hidden).map((p) => p.querySelector('.piece__btn'));
    root.style.overflow = 'hidden';
    viewer.showModal();
    show(list.indexOf(btn), btn);
  }

  // Start fetching a file's pictures as soon as someone hovers over it, presses
  // on it or tabs to it, so they're usually ready by the time it opens.
  const warmed = new Set();
  function warm(btn) {
    if (warmed.has(btn)) return;
    warmed.add(btn);
    btn.dataset.images.split(/\s+/).forEach((s) => {
      if (isVideo(s)) new Image().src = `assets/work/${bare(s)}-poster.webp`;
      else if (isTube(s)) new Image().src = tubeThumb(bare(s));
      else new Image().src = src(s, false);
    });
  }

  pieces.forEach((p) => {
    const btn = p.querySelector('.piece__btn');
    btn.addEventListener('click', () => open(btn));
    ['pointerenter', 'pointerdown', 'focus'].forEach((ev) => btn.addEventListener(ev, () => warm(btn), { passive: true }));
  });

  viewer.addEventListener('close', () => {
    root.style.overflow = '';
    closeZoom();
    spill.querySelectorAll('video').forEach((v) => v.pause());
    if (openBtn) { openBtn.closest('.piece').classList.remove('is-open'); openBtn.focus({ preventScroll: true }); }
  });
  // Esc puts down the zoomed picture first, then the whole file.
  viewer.addEventListener('cancel', (e) => { if (zoomed >= 0) { e.preventDefault(); closeZoom(); } });
  zoom.addEventListener('click', (e) => { if (e.target.tagName !== 'VIDEO') closeZoom(); });
  viewer.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { viewer.close(); return; }
    const step = e.target.closest('[data-step]');
    if (step) { show(current + Number(step.dataset.step)); return; }
    // clicking the empty desk around the contents closes the file
    if (e.target === viewer || e.target === spill) viewer.close();
  });
  viewer.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.target.tagName === 'VIDEO') return;
    e.preventDefault();
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (zoomed >= 0) openZoom(zoomed + d); else show(current + d);
  });

  // Swipe left/right to flick to the next file on phones.
  let sx = null, sy = null;
  spill.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
  spill.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = sy = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  });

  /* ---------- Placeholder links (until I add my handles) ---------- */
  document.querySelectorAll('[data-todo]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (a.dataset.label) return;
    a.dataset.label = a.textContent;
    a.textContent = 'Link coming soon';
    setTimeout(() => { a.textContent = a.dataset.label; delete a.dataset.label; }, 1600);
  }));
})();
