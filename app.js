'use strict';

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotion = motionPreference.matches;
const videos = [...document.querySelectorAll('video[data-video]')];
const preferenceKey = 'portfolio-autoplay';
let autoplay = false;
let savedPreference;
try { savedPreference = localStorage.getItem(preferenceKey); } catch { /* Private browsing. */ }

const visibleVideos = new Set();
const hoveredVideos = new Set();

function updatePlayback(video) {
  if (document.hidden || !visibleVideos.has(video) || !(autoplay || hoveredVideos.has(video))) {
    video.pause();
    return;
  }
  if (!video.hasAttribute('src')) video.src = video.dataset.video;
  video.muted = true;
  if (video.paused) {
    // A user gesture can retry playback when the browser blocks autoplay.
    video.play().catch(() => {});
  }
}

function applyPreference(allow) {
  autoplay = allow && !motionPreference.matches;
  videos.forEach(updatePlayback);
}

function showPreferences() {
  if (document.querySelector('.preferences')) return;
  const panel = document.createElement('aside');
  panel.className = 'preferences';
  panel.setAttribute('aria-labelledby', 'preferences-title');
  panel.innerHTML = `
    <h2 id="preferences-title">Privacy Settings</h2>
    <p>Choose whether portfolio videos play automatically as you scroll. Your preference is saved in this browser.</p>
    <div id="preference-details" hidden><label><input type="checkbox"> Allow automatic video playback</label></div>
    <footer><button type="button" aria-controls="preference-details" aria-expanded="false">More Information</button>
    <button type="button" data-choice="save">Save Settings</button><button type="button" data-choice="deny">Deny</button>
    <button type="button" data-choice="allow">Accept All</button></footer>`;
  document.body.append(panel);
  const details = panel.querySelector('#preference-details');
  const checkbox = details.querySelector('input');
  checkbox.checked = autoplay;
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (!button.dataset.choice) {
      details.hidden = !details.hidden;
      button.setAttribute('aria-expanded', String(!details.hidden));
      return;
    }
    const allow = button.dataset.choice === 'allow' || (button.dataset.choice === 'save' && checkbox.checked);
    savedPreference = allow ? 'allow' : 'deny';
    try { localStorage.setItem(preferenceKey, savedPreference); } catch { /* Session-only preference. */ }
    applyPreference(allow);
    panel.remove();
  });
}

applyPreference(savedPreference !== 'deny');
if (savedPreference == null) showPreferences();

const playbackObserver = new IntersectionObserver(entries => {
  for (const {target: video, isIntersecting} of entries) {
    if (isIntersecting) visibleVideos.add(video);
    else {
      visibleVideos.delete(video);
      hoveredVideos.delete(video);
    }
    updatePlayback(video);
  }
});

for (const video of videos) {
  const frame = video.parentElement;
  playbackObserver.observe(video);
  frame.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    hoveredVideos.add(video);
    updatePlayback(video);
  });
  frame.addEventListener('pointerleave', () => {
    hoveredVideos.delete(video);
    updatePlayback(video);
  });
  frame.addEventListener('click', () => {
    hoveredVideos.add(video);
    updatePlayback(video);
  });
}
document.addEventListener('visibilitychange', () => videos.forEach(updatePlayback));
motionPreference.addEventListener('change', () => applyPreference(savedPreference !== 'deny'));

const portrait = document.querySelector('#comp-mjslxcfl');
if (portrait) {
  let shift = 0;
  let frame = 0;
  portrait.dataset.parallax = '';

  function positionPortrait() {
    frame = 0;
    const rect = portrait.getBoundingClientRect();
    const viewport = document.documentElement.clientHeight;
    // The source timeline extends the cover range by 25vh at both ends.
    // Remove the previous translation to measure the portrait's layout position.
    const top = rect.top - shift;
    const travel = viewport * 0.25;
    const range = viewport + rect.height + 2 * travel;
    const progress = Math.max(0, Math.min(1, (viewport - top + travel) / range));
    shift = motionPreference.matches ? 0 : travel * (2 * progress - 1);
    portrait.style.setProperty('--portrait-shift', shift + 'px');
  }

  function schedulePosition() {
    if (!frame) frame = requestAnimationFrame(positionPortrait);
  }

  positionPortrait();
  window.addEventListener('scroll', schedulePosition, {passive: true});
  window.addEventListener('resize', schedulePosition);
  window.addEventListener('pageshow', schedulePosition);
  motionPreference.addEventListener('change', schedulePosition);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(schedulePosition);
    observer.observe(portrait.closest('section'));
    observer.observe(portrait);
  }
  document.fonts?.ready.then(schedulePosition);
}

if (!reducedMotion) {
  const reveals = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      element.dataset.interactEnter = 'playing';
      if (!element.hasAttribute('data-continuous')) {
        window.setTimeout(() => { element.dataset.interactEnter = 'done'; }, Number(element.dataset.reveal) + 60);
      }
      reveals.unobserve(element);
    }
  }, {threshold: 0.06});
  for (const element of document.querySelectorAll('[data-reveal]')) {
    element.removeAttribute('data-interact-enter');
    reveals.observe(element);
  }
}

for (const trigger of document.querySelectorAll('button[aria-label="Menu"]')) {
  const menu = document.createElement('dialog');
  menu.className = 'portfolio-menu';
  menu.setAttribute('aria-label', 'Site navigation');
  menu.innerHTML = `<nav><button type="button" aria-label="Close menu">Close</button>
    <a href="index.html#comp-mjsx0xpe">About</a><a href="client-case-studies.html">Selected Work</a>
    <a href="index.html#comp-mn04f4x0">Strategy &amp; Process</a><a href="blog.html">Blog</a>
    <a href="index.html#comp-mn03n649">Let’s Connect</a></nav>`;
  document.body.append(menu);
  trigger.addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', event => {
    if (event.target === menu || event.target.closest('a,button')) menu.close();
  });
}

for (const gallery of document.querySelectorAll('.fast-gallery')) {
  const strip = gallery.querySelector('.scroller');
  if (!strip) continue;
  for (const [selector, direction] of [['.prev-button', -1], ['.next-button', 1]]) {
    gallery.querySelector(selector)?.addEventListener('click', () => {
      const item = strip.querySelector('[data-index]');
      const step = item?.getBoundingClientRect().width || strip.clientWidth;
      strip.scrollBy({left: direction * step, behavior: reducedMotion ? 'instant' : 'smooth'});
    });
  }
}

for (const form of document.querySelectorAll('.portfolio-form')) {
  const submit = form.querySelector('[data-hook="submit-button"]');
  if (submit) submit.type = 'submit';
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = [...new FormData(form)].filter(([, value]) => String(value).trim());
    const body = values.map(([label, value]) => label + ': ' + value).join('\n');
    const address = 'mailto:' + form.dataset.email + '?subject=' + encodeURIComponent('Portfolio enquiry') + '&body=' + encodeURIComponent(body);
    const feedback = form.querySelector('.form-feedback');
    feedback.textContent = 'Review and send your enquiry in your email app. ';
    const link = document.createElement('a');
    link.href = address;
    link.textContent = 'Open email draft';
    feedback.append(link);
    location.href = address;
  });
}

document.querySelectorAll('footer p,footer span').forEach(element => {
  if (element.textContent.trim() !== 'Privacy Policy' || element.children.length) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = element.textContent;
  button.style.cssText = 'background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:0';
  button.addEventListener('click', showPreferences);
  element.replaceChildren(button);
});
