import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

import './styles/tokens.css';
import './styles/intro.css';
import './styles/header.css';
import './styles/hero.css';
import './styles/training.css';
import './styles/contact.css';

import { audioManager } from './js/audioManager.js';
import { createHeroReveal } from './js/heroReveal.js';
import { createIntroSequence } from './js/introSequence.js';
import { initVideoCarousel } from './js/videoCarousel.js';
import { initContactForm } from './js/contactForm.js';

gsap.registerPlugin(ScrollTrigger);

// 1. Foundation: Lenis + GSAP ScrollTrigger (zero raw scroll listeners)
const lenis = new Lenis({
  duration: 1.05,
  smoothWheel: true,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

const lockScroll = () => {
  lenis.stop();
};
const unlockScroll = () => {
  lenis.start();
  ScrollTrigger.refresh();
};

// 2. Hero shadow-first → 2 fighters reveal
const heroReveal = createHeroReveal();

// 3. Intro 3-piece tiger emblem on pure black → roar → 3D dojo door push-open
const intro = createIntroSequence({
  lockScroll,
  unlockScroll,
  onDoorsOpen: () => {
    heroReveal.play();
  },
  onComplete: () => {
    ScrollTrigger.refresh();
  },
});

heroReveal.prepare();
intro.start({ fromUserGesture: false });

// 4. Header scroll state via IntersectionObserver (no window scroll listener)
const header = document.getElementById('site-header');
const topSentinel = document.getElementById('top-sentinel');
if (header && topSentinel && 'IntersectionObserver' in window) {
  const headerObserver = new IntersectionObserver(
    ([entry]) => {
      header.classList.toggle('is-scrolled', !entry.isIntersecting);
    },
    { threshold: 0 }
  );
  headerObserver.observe(topSentinel);
}

// 5. Active section highlighting via IntersectionObserver
const navLinks = Array.from(document.querySelectorAll('.main-nav .nav-link'));
const trackedSections = ['home', 'training', 'contact']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if ('IntersectionObserver' in window && trackedSections.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          const target = link.dataset.nav;
          const active = target === id || (id === 'home' && target === 'home');
          link.classList.toggle('is-active', active);
        });
      });
    },
    { rootMargin: '-40% 0px -48% 0px', threshold: 0 }
  );
  trackedSections.forEach((sec) => sectionObserver.observe(sec));
}

// 6. Smooth anchor navigation using Lenis
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    closeDrawer();
    lenis.scrollTo(target, { offset: href === '#home' ? 0 : -16, duration: 0.95 });
  });
});

// 7. Mobile Drawer
const menuBtn = document.getElementById('mobile-menu-btn');
const drawer = document.getElementById('mobile-drawer');
const drawerBackdrop = document.getElementById('mobile-drawer-backdrop');
const drawerClose = document.getElementById('mobile-drawer-close');

function openDrawer() {
  if (!drawer || !drawerBackdrop || !menuBtn) return;
  drawerBackdrop.hidden = false;
  requestAnimationFrame(() => {
    drawerBackdrop.classList.add('is-open');
    drawer.classList.add('is-open');
  });
  drawer.setAttribute('aria-hidden', 'false');
  menuBtn.setAttribute('aria-expanded', 'true');
  document.body.classList.add('drawer-open');
  if (lenis) lenis.stop();
  if (drawerClose) drawerClose.focus();
}

function closeDrawer() {
  if (!drawer || !drawerBackdrop || !menuBtn || !drawer.classList.contains('is-open')) return;
  drawerBackdrop.classList.remove('is-open');
  drawer.classList.remove('is-open');
  drawer.setAttribute('aria-hidden', 'true');
  menuBtn.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('drawer-open');
  if (!intro.isActive() && lenis) lenis.start();
  window.setTimeout(() => {
    if (!drawer.classList.contains('is-open')) drawerBackdrop.hidden = true;
  }, 260);
  menuBtn.focus();
}

if (menuBtn) menuBtn.addEventListener('click', openDrawer);
if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
if (drawerBackdrop) drawerBackdrop.addEventListener('click', closeDrawer);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
    closeDrawer();
  }
});

// 8. Audio mute/unmute toggle & Replay Intro buttons
const audioBtn = document.getElementById('audio-toggle-btn');
function syncAudioBtn(muted) {
  if (!audioBtn) return;
  audioBtn.classList.toggle('is-muted', muted);
  audioBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  audioBtn.setAttribute('aria-label', muted ? 'Bật âm thanh' : 'Tắt âm thanh');
}
syncAudioBtn(audioManager.isMuted());
audioManager.onChange(syncAudioBtn);

if (audioBtn) {
  audioBtn.addEventListener('click', () => {
    audioManager.toggleMute();
  });
}

function handleReplayIntro() {
  closeDrawer();
  if (lenis) {
    lenis.scrollTo(0, { immediate: true });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  heroReveal.prepare();
  intro.replay();
}

['replay-intro-btn', 'mobile-replay-btn', 'footer-replay-btn'].forEach((id) => {
  const btn = document.getElementById(id);
  if (btn) btn.addEventListener('click', handleReplayIntro);
});

// 9. Training Video Horizontal Carousel & Contact Form
initVideoCarousel();
initContactForm();

// 10. Editorial ScrollTrigger entrances (Family 3 in motion budget)
gsap.from('.training-head > *, .carousel-meta-panel', {
  y: 22,
  opacity: 0,
  duration: 0.72,
  stagger: 0.08,
  ease: 'power3.out',
  clearProps: 'transform,opacity',
  scrollTrigger: {
    trigger: '#training',
    start: 'top 78%',
    once: true,
  },
});

gsap.from('.contact-info, .contact-form-wrap', {
  y: 26,
  opacity: 0,
  duration: 0.76,
  stagger: 0.12,
  ease: 'power3.out',
  clearProps: 'transform,opacity',
  scrollTrigger: {
    trigger: '#contact',
    start: 'top 80%',
    once: true,
  },
});
