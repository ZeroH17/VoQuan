import { TRAINING_VIDEOS } from '../data/dojoData.js';

/**
 * VideoCarousel — Horizontal 3-up coverflow carousel
 * 1 crisp center video flanked by 2 clearly visible neighboring videos
 * Supports pointer drag (rAF-throttled), clicking side slides, arrows, keyboard & dots
 */
export function initVideoCarousel() {
  const stage = document.getElementById('video-carousel');
  const track = document.getElementById('carousel-track');
  const dotsWrap = document.getElementById('carousel-dots');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');

  const currentNumEl = document.getElementById('carousel-current-num');
  const totalNumEl = document.getElementById('carousel-total-num');
  const categoryEl = document.getElementById('active-video-category');
  const levelEl = document.getElementById('active-video-level');
  const durationEl = document.getElementById('active-video-duration');
  const titleEl = document.getElementById('active-video-title');
  const summaryEl = document.getElementById('active-video-summary');

  if (!stage || !track || !dotsWrap) return;

  const total = TRAINING_VIDEOS.length;
  let activeIndex = 0;
  let slideEls = [];
  let dotEls = [];
  let previewTimer = null;
  let dragRaf = null;

  // Pointer drag state
  let isDragging = false;
  let dragStartX = 0;
  let dragDeltaX = 0;
  let dragMoved = false;

  if (totalNumEl) {
    totalNumEl.textContent = String(total).padStart(2, '0');
  }

  function wrappedOffset(index) {
    let diff = index - activeIndex;
    const half = Math.floor(total / 2);
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  }

  function stopAllPlayback() {
    if (previewTimer) {
      window.clearInterval(previewTimer);
      previewTimer = null;
    }
    slideEls.forEach((slide) => {
      slide.classList.remove('is-playing', 'is-preview-playing');
      const vid = slide.querySelector('video');
      if (vid) {
        vid.pause();
        vid.currentTime = 0;
      }
      const fill = slide.querySelector('.preview-progress-fill');
      if (fill) fill.style.width = '0%';
    });
  }

  function getSideMetrics() {
    const isNarrow = window.innerWidth <= 820;
    return {
      sideShift: isNarrow ? 56 : 64, // % of slide width
      sideScale: isNarrow ? 0.78 : 0.79,
      farShift: isNarrow ? 98 : 112,
      farScale: 0.66,
    };
  }

  function applyPositions(dragPx = 0) {
    const { sideShift, sideScale, farShift, farScale } = getSideMetrics();
    const dragPct = stage.clientWidth > 0 ? (dragPx / stage.clientWidth) * 100 : 0;

    slideEls.forEach((slide, idx) => {
      const diff = wrappedOffset(idx);
      let pos = 'hidden';
      let tx = 0;
      let scale = sideScale;

      if (diff === 0) {
        pos = 'center';
        tx = dragPct * 0.9;
        scale = Math.max(0.88, 1 - Math.abs(dragPct) * 0.004);
      } else if (diff === -1) {
        pos = 'left';
        tx = -sideShift + dragPct * 0.65;
        scale = sideScale;
      } else if (diff === 1) {
        pos = 'right';
        tx = sideShift + dragPct * 0.65;
        scale = sideScale;
      } else if (diff < -1) {
        pos = 'hidden';
        tx = -farShift;
        scale = farScale;
      } else {
        pos = 'hidden';
        tx = farShift;
        scale = farScale;
      }

      slide.dataset.pos = pos;
      slide.setAttribute('aria-hidden', pos === 'hidden' ? 'true' : 'false');
      slide.style.transform = `translate3d(calc(-50% + ${tx}%), -50%, 0) scale(${scale})`;
    });
  }

  function updateMeta() {
    const item = TRAINING_VIDEOS[activeIndex];
    if (currentNumEl) currentNumEl.textContent = item.number;
    if (categoryEl) categoryEl.textContent = item.category;
    if (levelEl) levelEl.textContent = item.level;
    if (durationEl) durationEl.textContent = item.duration;
    if (titleEl) titleEl.textContent = item.title;
    if (summaryEl) summaryEl.textContent = item.summary;

    dotEls.forEach((dot, idx) => {
      const isCurrent = idx === activeIndex;
      dot.classList.toggle('is-active', isCurrent);
      dot.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });
  }

  function goTo(index) {
    stopAllPlayback();
    activeIndex = ((index % total) + total) % total;
    applyPositions(0);
    updateMeta();
  }

  async function playSlide(index) {
    if (index !== activeIndex) {
      goTo(index);
      return;
    }

    const slide = slideEls[index];
    const item = TRAINING_VIDEOS[index];
    const vid = slide.querySelector('video');
    const fill = slide.querySelector('.preview-progress-fill');

    stopAllPlayback();

    // Check whether user supplied the real MP4 video file
    let hasVideoFile = false;
    try {
      const res = await fetch(item.videoSrc, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      hasVideoFile = res.ok && !contentType.includes('text/html');
    } catch {
      hasVideoFile = false;
    }

    if (hasVideoFile && vid) {
      if (!vid.src) vid.src = item.videoSrc;
      slide.classList.add('is-playing');
      try {
        await vid.play();
      } catch {
        // Keep controls visible so user can tap Play directly
      }
      return;
    }

    // Smooth animated preview mode until user uploads public/videos/training-X.mp4
    slide.classList.add('is-preview-playing');
    const durationMs = 12000;
    const startTime = performance.now();
    previewTimer = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      if (elapsed >= durationMs) {
        stopAllPlayback();
      }
    }, 60);
  }

  // Render slides & dots
  TRAINING_VIDEOS.forEach((item, idx) => {
    const slide = document.createElement('article');
    slide.className = 'carousel-slide';
    slide.setAttribute('aria-label', `${item.number}: ${item.title}`);

    slide.innerHTML = `
      <div class="slide-media">
        <img
          src="${item.poster}"
          alt="${item.title}"
          class="slide-poster"
          loading="${idx === 0 ? 'eager' : 'lazy'}"
          draggable="false"
        />
        <div class="slide-scrim" aria-hidden="true"></div>
        <span class="slide-index-tag">${item.number}</span>
        <button
          type="button"
          class="slide-play-btn"
          aria-label="Phát video ${item.title}"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <polygon points="6 4 20 12 6 20 6 4"></polygon>
          </svg>
        </button>
        <div class="slide-caption">
          <span class="slide-caption-title">${item.title}</span>
          <span class="slide-caption-dur">${item.duration}</span>
        </div>
        <video controls playsinline preload="none" poster="${item.poster}" class="slide-video"></video>
        <div class="slide-preview-ui">
          <div class="preview-top-bar">
            <span class="preview-status">Xem trước · ${item.title}</span>
            <button type="button" class="preview-close-btn">Đóng</button>
          </div>
          <div class="preview-bottom-bar">
            <p class="preview-note">Đặt file <code>public${item.videoSrc}</code> để phát video gốc tại đây.</p>
            <div class="preview-progress">
              <div class="preview-progress-fill"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    slide.addEventListener('click', (e) => {
      if (dragMoved) return;
      if (e.target.closest('.preview-close-btn')) {
        stopAllPlayback();
        return;
      }
      if (e.target.closest('.slide-video')) return;
      if (e.target.closest('.slide-play-btn')) {
        playSlide(idx);
        return;
      }
      if (idx !== activeIndex) {
        goTo(idx);
      }
    });

    track.appendChild(slide);
    slideEls.push(slide);

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Chuyển tới video ${item.number}: ${item.title}`);
    dot.addEventListener('click', () => goTo(idx));
    dotsWrap.appendChild(dot);
    dotEls.push(dot);
  });

  // Arrows
  if (prevBtn) prevBtn.addEventListener('click', () => goTo(activeIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(activeIndex + 1));

  // Keyboard navigation
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(activeIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(activeIndex + 1);
    }
  });

  // Pointer drag / swipe with rAF throttling (slopscan POINTER_NO_RAF compliant)
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, video')) return;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragDeltaX = 0;
    stage.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    dragDeltaX = e.clientX - dragStartX;
    if (Math.abs(dragDeltaX) > 10) dragMoved = true;

    if (dragRaf === null) {
      dragRaf = window.requestAnimationFrame(() => {
        applyPositions(dragDeltaX);
        dragRaf = null;
      });
    }
  });

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove('is-dragging');

    if (dragRaf !== null) {
      window.cancelAnimationFrame(dragRaf);
      dragRaf = null;
    }

    const threshold = Math.min(72, stage.clientWidth * 0.14);
    if (dragDeltaX <= -threshold) {
      goTo(activeIndex + 1);
    } else if (dragDeltaX >= threshold) {
      goTo(activeIndex - 1);
    } else {
      applyPositions(0);
    }

    // Reset click suppression on next tick so drag releases don't trigger slide clicks
    window.setTimeout(() => {
      dragMoved = false;
    }, 0);
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', () => applyPositions(0));

  // Initial render
  applyPositions(0);
  updateMeta();
}
