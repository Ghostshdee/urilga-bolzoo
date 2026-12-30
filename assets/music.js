/* Урилгын өгөгдөл, хариу болон дууны нийтлэг удирдлага. */
(() => {
  'use strict';
  const clean = (value, length) => typeof value === 'string' ? value.replace(/[<>"'`&]/g, '').trim().slice(0, length) : '';
  function readGift() {
    const match = location.hash.match(/[#&]d=([A-Za-z0-9_-]{1,2000})/);
    if (!match) return null;
    try {
      const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(match[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
      return { to: clean(raw.to, 24), from: clean(raw.from, 24), ask: clean(raw.ask, 120),
        yt: typeof raw.yt === 'string' && /^[\w-]{11}$/.test(raw.yt) ? raw.yt : '',
        t: Number.isInteger(raw.t) && raw.t >= 0 && raw.t <= 36000 ? raw.t : 0,
        dk: raw.dk === 'corner' ? 'corner' : 'inline', vid: raw.vid !== 0,
        ph: /^\+?[0-9]{6,15}$/.test(raw.ph) ? raw.ph : '',
        ms: typeof raw.ms === 'string' && /^[A-Za-z0-9.]{1,50}$/.test(raw.ms) ? raw.ms : '', when: raw.when !== 0 };
    } catch (_) { return null; }
  }
  const gift = readGift();
  const byId = id => document.getElementById(id);

  function renderAsk(element, text) {
    element.replaceChildren();
    text.split(/\*([^*]+)\*/).forEach((part, i) => {
      if (i % 2) {
        const em = document.createElement('em');
        em.textContent = part;
        element.append(em);
      } else element.append(part);
    });
  }

  /* Тоглоомтой дөрвөн загварын хариу. Дахин эхлэхэд өмнөх сонголтыг хадгалахгүй. */
  function prepareReply(config, text, accepted = false) {
    const message = byId('message'), copy = byId('copy'), send = byId('send');
    const when = byId('when'), heading = byId('replyHeading');
    when.replaceChildren();
    when.hidden = !accepted || !config.when;
    function update(details) {
      message.hidden = copy.disabled = send.disabled = details === null;
      message.textContent = details === null ? '' : text + details + ' — ' + config.to;
      if (heading) heading.textContent = details === null ? 'Хэзээ, хаана уулзах вэ?' : 'Хариу бэлэн боллоо';
      byId('status').textContent = heading && details !== null ? 'Одоогоор хариу илгээгдээгүй.' : '';
      send.textContent = '💬 Мессеж илгээх';
      const link = send.parentElement.querySelector('.reply-messenger');
      if (link) link.hidden = true;
    }
    if (when.hidden) { update(''); return; }

    function field(id, label) {
      const select = document.createElement('select');
      select.id = id;
      select.setAttribute('aria-label', label);
      select.add(new Option(label, ''));
      when.append(select);
      return select;
    }
    const day = field('days', 'Өдрөө сонгоорой');
    const time = field('times', 'Цагаа сонгоорой');
    const place = field('places', 'Газраа сонгоорой');
    const times = ['12:00', '14:00', '17:00', '19:00', '20:00'];
    const weekdays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
    const now = new Date();
    const cutoff = now.getHours() * 60 + now.getMinutes() + 30;
    const late = t => {
      const [hour, minute] = t.split(':').map(Number);
      return hour * 60 + minute < cutoff;
    };
    let today = '';
    for (let i = 0; i < 7; i++) {
      if (!i && times.every(late)) continue;
      const date = new Date(now);
      date.setDate(date.getDate() + i);
      const label = i === 0 ? 'Өнөөдөр' : i === 1 ? 'Маргааш' : weekdays[date.getDay()] + ' гараг';
      const value = label + ', ' + (date.getMonth() + 1) + '-р сарын ' + date.getDate();
      if (!i) today = value;
      day.add(new Option(value, value));
    }
    for (const t of times) time.add(new Option(t, t));
    for (const [label, value] of [['Кино','кино үзэхээр'], ['Кофе','кофе уухаар'], ['Оройн хоол','оройн хоол идэхээр'], ['Алхах','алхахаар']]) {
      place.add(new Option(label, value));
    }
    function refresh() {
      for (const option of time.options) {
        option.disabled = !!option.value && !!day.value && day.value === today && late(option.value);
      }
      if (time.selectedOptions[0]?.disabled) time.value = '';
      update(day.value && time.value && place.value
        ? ' ' + day.value + ', ' + time.value + ' цагт ' + place.value + ' уулзъя.' : null);
    }
    day.onchange = time.onchange = place.onchange = refresh;
    refresh();
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(field);
    field.select();
    try { return document.execCommand('copy'); } catch (_) { return false; }
    finally { field.remove(); }
  }

  function showMessenger(button, messenger) {
    if (!/^[A-Za-z0-9.]{1,50}$/.test(messenger || '')) return;
    let link = button.parentElement.querySelector('.reply-messenger');
    if (!link) {
      link = document.createElement('a');
      link.className = 'reply-messenger';
      button.parentElement.append(link);
    }
    link.href = 'https://m.me/' + messenger;
    link.textContent = 'Мессенжер нээх →';
    link.hidden = false;
  }

  window.InvitationMusic = {
    readGift, renderAsk, prepareReply,
    async copyReply(messenger) {
      const ok = await copyText(byId('message').textContent);
      byId('status').textContent = ok ? 'Хуулагдлаа. Чатандаа буулгаад илгээгээрэй.' : 'Хуулж чадсангүй. Дээрх хариуг удаан дарж сонгоод хуулна уу.';
      if (ok) showMessenger(byId('send'), messenger);
    },
    async sendReply(text, phone, messenger, button) {
      if (/^\+?[0-9]{6,15}$/.test(phone || '')) {
        location.href = 'sms:' + phone + '?&body=' + encodeURIComponent(text); return;
      }
      if (navigator.share) {
        try { await navigator.share({ text }); return; }
        catch (error) { if (error && error.name === 'AbortError') return; }
      }
      const ok = await copyText(text);
      if (button._label == null) button._label = button.innerHTML;
      button.textContent = ok ? 'Хуулагдлаа ✓ — чатандаа буулгаарай' : 'Хуулж чадсангүй — хариугаа гараар сонгоорой';
      if (ok) showMessenger(button, messenger);
    },
    /* Хариу өөрчлөгдвөл илгээх товч дээр өмнөх «Хуулагдлаа ✓» үлдэх ёсгүй */
    freshReply(button) {
      if (!button || button._label == null) return;
      button.innerHTML = button._label;
      button._label = null;
    },
    applyGift(config) {
      /* Нээлттэй загварт өөр урилгын холбоос оруулахад зөвхөн хэш солигдож болно. */
      window.addEventListener?.('hashchange', () => {
        if (gift || readGift()) location.reload();
      });
      if (!gift) {
        const query = new URLSearchParams(location.search);
        const to = clean(query.get('n1'), 24), from = clean(query.get('n2'), 24);
        if (to || from) {
          config.to = to || 'Чи';
          config.from = from || 'Нууц хүн';
        }
        return;
      }
      config.to = gift.to || 'Чи';
      config.from = gift.from || 'Нууц хүн';
      if (gift.ask) config.ask = gift.ask;
      config.phone = gift.ph;
      config.messenger = gift.ms;
      config.when = gift.when;
      Object.assign(config.song, { youtube: gift.yt, start: gift.t, dock: gift.dk, video: gift.vid });
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    const style = (location.pathname.split('/').pop() || 'index.html').replace('.html', '');
    const config = typeof CONFIG !== 'undefined' ? CONFIG : {};
    const song = Object.assign({ youtube: 'rg0KzIXexL8', start: 0, dock: 'inline' }, config.song);
    if (gift) Object.assign(song, { youtube: gift.yt, start: gift.t, dock: gift.dk, video: gift.vid });
    if (!/^[\w-]{11}$/.test(song.youtube)) return;
    const targets = { index: '#reply', envelope: '#letter', scratch: '#plan', stars: '#yay', ticket: '#stage', neon: '#reply', cyber: '#reply', glow: '#card', cafe: '#accepted' };
    const host = document.querySelector(targets[style]) || document.querySelector('main') || document.body;
    const box = document.createElement('section');
    box.id = 'song';
    box.className = 'inv-music music-' + style + (song.dock === 'corner' ? ' music-corner' : '');
    box.hidden = true;
    box.setAttribute('aria-label', 'Манай дуу');
    const captions = { index: 'Бидний цомог', envelope: 'Захидлын дурсамж', scratch: 'Чамд зориулсан бэлэг', stars: 'Оддын дуран', ticket: 'Хамтдаа үзэх кино', neon: '♪ МАНАЙ ДУУ', cyber: 'AUDIO_STREAM', glow: 'Бидний дурсамж', cafe: 'Хоёр хүний радио' };
    box.innerHTML = '<div class="music-controls"><button id="songMin" type="button" aria-expanded="true" aria-controls="songArt" aria-label="Дууг хураах">−</button><button id="songToggle" type="button" aria-label="Дууг түр зогсоох">❚❚</button></div><div id="songArt" class="music-art"><div class="music-decoration" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><p class="music-caption"></p><div id="songFrame"></div><button id="songPlay" type="button" hidden>▶ Дууг сонсох</button><p class="music-note" role="status">Дуу эхлээгүй бол ▶ дарна уу</p></div>';
    box.querySelector('.music-caption').textContent = captions[style] || 'Манай дуу';
    (song.dock === 'corner' ? document.body : host).append(box);
    const frameHost = box.querySelector('#songFrame');
    const art = box.querySelector('#songArt');
    const min = box.querySelector('#songMin');
    const toggle = box.querySelector('#songToggle');
    const retry = box.querySelector('#songPlay');
    let retryTimer;
    function checkPlayback() {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => {
        retry.hidden = collapsed || box.hidden || !!(player && typeof player.getPlayerState === 'function' && player.getPlayerState() === 1);
      }, 2000);
    }
    let frame, player, started = false, playing = false, collapsed = false, pending = false;
    function state(value) {
      playing = value;
      if (value) { clearTimeout(retryTimer); retry.hidden = true; }
      box.classList.toggle('is-playing', value);
      toggle.textContent = value ? '❚❚' : '▶';
      toggle.setAttribute('aria-label', value ? 'Дууг түр зогсоох' : 'Дууг тоглуулах');
    }
    function command(play) {
      pending = play;
      if (player && typeof player.playVideo === 'function') {
        if (play) player.playVideo(); else player.pauseVideo();
      } else if (!play && frame) {
        frameHost.replaceChildren(); frame = null; player = null;
      }
      if (!play) state(false);
    }
    function attachPlayer() {
      if (!frame || player || !window.YT || !YT.Player) return;
      player = new YT.Player(frame, { events: {
        onReady: () => { command(pending && !collapsed && !box.hidden); },
        onStateChange: event => {
          if (event.data === 1 && (collapsed || box.hidden)) { command(false); return; }
          if (event.data === 1) pending = true;
          if (event.data === 0 || event.data === 2) pending = false;
          state(event.data === 1);
        },
        onError: () => { state(false); box.querySelector('.music-note').textContent = 'Энэ дууг тоглуулах боломжгүй байна. Өөр дуу сонгоорой.'; }
      } });
    }
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (previousReady) previousReady(); attachPlayer(); };
    function start() {
      if (started) return;
      started = true;
      box.hidden = false;
      if (song.dock === 'corner') document.body.classList.add('music-reserved');
      createFrame();
    }
    function createFrame() {
      if (frame) { command(true); checkPlayback(); return; }
      pending = true;
      frame = document.createElement('iframe');
      const params = new URLSearchParams({ autoplay: '1', enablejsapi: '1', playsinline: '1', rel: '0', controls: '1', start: String(Number.isInteger(song.start) && song.start >= 0 && song.start <= 36000 ? song.start : 0) });
      if (/^https?:$/.test(location.protocol)) params.set('origin', location.origin);
      frame.src = 'https://www.youtube-nocookie.com/embed/' + song.youtube + '?' + params;
      frame.title = 'Манай дуу — YouTube';
      frame.width = '200'; frame.height = '200';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frameHost.append(frame);
      if (!window.YT) {
        const script = document.createElement('script'); script.src = 'https://www.youtube.com/iframe_api'; document.head.append(script);
      }
      attachPlayer();
      checkPlayback();
    }
    window.InvitationMusic.start = start;
    retry.addEventListener('click', () => {
      if (player && typeof player.playVideo === 'function') { pending = true; player.playVideo(); checkPlayback(); }
      else { frameHost.replaceChildren(); frame = null; player = null; createFrame(); }
    });
    function collapse(value) {
      collapsed = value;
      if (value) { clearTimeout(retryTimer); retry.hidden = true; }
      command(!value);
      /* API ачаалаагүй үед тоглогчийг устгаж, далд дуугарахаас сэргийлнэ. */
      if (value && (!player || typeof player.pauseVideo !== 'function')) {
        frameHost.replaceChildren(); frame = null; player = null;
      }
      art.hidden = value; toggle.hidden = value;
      box.classList.toggle('is-collapsed', value);
      min.textContent = value ? '♪' : '−';
      min.setAttribute('aria-expanded', String(!value));
      min.setAttribute('aria-label', value ? 'Дууг дэлгэж тоглуулах' : 'Дууг хураах');
      if (song.dock === 'corner') document.body.classList.toggle('music-collapsed', value);
      if (!value) createFrame();
    }
    function stop() {
      clearTimeout(retryTimer); retry.hidden = true;
      pending = false;
      if (player && player.destroy) player.destroy();
      frameHost.replaceChildren(); frame = null; player = null;
      started = false; box.hidden = true; collapsed = false; art.hidden = false; toggle.hidden = false;
      box.classList.remove('is-collapsed'); min.textContent = '−'; min.setAttribute('aria-expanded', 'true');
      state(false); document.body.classList.remove('music-reserved', 'music-collapsed');
    }
    min.addEventListener('click', () => collapse(!collapsed));
    toggle.addEventListener('click', () => {
      if (playing || pending) command(false); else createFrame();
    });
    document.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (['again', 'restart', 'cardRestart', 'back', 'return', 'no'].includes(button.id)) stop();
    });
    /* Дэлгэц солигдож тоглогч нуугдвал дууг зогсооно. */
    new MutationObserver(() => {
      if (style === 'stars' && started && song.dock !== 'corner' && !document.getElementById('plan').hidden && box.parentElement !== document.getElementById('plan')) document.getElementById('plan').append(box);
      if (started && !box.hidden && !box.getClientRects().length) stop();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    document.addEventListener('visibilitychange', () => { if (document.hidden) command(false); });
  });
})();
