{
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Time in Pakistan */
  const showTime = () => {
    $('#clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' }) + ' in Pakistan';
  };
  showTime();
  setInterval(showTime, 15000);

  /* The skills stop turning while they are off screen */
  new IntersectionObserver(([e]) => $('#orbit').classList.toggle('away', !e.isIntersecting)).observe($('#orbit'));

  /* Light and dark */
  const mode = $('#mode');
  const setMode = m => {
    root.dataset.mode = m;
    mode.setAttribute('aria-pressed', m === 'dark');
    $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  };
  setMode(root.dataset.mode);
  mode.addEventListener('click', () => {
    setMode(root.dataset.mode === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('mode', root.dataset.mode); } catch { /* storage can be blocked */ }
  });

  /* Menu on small screens */
  const bar = $('#bar'), menu = $('#menu');
  const openMenu = on => { bar.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
  menu.addEventListener('click', () => openMenu(!bar.classList.contains('open')));
  $$('#nav a').forEach(a => a.addEventListener('click', () => openMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) { openMenu(false); menu.focus(); } });
  document.addEventListener('click', e => { if (!bar.contains(e.target)) openMenu(false); });

  /* Links inside the page. Handled here so they also work inside a preview frame. */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const to = $(a.getAttribute('href'));
    e.preventDefault();
    if (to.id === 'top') scrollTo(0, 0); else to.scrollIntoView();
    to.tabIndex = -1;
    to.focus({ preventScroll: true });
  }));

  /* How far down the page, and which section is on screen */
  const links = $$('#nav a').map(a => [a, $(a.getAttribute('href'))]);
  const onScroll = () => {
    root.style.setProperty('--read', Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)));
    const now = links.filter(([, s]) => s.getBoundingClientRect().top < innerHeight * .4).pop();
    links.forEach(([a, s]) => a.classList.toggle('here', !!now && s === now[1]));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Arrive once, neighbours a moment apart */
  const seen = new IntersectionObserver(list => {
    list.filter(e => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--wait', i * .09 + 's');
      e.target.classList.add('in');
      seen.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(x => seen.observe(x));
  const start = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('run'); start.unobserve(e.target); }
  }), { rootMargin: '0px 0px -25% 0px' });
  [$('#flow'), $('#steps')].forEach(x => start.observe(x));

  /* Details on small screens */
  $$('.fold').forEach(b => {
    const body = b.closest('.card').querySelector('.foldable'), more = b.textContent;
    b.addEventListener('click', () => {
      const on = body.classList.toggle('open');
      b.setAttribute('aria-expanded', on);
      b.textContent = on ? 'Show less' : more;
    });
  });

  /* JobPilot screens: change on their own until someone chooses */
  const tabs = $$('[role=tab]'), slides = $$('.slide');
  let at = 0, timer = 0, chosen = still;
  const pick = i => {
    slides.forEach((s, n) => s.classList.toggle('on', n === i));
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === i); t.tabIndex = n === i ? 0 : -1; });
    $('#view').setAttribute('aria-labelledby', tabs[i].id);
    at = i;
  };
  const choose = i => { chosen = true; clearInterval(timer); pick(i); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => choose(i));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      choose((i + step + 4) % 4);
      tabs[at].focus();
    });
  });
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting && !chosen) timer = setInterval(() => pick((at + 1) % 4), 4000);
  }, { threshold: .5 }).observe($('#view'));
  let from = 0, swiped = false;
  $('#view').addEventListener('touchstart', e => { from = e.touches[0].clientX; swiped = false; }, { passive: true });
  $('#view').addEventListener('touchend', e => {
    const by = from - e.changedTouches[0].clientX;
    if (Math.abs(by) > 45) { swiped = true; choose(Math.min(3, Math.max(0, at + Math.sign(by)))); }
  });

  /* Larger screenshot */
  const zoom = $('#zoom');
  $$('.shot').forEach(b => b.addEventListener('click', () => {
    if (swiped) { swiped = false; return; }
    const img = [...(b.querySelector('.slide.on') || b).querySelectorAll('img')].find(x => x.offsetWidth);
    Object.assign(zoom.querySelector('img'), { src: img.currentSrc, alt: img.alt });
    root.style.overflow = 'hidden';
    zoom.showModal();
  }));
  zoom.addEventListener('click', () => zoom.close());
  zoom.addEventListener('close', () => { root.style.overflow = ''; });

  /* Email: phones open their mail app. Many computers have none set up, so there the button opens Gmail. */
  const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=nayabzahra2509@gmail.com';
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) $$('a[href^="mailto:"]').forEach(a => Object.assign(a, { href: gmail, target: '_blank', rel: 'noopener' }));
  $$('a[href^="mailto:"]').forEach(a => a.addEventListener('click', () => {
    $('#said').innerHTML = `Did no mail app open? <a href="${gmail}" target="_blank" rel="noopener">Write in Gmail</a>`;
  }));
}
