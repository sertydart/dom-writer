(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Toast ---------- */
  const toast = document.getElementById('toast');
  let toastTimer = 0;
  const showToast = (title, text) => {
    if (!toast) return;
    toast.querySelector('strong').textContent = title;
    toast.querySelector('p').textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 5200);
  };

  /* ---------- Typewriter booking confirmation ---------- */
  const typer = document.getElementById('typer');
  const typerText = document.getElementById('typerText');
  const typerClose = document.getElementById('typerClose');
  const TYPER_MSG = 'Бронирование номера... Ваша заявка принята';
  const TYPER_MS = 4000;
  const TYPER_TYPE_MS = 55;
  let typerHideTimer = 0;
  let typerTypeTimer = 0;
  let typerReturnFocus = null;

  const closeTyper = () => {
    if (!typer || typer.hidden) return;
    clearTimeout(typerHideTimer);
    clearInterval(typerTypeTimer);
    typer.classList.remove('is-in', 'is-typing');
    typer.hidden = true;
    document.body.classList.remove('is-locked');
    if (typerReturnFocus) typerReturnFocus.focus();
  };

  const runTyper = () => {
    if (!typer || !typerText) return;
    typerReturnFocus = document.activeElement;
    clearTimeout(typerHideTimer);
    clearInterval(typerTypeTimer);
    typer.classList.remove('is-in', 'is-typing');
    typer.hidden = false;
    document.body.classList.add('is-locked');
    if (typerClose) typerClose.focus();
    if (reduceMotion) {
      typerText.textContent = TYPER_MSG;
      typer.classList.add('is-in');
    } else {
      typerText.textContent = '';
      // плавное появление текста запускаем на следующем кадре после показа блока
      requestAnimationFrame(() => requestAnimationFrame(() => {
        typer.classList.add('is-in');
        typer.classList.add('is-typing');
      }));
      let i = 0;
      typerTypeTimer = setInterval(() => {
        i += 1;
        typerText.textContent = TYPER_MSG.slice(0, i);
        if (i >= TYPER_MSG.length) {
          clearInterval(typerTypeTimer);
          typer.classList.remove('is-typing');
        }
      }, TYPER_TYPE_MS);
    }
    typerHideTimer = setTimeout(closeTyper, TYPER_MS);
  };

  if (typer) {
    if (typerClose) typerClose.addEventListener('click', closeTyper);
    typer.addEventListener('click', (e) => { if (e.target === typer) closeTyper(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTyper(); });
  }

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- Formats accordion ---------- */
  const formatsRoot = document.querySelector('.formats');
  if (formatsRoot) {
    const heads = [...formatsRoot.querySelectorAll('.format__head')];
    heads.forEach((head) => {
      head.addEventListener('click', () => {
        const item = head.closest('.format');
        const wasOpen = item.classList.contains('is-open');
        formatsRoot.querySelectorAll('.format.is-open').forEach((open) => {
          open.classList.remove('is-open');
          open.querySelector('.format__head').setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          item.classList.add('is-open');
          head.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------- Photo sliders: categories + rooms ---------- */
  const initShots = (root, startIdx = 0) => {
    const imgs = [...root.querySelectorAll('.shots__view img')];
    const thumbs = [...root.querySelectorAll('.shots__thumb')];
    const strip = root.querySelector('[data-shots-thumbs]');
    const counter = root.querySelector('[data-shots-counter]');
    if (imgs.length < 2) return null;
    let idx = 0;

    const show = (next) => {
      idx = (next + imgs.length) % imgs.length;
      imgs.forEach((im, i) => {
        im.classList.toggle('is-active', i === idx);
        im.setAttribute('aria-hidden', String(i !== idx));
      });
      thumbs.forEach((t, i) => {
        t.classList.toggle('is-active', i === idx);
        t.setAttribute('aria-pressed', String(i === idx));
      });
      if (counter) counter.textContent = `${idx + 1} / ${imgs.length}`;
      const active = thumbs[idx];
      if (strip && active) {
        const left = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
        strip.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };

    const prev = root.querySelector('[data-shots-prev]');
    const next = root.querySelector('[data-shots-next]');
    if (prev) prev.addEventListener('click', () => show(idx - 1));
    if (next) next.addEventListener('click', () => show(idx + 1));
    thumbs.forEach((t, i) => t.addEventListener('click', () => show(i)));
    if (startIdx) show(startIdx);
    return show;
  };

  document.querySelectorAll('[data-shots]').forEach((root) => initShots(root));

  /* ---------- Room cards: открытие увеличенной карточки (стекло) ---------- */
  const roomModal = document.getElementById('roomModal');
  if (roomModal) {
    const modalMedia = roomModal.querySelector('[data-room-modal-media]');
    const modalTitle = roomModal.querySelector('#roomModalTitle');
    const modalMeta = roomModal.querySelector('[data-room-modal-meta]');
    const modalBook = roomModal.querySelector('[data-room-modal-book]');
    const modalClose = roomModal.querySelector('[data-room-close]');
    let returnFocus = null;
    let closeTimer = 0;

    const closeRoom = (instant) => {
      if (roomModal.hidden) return;
      clearTimeout(closeTimer);
      const finish = () => {
        roomModal.classList.remove('is-in');
        roomModal.hidden = true;
        modalMedia.textContent = '';
        document.body.classList.remove('is-locked');
        document.body.style.paddingRight = '';
        if (returnFocus) returnFocus.focus({ preventScroll: true });
      };
      if (instant || reduceMotion) { finish(); return; }
      roomModal.classList.remove('is-in');
      closeTimer = setTimeout(finish, 260);
    };

    const openRoom = (card) => {
      const src = card.querySelector('.shots');
      if (!src) return;
      clearTimeout(closeTimer);
      returnFocus = document.activeElement;
      const sourceIdx = [...src.querySelectorAll('.shots__view img')].findIndex((im) => im.classList.contains('is-active'));
      const clone = src.cloneNode(true);
      clone.querySelectorAll('.shots__zoom').forEach((el) => el.remove());
      clone.classList.remove('shots--room');
      clone.classList.add('shots--modal');
      modalMedia.textContent = '';
      modalMedia.appendChild(clone);
      initShots(clone, sourceIdx > 0 ? sourceIdx : 0);
      modalTitle.textContent = card.querySelector('.room__name').textContent.trim();
      modalMeta.textContent = card.querySelector('.room__meta').textContent.trim();
      modalBook.dataset.bookRoom = card.dataset.room;
      // компенсируем исчезающую полосу прокрутки, чтобы страница не дёргалась
      const sbw = window.innerWidth - document.documentElement.clientWidth;
      document.body.style.paddingRight = sbw > 0 ? `${sbw}px` : '';
      document.body.classList.add('is-locked');
      roomModal.hidden = false;
      requestAnimationFrame(() => {
        roomModal.classList.add('is-in');
        if (modalClose) modalClose.focus({ preventScroll: true });
      });
    };

    document.querySelectorAll('.room').forEach((card) => {
      const zoom = card.querySelector('[data-room-open]');
      if (zoom) zoom.addEventListener('click', () => openRoom(card));
      card.addEventListener('click', (e) => {
        if (e.target.closest('a, button')) return;
        openRoom(card);
      });
    });

    // клик по кнопке «Забронировать» в модалке сначала закрывает её, затем срабатывает общий обработчик data-book-room
    modalBook.addEventListener('click', () => closeRoom(true));
    roomModal.querySelectorAll('[data-room-close]').forEach((el) => el.addEventListener('click', () => closeRoom()));
    roomModal.addEventListener('click', (e) => { if (e.target === roomModal) closeRoom(); });
    roomModal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const focusables = [...roomModal.querySelectorAll('button, a[href]')].filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !roomModal.hidden) {
        e.preventDefault();
        closeRoom();
      }
    });
  }

  /* ---------- Gallery: pinned horizontal scroll + drag ---------- */
  const galleryRoot = document.querySelector('[data-works]');
  if (galleryRoot) {
    const pin = galleryRoot.querySelector('.gallery__pin');
    const viewport = galleryRoot.querySelector('[data-works-viewport]');
    const track = galleryRoot.querySelector('[data-works-track]');
    const bar = galleryRoot.querySelector('[data-works-progress]');
    const counter = galleryRoot.querySelector('[data-works-counter]');
    const cards = [...track.children];
    const pad2 = (n) => String(n).padStart(2, '0');

    let max = 0;
    let pinned = false;
    let raf = 0;
    let lastIndex = -1;

    const setCounter = (index) => {
      if (!counter || index === lastIndex) return;
      lastIndex = index;
      counter.textContent = `${pad2(index + 1)} / ${pad2(cards.length)}`;
    };

    const update = () => {
      raf = 0;
      if (!pinned) return;
      const rect = galleryRoot.getBoundingClientRect();
      const progress = Math.min(Math.max(-rect.top / (max || 1), 0), 1);
      track.style.transform = `translate3d(${-progress * max}px, 0, 0)`;
      if (bar) bar.style.width = `${progress * 100}%`;
      setCounter(Math.round(progress * (cards.length - 1)));
    };

    const requestUpdate = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const measure = () => {
      galleryRoot.style.height = '';
      track.style.transform = '';
      pinned = innerWidth > 900 && !reduceMotion;
      if (!pinned) {
        max = 0;
        if (bar) bar.style.width = '';
        setCounter(0);
        return;
      }
      const padLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      max = Math.max(0, track.scrollWidth - (viewport.clientWidth - padLeft));
      galleryRoot.style.height = `${pin.offsetHeight + max}px`;
      update();
    };

    // В закреплённом режиме драг двигает страницу (лента едет за скроллом), на мобильных — сам viewport
    let down = false;
    let moved = false;
    let startX = 0;
    let startScroll = 0;
    let startLeft = 0;

    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startScroll = scrollY;
      startLeft = viewport.scrollLeft;
      track.classList.add('is-dragging');
      track.setPointerCapture(e.pointerId);
    });

    track.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      if (pinned) scrollTo({ top: startScroll - dx, behavior: 'instant' });
      else viewport.scrollLeft = startLeft - dx;
    });

    const endDrag = () => {
      if (!down) return;
      down = false;
      track.classList.remove('is-dragging');
    };

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('click', (e) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }, true);
    track.addEventListener('dragstart', (e) => e.preventDefault());

    addEventListener('scroll', requestUpdate, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  }

  /* ---------- Events: карточки-события разлетаются, как на Claude (заглушка) ---------- */
  const eventsRoot = document.querySelector('[data-events]');
  if (eventsRoot) {
    const deck = eventsRoot.querySelector('[data-event-deck]');
    const cards = deck ? [...deck.querySelectorAll('.event-card')] : [];
    const info = {
      root: eventsRoot.querySelector('[data-events-info]'),
      tag: eventsRoot.querySelector('[data-event-tag]'),
      date: eventsRoot.querySelector('[data-event-date]'),
      title: eventsRoot.querySelector('[data-event-title]'),
      desc: eventsRoot.querySelector('[data-event-desc]'),
      count: eventsRoot.querySelector('[data-event-count]')
    };

    if (cards.length > 1) {
      const SLOTS = [
        { x: 0, y: 0, r: 0, s: 1 },
        { x: -34, y: -18, r: -5, s: .95 },
        { x: 38, y: -34, r: 5, s: .9 },
        { x: -16, y: -50, r: -2.5, s: .85 }
      ];
      const FLY_MS = 720;
      const AUTO_MS = 4600;
      const pad2 = (n) => String(n).padStart(2, '0');
      let order = cards.slice();
      let busy = false;
      let timer = 0;
      let swapTimer = 0;
      let inView = false;
      let hovered = false;

      const setInfo = (card, animate) => {
        const apply = () => {
          info.tag.textContent = card.dataset.tag;
          info.date.textContent = card.dataset.date;
          info.title.textContent = card.dataset.title;
          info.desc.textContent = card.dataset.desc;
          info.count.textContent = `${pad2(cards.indexOf(card) + 1)} / ${pad2(cards.length)}`;
          info.root.classList.remove('is-swapping');
        };
        clearTimeout(swapTimer);
        if (!animate || reduceMotion) { apply(); return; }
        info.root.classList.add('is-swapping');
        swapTimer = setTimeout(apply, 180);
      };

      const layout = () => {
        order.forEach((card, depth) => {
          if (card.classList.contains('is-leaving')) {
            card.classList.remove('is-front');
            card.setAttribute('inert', '');
            card.setAttribute('aria-hidden', 'true');
            card.style.zIndex = String(cards.length + 1);
            return;
          }
          const slot = SLOTS[Math.min(depth, SLOTS.length - 1)];
          card.style.setProperty('--tx', `${slot.x}px`);
          card.style.setProperty('--ty', `${slot.y}px`);
          card.style.setProperty('--rot', `${slot.r}deg`);
          card.style.setProperty('--sc', String(slot.s));
          card.style.setProperty('--op', depth < SLOTS.length ? '1' : '0');
          card.style.zIndex = String(cards.length - depth);
          card.classList.toggle('is-front', depth === 0);
          if (depth === 0) {
            card.removeAttribute('inert');
            card.removeAttribute('aria-hidden');
          } else {
            card.setAttribute('inert', '');
            card.setAttribute('aria-hidden', 'true');
          }
        });
      };

      const stop = () => { clearTimeout(timer); timer = 0; };
      const schedule = () => {
        stop();
        if (reduceMotion || !inView || hovered || document.hidden || busy) return;
        timer = setTimeout(() => flyFront(), AUTO_MS);
      };

      const flyFront = (forced) => {
        if (busy) return;
        stop();
        const card = order[0];
        const flies = ['left', 'right', 'up'];
        const fly = forced || (reduceMotion ? 'left' : flies[Math.floor(Math.random() * flies.length)]);
        busy = true;
        card.dataset.fly = fly;
        card.classList.add('is-leaving');
        order.push(order.shift());
        layout();
        setInfo(order[0], true);
        setTimeout(() => {
          card.classList.add('is-reset');
          card.classList.remove('is-leaving');
          layout();
          void card.offsetWidth;
          card.classList.remove('is-reset');
          busy = false;
          schedule();
        }, reduceMotion ? 0 : FLY_MS);
      };

      const showPrev = () => {
        if (busy) return;
        stop();
        order.unshift(order.pop());
        layout();
        setInfo(order[0], true);
        schedule();
      };

      const nextBtn = eventsRoot.querySelector('[data-event-next]');
      const prevBtn = eventsRoot.querySelector('[data-event-prev]');
      if (nextBtn) nextBtn.addEventListener('click', () => flyFront());
      if (prevBtn) prevBtn.addEventListener('click', showPrev);

      // свайп/драг верхней карточки
      let drag = null;
      deck.addEventListener('pointerdown', (e) => {
        if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const card = e.target.closest('.event-card');
        if (!card || card !== order[0]) return;
        drag = { card, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, active: false };
        card.setPointerCapture(e.pointerId);
      });

      deck.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag.dx = e.clientX - drag.x;
        drag.dy = e.clientY - drag.y;
        if (!drag.active) {
          if (Math.abs(drag.dx) < 8 && Math.abs(drag.dy) < 8) return;
          drag.active = true;
          stop();
          drag.card.classList.add('is-dragging');
        }
        const rot = Math.max(-16, Math.min(16, drag.dx * .06));
        drag.card.style.setProperty('--tx', `${drag.dx}px`);
        drag.card.style.setProperty('--ty', `${drag.dy * .35}px`);
        drag.card.style.setProperty('--rot', `${rot}deg`);
      });

      const endDrag = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const { card, dx, dy, active } = drag;
        drag = null;
        if (!active) return;
        card.classList.remove('is-dragging');
        if (Math.abs(dx) > 80 || Math.abs(dy) > 110) {
          flyFront(Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : 'up');
        } else {
          layout();
          schedule();
        }
      };
      deck.addEventListener('pointerup', endDrag);
      deck.addEventListener('pointercancel', endDrag);

      // пауза автопрокрутки при наведении/фокусе и вне экрана
      eventsRoot.addEventListener('pointerenter', () => { hovered = true; stop(); });
      eventsRoot.addEventListener('pointerleave', () => { hovered = false; schedule(); });
      eventsRoot.addEventListener('focusin', () => { hovered = true; stop(); });
      eventsRoot.addEventListener('focusout', () => { hovered = false; schedule(); });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop(); else schedule();
      });

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          inView = entries[0].isIntersecting;
          if (inView) schedule(); else stop();
        }, { threshold: 0.35 });
        io.observe(eventsRoot);
      } else {
        inView = true;
        schedule();
      }

      layout();
      setInfo(order[0], false);
    }
  }

  /* ---------- Calendar + booking ---------- */
  const form = document.getElementById('bookForm');
  const calendarRoot = document.getElementById('calendar');
  if (form && calendarRoot) {
    const grid = document.getElementById('calGrid');
    const monthLabel = document.getElementById('calMonth');
    const prevBtn = calendarRoot.querySelector('[data-cal-prev]');
    const nextBtn = calendarRoot.querySelector('[data-cal-next]');
    const viewBtns = [...calendarRoot.querySelectorAll('[data-cal-view]')];
    const formatSelect = document.getElementById('formatSelect');
    const roomSelect = document.getElementById('roomSelect');
    const nameInput = document.getElementById('nameInput');
    const phoneInput = document.getElementById('phoneInput');
    const sumPrice = document.getElementById('sumPrice');
    const sumTotal = document.getElementById('sumTotal');
    const breakdown = document.getElementById('breakdown');

    const FORMATS = {
      'standard-plus': { label: 'Стандарт+', rate: 4500 },
      comfort: { label: 'Комфорт', rate: 5000 },
      standard: { label: 'Стандарт', rate: 4000 }
    };
    // все конкретные номера относятся к категории «Комфорт»
    const ROOMS = {
      'room-8': { label: 'Номер 8' },
      'room-9': { label: 'Номер 9' },
      'room-10': { label: 'Номер 10 Ахматовой' },
      'room-11': { label: 'Номер 11' },
      'room-12': { label: 'Номер 12' }
    };

    const formatKey = () => (FORMATS[formatSelect.value] ? formatSelect.value : 'comfort');
    const syncRoom = () => {
      if (roomSelect) roomSelect.disabled = formatKey() !== 'comfort';
    };
    const currentChoice = () => {
      const key = formatKey();
      const f = FORMATS[key];
      if (key === 'comfort' && roomSelect) {
        const room = ROOMS[roomSelect.value] || ROOMS['room-8'];
        return { label: `${room.label} · ${f.label}`, rate: f.rate };
      }
      return { label: f.label, rate: f.rate };
    };

    const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
      'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    const MONTHS_NOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
      'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

    const dayMs = 86400000;
    const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const addDays = (d, n) => {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    };
    const startOfWeek = (d) => {
      const x = startOfDay(d);
      return addDays(x, -((x.getDay() + 6) % 7));
    };
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const sameDay = (a, b) => Boolean(a && b && a.getTime() === b.getTime());
    const money = (n) => n.toLocaleString('ru-RU') + ' ₽';

    const plural = (n, one, few, many) => {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return one;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
      return many;
    };

    const today = startOfDay(new Date());
    let view = new Date(today.getFullYear(), today.getMonth(), 1);
    let mode = 'month';
    let checkIn = null;
    let checkOut = null;

    /* Заглушка занятости: потом заменяется ответом Google Apps Script */
    const bookedCache = new Map();
    const bookedSet = (year, month) => {
      const key = `${year}-${month}`;
      if (!bookedCache.has(key)) {
        const set = new Set();
        const days = new Date(year, month + 1, 0).getDate();
        for (let day = 1; day <= days; day++) {
          const seed = (year * 13 + month * 7 + day * 5) % 17;
          if (seed === 0 || seed === 5 || seed === 11) set.add(day);
        }
        bookedCache.set(key, set);
      }
      return bookedCache.get(key);
    };
    const isBooked = (d) => bookedSet(d.getFullYear(), d.getMonth()).has(d.getDate());

    const rangeHasBooked = (a, b) => {
      for (let d = addDays(a, 1); d < b; d = addDays(d, 1)) {
        if (isBooked(d)) return true;
      }
      return false;
    };

    const fmtDate = (d) => {
      const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
      return d.getFullYear() === today.getFullYear() ? base : `${base} ${d.getFullYear()}`;
    };

    const rangeLabel = () => {
      if (!checkIn || !checkOut) return '';
      if (checkIn.getMonth() === checkOut.getMonth() && checkIn.getFullYear() === checkOut.getFullYear()) {
        return `${checkIn.getDate()}–${checkOut.getDate()} ${MONTHS[checkIn.getMonth()]}`;
      }
      return `${fmtDate(checkIn)} — ${fmtDate(checkOut)}`;
    };

    const weekLabel = (monday) => {
      const sunday = addDays(monday, 6);
      if (monday.getMonth() === sunday.getMonth()) {
        return `${monday.getDate()}–${sunday.getDate()} ${MONTHS[monday.getMonth()]} ${monday.getFullYear()}`;
      }
      return `${monday.getDate()} ${MONTHS[monday.getMonth()]} — ${sunday.getDate()} ${MONTHS[sunday.getMonth()]} ${sunday.getFullYear()}`;
    };

    const dayCell = (date) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calendar__day';
      btn.dataset.iso = iso(date);
      btn.textContent = String(date.getDate());

      const past = date < today;
      const booked = isBooked(date);

      if (past) {
        btn.classList.add('calendar__day--past');
        btn.disabled = true;
      }
      if (booked) {
        btn.classList.add('calendar__day--booked');
        btn.disabled = true;
        btn.title = 'Занято';
      }
      if (sameDay(date, today)) btn.classList.add('calendar__day--today');
      if (sameDay(date, checkIn)) btn.classList.add('calendar__day--start');
      if (sameDay(date, checkOut)) btn.classList.add('calendar__day--end');
      if (checkIn && checkOut && date > checkIn && date < checkOut) {
        btn.classList.add('calendar__day--in-range');
      }

      const status = booked ? 'занято' : past ? 'прошедшая дата' : 'свободно';
      btn.setAttribute('aria-label', `${date.getDate()} ${MONTHS[date.getMonth()]}, ${status}`);
      return btn;
    };

    const render = () => {
      grid.innerHTML = '';
      viewBtns.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.calView === mode));
      });

      if (mode === 'week') {
        const monday = startOfWeek(view);
        monthLabel.textContent = weekLabel(monday);
        prevBtn.disabled = monday <= startOfWeek(today);
        for (let i = 0; i < 7; i++) {
          grid.appendChild(dayCell(addDays(monday, i)));
        }
        return;
      }

      const first = new Date(view.getFullYear(), view.getMonth(), 1);
      monthLabel.textContent = `${MONTHS_NOM[first.getMonth()]} ${first.getFullYear()}`;
      prevBtn.disabled = first <= new Date(today.getFullYear(), today.getMonth(), 1);

      const offset = (first.getDay() + 6) % 7;
      const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      const cells = Math.ceil((offset + days) / 7) * 7;

      for (let i = 0; i < cells; i++) {
        if (i < offset || i >= offset + days) {
          const empty = document.createElement('span');
          empty.className = 'calendar__day calendar__day--empty';
          grid.appendChild(empty);
        } else {
          grid.appendChild(dayCell(new Date(first.getFullYear(), first.getMonth(), i - offset + 1)));
        }
      }
    };

    const nights = () => (checkIn && checkOut ? Math.round((checkOut - checkIn) / dayMs) : 0);

    const updateSummary = () => {
      const c = currentChoice();
      const n = nights();

      if (n > 0) {
        const total = c.rate * n;
        sumPrice.textContent = money(total);
        sumTotal.textContent = `${rangeLabel()} · ${n} ${plural(n, 'ночь', 'ночи', 'ночей')}`;
        breakdown.innerHTML = `
          <li><span>${c.label} · ${money(c.rate)} / сутки</span><span>${n} ${plural(n, 'ночь', 'ночи', 'ночей')}</span></li>
          <li><span>Итого</span><span>${money(total)}</span></li>`;
      } else if (checkIn) {
        sumPrice.textContent = '—';
        sumTotal.textContent = `Заезд ${fmtDate(checkIn)} · выберите дату выезда`;
        breakdown.innerHTML = '';
      } else {
        sumPrice.textContent = '—';
        sumTotal.textContent = 'Выберите даты в календаре';
        breakdown.innerHTML = '';
      }
    };

    const selectDate = (date) => {
      if (date < today || isBooked(date)) return;

      if (!checkIn || checkOut) {
        checkIn = date;
        checkOut = null;
      } else if (date <= checkIn) {
        checkIn = date;
        checkOut = null;
      } else if (rangeHasBooked(checkIn, date)) {
        showToast('Эти даты заняты', 'В выбранном промежутке есть занятые дни. Выберите другие даты.');
        checkIn = date;
        checkOut = null;
      } else {
        checkOut = date;
      }

      render();
      updateSummary();
    };

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.calendar__day');
      if (!btn || btn.disabled || !btn.dataset.iso) return;
      const [y, m, d] = btn.dataset.iso.split('-').map(Number);
      selectDate(new Date(y, m - 1, d));
    });

    prevBtn.addEventListener('click', () => {
      view = mode === 'week'
        ? addDays(view, -7)
        : new Date(view.getFullYear(), view.getMonth() - 1, 1);
      render();
    });

    nextBtn.addEventListener('click', () => {
      view = mode === 'week'
        ? addDays(view, 7)
        : new Date(view.getFullYear(), view.getMonth() + 1, 1);
      render();
    });

    viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.calView;
        if (next === mode) return;
        mode = next;
        if (mode === 'week') {
          const base = checkIn || (view > today ? view : today);
          view = startOfWeek(base);
        } else {
          const base = checkIn || view;
          view = new Date(base.getFullYear(), base.getMonth(), 1);
        }
        render();
      });
    });

    formatSelect.addEventListener('change', () => {
      syncRoom();
      updateSummary();
    });

    if (roomSelect) {
      roomSelect.addEventListener('change', () => {
        formatSelect.value = 'comfort';
        syncRoom();
        updateSummary();
      });
    }

    phoneInput.addEventListener('input', () => {
      let digits = phoneInput.value.replace(/\D/g, '');
      if (digits.startsWith('8')) digits = '7' + digits.slice(1);
      if (!digits.startsWith('7')) digits = '7' + digits;
      digits = digits.slice(0, 11);
      let out = '+7';
      if (digits.length > 1) out += ' ' + digits.slice(1, 4);
      if (digits.length > 4) out += ' ' + digits.slice(4, 7);
      if (digits.length > 7) out += '-' + digits.slice(7, 9);
      if (digits.length > 9) out += '-' + digits.slice(9, 11);
      phoneInput.value = digits.length > 1 ? out : '';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const c = currentChoice();
      const n = nights();

      if (n < 1) {
        showToast('Выберите даты', 'Отметьте заезд и выезд в календаре — занятые дни подсвечены красным.');
        return;
      }
      if (!nameInput.value.trim()) {
        showToast('Как вас зовут?', 'Укажите имя, чтобы мы знали, к кому обращаться.');
        nameInput.focus();
        return;
      }
      if (phoneInput.value.replace(/\D/g, '').length < 11) {
        showToast('Проверьте телефон', 'Введите номер в формате +7 999 123-45-67.');
        phoneInput.focus();
        return;
      }

      showToast('Заявка отправлена', `${c.label} · ${rangeLabel()} · ${n} ${plural(n, 'ночь', 'ночи', 'ночей')}. Мы свяжемся с вами и подтвердим бронь.`);
      runTyper();
      form.reset();
      checkIn = null;
      checkOut = null;
      syncRoom();
      render();
      updateSummary();
    });

    document.querySelectorAll('[data-book-format]').forEach((link) => {
      link.addEventListener('click', () => {
        formatSelect.value = link.dataset.bookFormat;
        syncRoom();
        updateSummary();
      });
    });

    document.querySelectorAll('[data-book-room]').forEach((link) => {
      link.addEventListener('click', () => {
        formatSelect.value = 'comfort';
        if (roomSelect) roomSelect.value = link.dataset.bookRoom;
        syncRoom();
        updateSummary();
      });
    });

    syncRoom();
    render();
    updateSummary();
  }

  /* ---------- Cookie banner ---------- */
  const cookieBanner = document.getElementById('cookieBanner');
  const cookieAccept = document.getElementById('cookieAccept');
  if (cookieBanner && cookieAccept) {
    let accepted = false;
    try { accepted = localStorage.getItem('dom-pisateley-cookie') === '1'; } catch (e) { /* приватный режим */ }
    cookieBanner.hidden = accepted;
    cookieAccept.addEventListener('click', () => {
      cookieBanner.hidden = true;
      try { localStorage.setItem('dom-pisateley-cookie', '1'); } catch (e) { /* приватный режим */ }
    });
  }

  /* ---------- 2GIS map (tiles) ---------- */
  const mapEl = document.getElementById('map');
  if (mapEl) {
    const MAP_LON = 29.8094;
    const MAP_LAT = 60.18098;
    const TILE_HOSTS = ['tile0', 'tile1', 'tile3'];
    const TILE = (x, y, z) => `https://${TILE_HOSTS[(x + y) % TILE_HOSTS.length]}.maps.2gis.com/tiles?x=${x}&y=${y}&z=${z}`;
    const tilesEl = mapEl.querySelector('[data-map-tiles]');
    const markerEl = mapEl.querySelector('[data-map-marker]');
    const state = { z: 15, cx: 0, cy: 0 };

    const lonToX = (lon, z) => ((lon + 180) / 360) * 256 * Math.pow(2, z);
    const latToY = (lat, z) => {
      const r = (lat * Math.PI) / 180;
      return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 256 * Math.pow(2, z);
    };

    state.cx = lonToX(MAP_LON, state.z);
    state.cy = latToY(MAP_LAT, state.z);

    const render = () => {
      const w = mapEl.clientWidth;
      const h = mapEl.clientHeight;
      const size = 256;
      const count = Math.pow(2, state.z);
      const left = state.cx - w / 2;
      const top = state.cy - h / 2;
      const x0 = Math.floor(left / size);
      const x1 = Math.floor((left + w) / size);
      const y0 = Math.floor(top / size);
      const y1 = Math.floor((top + h) / size);
      let html = '';
      for (let tx = x0; tx <= x1; tx++) {
        for (let ty = y0; ty <= y1; ty++) {
          if (ty < 0 || ty >= count) continue;
          const wrapX = ((tx % count) + count) % count;
          html += `<img src="${TILE(wrapX, ty, state.z)}" alt="" loading="lazy" draggable="false" style="left:${tx * size - left}px;top:${ty * size - top}px">`;
        }
      }
      tilesEl.innerHTML = html;
      if (markerEl) {
        tilesEl.appendChild(markerEl);
        markerEl.style.left = `${lonToX(MAP_LON, state.z) - left}px`;
        markerEl.style.top = `${latToY(MAP_LAT, state.z) - top}px`;
      }
    };

    let start = null;
    mapEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-map-zoom]')) return;
      start = { x: e.clientX, y: e.clientY, cx: state.cx, cy: state.cy };
      mapEl.classList.add('is-dragging');
      mapEl.setPointerCapture(e.pointerId);
    });
    mapEl.addEventListener('pointermove', (e) => {
      if (!start) return;
      tilesEl.style.transform = `translate(${e.clientX - start.x}px, ${e.clientY - start.y}px)`;
    });
    const endPan = (e) => {
      if (!start) return;
      state.cx = start.cx - (e.clientX - start.x);
      state.cy = start.cy - (e.clientY - start.y);
      start = null;
      tilesEl.style.transform = '';
      mapEl.classList.remove('is-dragging');
      render();
    };
    mapEl.addEventListener('pointerup', endPan);
    mapEl.addEventListener('pointercancel', endPan);

    mapEl.querySelectorAll('[data-map-zoom]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.mapZoom);
        const next = Math.min(18, Math.max(12, state.z + dir));
        if (next === state.z) return;
        const ratio = Math.pow(2, next - state.z);
        state.z = next;
        state.cx *= ratio;
        state.cy *= ratio;
        render();
      });
    });

    render();
    window.addEventListener('resize', render);
  }
})();
