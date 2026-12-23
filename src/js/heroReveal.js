import gsap from 'gsap';

/**
 * HeroReveal — Shadow-first → 2 Martial Artists Illumination choreography
 * Always plays after the dojo doors open (never silently skipped by OS MinAnimate=0).
 */
export function createHeroReveal() {
  let tl = null;

  function showImmediately() {
    if (tl) {
      tl.kill();
      tl = null;
    }
    document.body.classList.remove('hero-choreo-pending');
    gsap.set(['.hero-img-shadow', '.hero-img-fighters', '.hero-content > *'], {
      clearProps: 'opacity,transform',
    });
  }

  function prepare() {
    if (tl) {
      tl.kill();
      tl = null;
    }
    document.body.classList.add('hero-choreo-pending');
    gsap.set('.hero-img-shadow', { opacity: 0, scale: 1.045 });
    gsap.set('.hero-img-fighters', { opacity: 0, scale: 1.02 });
    gsap.set('.hero-content > *', { opacity: 0, y: 18 });
  }

  function play() {
    if (tl) tl.kill();

    tl = gsap.timeline({
      onComplete: () => {
        document.body.classList.remove('hero-choreo-pending');
        gsap.set(['.hero-img-shadow', '.hero-img-fighters', '.hero-content > *'], {
          clearProps: 'will-change',
        });
      },
    });

    // Beat 1: Shadow of the two martial artists emerges clearly first
    tl.to('.hero-img-shadow', {
      opacity: 1,
      scale: 1,
      duration: 0.85,
      ease: 'power2.out',
    });

    // Beat 2: Brief dramatic pause, then illuminate the real two martial artists over their shadow
    tl.to(
      '.hero-img-fighters',
      {
        opacity: 1,
        scale: 1,
        duration: 1.15,
        ease: 'power2.inOut',
      },
      '+=0.35'
    );

    // Beat 3: Editorial intro copy enters cleanly on the dark left zone
    tl.to(
      '.hero-content > *',
      {
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
      },
      '-=0.85'
    );
  }

  return { prepare, play, showImmediately };
}
