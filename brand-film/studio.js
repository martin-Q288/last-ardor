(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const films = all('.film').map(link => ({
    link, url: link.href, poster: 'brand-film/' + link.dataset.poster + '.jpg',
    name: link.querySelector('b').textContent, product: link.querySelector('p').textContent
  }));
  const wrap = i => (i + films.length) % films.length;
  const number = i => String(i + 1).padStart(2, '0');
  const header = $('header'), burger = $('.burger');
  function menu(open) {
    header.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  burger.onclick = () => menu(!header.classList.contains('open'));
  document.addEventListener('click', e => {
    if (header.classList.contains('open') && !burger.contains(e.target)) menu(false);
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) menu(false);
  });
  const viewer = $('#viewer'), video = $('#viewer video'), fallback = $('.fallback');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reels = all('.reel');
  let index = 0, playing = 0, returnTo;
  function feature(i, motion = true) {
    index = wrap(i);
    for (const reel of reels) {
      const film = films[wrap(index + Number(reel.dataset.role))];
      const img = reel.querySelector('img');
      reel.href = film.url;
      reel.setAttribute('aria-label', film.name + ' 영상 재생');
      if (img.getAttribute('src') !== film.poster) img.src = film.poster;
      if (motion && !reduced.matches && img.animate) {
        img.animate([{opacity:.48,transform:'scale(1.045)'},{opacity:1,transform:'scale(1)'}],{duration:280,easing:'ease-out'});
      }
    }
    if (motion) teaser(index);
    $('.featured b').textContent = films[index].name;
    $('.current').textContent = number(index);
    $('.track i').style.width = ((index + 1) / films.length * 100) + '%';
    $('#announce').textContent = films[index].name + ', 총 ' + films.length + '편 중 ' + (index + 1) + '번째';
  }
  feature(0,false);
  const mini = $('.mini');
  function teaser(i) {
    mini.classList.remove('on');
    mini.pause();
    if (reduced.matches || navigator.connection?.saveData || document.hidden || viewer.open) return;
    mini.muted = true;
    mini.src = films[i].poster.replace('.jpg','-mini.mp4');
    mini.play().catch(()=>mini.classList.remove('on'));
  }
  mini.onplaying = () => mini.classList.add('on');
  mini.onpause = mini.onended = mini.onerror = () => mini.classList.remove('on');
  if ('IntersectionObserver' in window) {
    const observe = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) {mini.pause();return;}
      if (!mini.hasAttribute('src')) teaser(index);
    },{threshold:0.45});
    observe.observe($('.front'));
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)mini.pause()});
  let pendingPlan = null;
  const plan = $('#plan'), choices = all('[data-select]');
  plan.tabIndex = -1;
  function selectPlan(key, navigate) {
    const panel = $('#sheet-'+key);
    if (!panel) return;
    all('.sheet').forEach(item=>{item.hidden = item !== panel;});
    choices.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.select === key)));
    $('#change').textContent = panel.querySelector('.brandline').textContent;
    if (navigate) {
      if (location.hash !== '#plan') history.pushState(null,'','#plan');
      plan.focus({preventScroll:true});
      plan.scrollIntoView({block:'start'});
    }
  }
  choices.forEach(btn=>btn.onclick=()=>selectPlan(btn.dataset.select,false));
  all('[data-preview]').forEach(link=>link.onclick=e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    selectPlan(link.dataset.preview,true);
  });
  $('#see-plan').onclick = () => {
    pendingPlan = films[playing].link.dataset.poster;
    viewer.close();
  };
  all('.month').forEach(el=>el.addEventListener('toggle',()=>{
    el.querySelector('summary span').lastChild.nodeValue = el.open?' 기획안 접기':' 기획안 보기';
  }));
  all('.jump').forEach(btn=>btn.addEventListener('click',()=>{
    const group = btn.closest('.sheet').querySelector('.month');
    group.open = true;
    group.querySelector('summary').focus({preventScroll:true});
    group.scrollIntoView({block:'start'});
  }));

  all('[data-shift]').forEach(b => b.onclick = () => feature(index + Number(b.dataset.shift)));
  function playFilm(i, target, from = 0) {
    playing = wrap(i);
    const film = films[playing];
    if (!viewer.open) {
      returnTo = target;
      viewer.showModal();
      document.documentElement.classList.add('viewing');
    }
    mini.pause();
    video.pause();
    fallback.hidden = true;
    fallback.href = film.url;
    $('#film-name').textContent = film.name + ' · ' + film.product;
    $('#position').textContent = number(playing) + ' / ' + films.length.toString().padStart(2,'0');
    video.poster = film.poster;
    video.src = film.url;
    if (from > 0) video.currentTime = from;
    // The viewer is opened by a tap. Keep the encoded soundtrack and native controls.
    const attempt = video.play();
    if (attempt) attempt.catch(() => {
      if (video.error && video.src === film.url && viewer.open) fallback.hidden = false;
    });
  }
  video.addEventListener('error', () => { if (viewer.open && video.hasAttribute('src')) fallback.hidden = false; });
  all('.film,.reel,.watch,.shot').forEach(link => {
    link.addEventListener('click', e => {
      if (e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey || e.button || !viewer.showModal) return;
      const i = films.findIndex(f => f.url === link.href.split('#')[0]);
      if (i < 0) return;
      e.preventDefault();
      playFilm(i, link, Number(link.hash.slice(3)));
    });
  });
  all('[data-go]').forEach(b => b.onclick = () => playFilm(playing + Number(b.dataset.go)));
  $('#dismiss').onclick = () => viewer.close();
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    document.documentElement.classList.remove('viewing');
    if (pendingPlan) {selectPlan(pendingPlan,true);pendingPlan = null;}
    else if (returnTo) returnTo.focus({preventScroll:true});
    schedule();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
  window.addEventListener('pagehide', () => video.pause());
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) { menu(false);burger.focus(); }
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!dir || e.altKey || e.ctrlKey || e.shiftKey || e.metaKey || e.target === video) return;
    if (viewer.open) { e.preventDefault(); playFilm(playing + dir); }
    else if ($('.showcase').contains(document.activeElement)) { e.preventDefault();feature(index + dir); }
  });
  function swipe(el,shift) {
    let start,ignoreUntil = 0;
    el.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
      if (el === video && start && start.clientY > video.getBoundingClientRect().bottom - 76) start = null;
    }, {passive:true});
    el.addEventListener('touchcancel', () => { start = null; });
    el.addEventListener('touchend', e => {
      if (!start || !e.changedTouches.length) return;
      const dx = start.clientX - e.changedTouches[0].clientX;
      const dy = start.clientY - e.changedTouches[0].clientY;
      start = null;
      if (Math.abs(dx) < 36 || Math.abs(dx) < 1.55 * Math.abs(dy)) return;
      if (e.cancelable) e.preventDefault();
      ignoreUntil = performance.now() + 300;
      shift(Math.sign(dx));
    },{passive:false});
    el.addEventListener('click', e => {
      if (e.detail && performance.now() < ignoreUntil) {e.preventDefault();e.stopPropagation();}
    },true);
  }
  swipe($('.fan'),dir => feature(index + dir));
  swipe(video,dir => playFilm(playing + dir));

  const dock = $('.dock'), actions = $('.actions'), contact = $('#contact');
  const mobile = matchMedia('(max-width:760px)');
  let scheduled = false;
  function updateDock() {
    scheduled = false;
    const show = mobile.matches && actions.getBoundingClientRect().bottom < 8 &&
      contact.getBoundingClientRect().top > window.innerHeight - 10;
    dock.hidden = !show;
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(updateDock); }
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  $('main').addEventListener('toggle',schedule,true);
  updateDock();
})();
