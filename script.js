/* ════════════════════════════════════════════════════════
   MISSION MARS — SCRIPT.JS
   Cinematic scroll-based interactive experience
   Three.js starfield · GSAP ScrollTrigger · Full interactivity
════════════════════════════════════════════════════════ */

'use strict';

/* ── REGISTER GSAP PLUGINS ─────────────────────────── */
gsap.registerPlugin(ScrollTrigger);

/* ── GLOBAL STATE ──────────────────────────────────── */
const State = {
  launched:          false,
  parachuteDeployed: false,
  currentChallenge:  1,
  challengesDone:    0,
  timers:            {},
  threeRenderer:     null,
};

/* ── LOADER MESSAGES ───────────────────────────────── */
const LOADER_MSGS = [
  'INITIALIZING NAVIGATION SYSTEMS...',
  'CALIBRATING STAR TRACKERS...',
  'PRESSURIZING CREW MODULE...',
  'LOADING MISSION PARAMETERS...',
  'RUNNING SYSTEMS CHECK...',
  'ALL SYSTEMS NOMINAL — LAUNCH READY',
];

/* ════════════════════════════════════════════════════
   LOADER
════════════════════════════════════════════════════ */
function initLoader() {
  const bar       = document.getElementById('loader-bar');
  const pct       = document.getElementById('loader-pct');
  const statusEl  = document.getElementById('loader-status');

  let progress  = 0;
  let msgIndex  = 0;

  const msgInterval = setInterval(() => {
    if (msgIndex < LOADER_MSGS.length) {
      statusEl.textContent = LOADER_MSGS[msgIndex++];
    }
  }, 350);

  const fillInterval = setInterval(() => {
    progress += Math.random() * 14 + 4;
    if (progress >= 100) {
      progress = 100;
      clearInterval(fillInterval);
      clearInterval(msgInterval);
      statusEl.textContent = LOADER_MSGS[LOADER_MSGS.length - 1];
      setTimeout(dismissLoader, 500);
    }
    bar.style.width = `${progress}%`;
    pct.textContent = `${Math.floor(progress)}%`;
  }, 130);
}

function dismissLoader() {
  const loader = document.getElementById('loader');

  gsap.to(loader, {
    opacity: 0,
    duration: 0.9,
    ease: 'power2.inOut',
    onComplete: () => {
      loader.style.display = 'none';
      onLoaderDone();
    },
  });
}

function onLoaderDone() {
  // Show HUD
  const hud = document.getElementById('hud');
  hud.classList.remove('hud-hidden');
  hud.classList.add('hud-visible');

  // Reveal launch section elements
  gsap.fromTo('.launch-brief',
    { opacity: 0, x: -60 },
    { opacity: 1, x: 0, duration: 1.2, ease: 'power3.out', delay: 0.2 }
  );

  gsap.fromTo('.launch-coords',
    { opacity: 0, x: 60 },
    { opacity: 1, x: 0, duration: 1.2, ease: 'power3.out', delay: 0.4 }
  );

  gsap.fromTo('.rocket-scene',
    { opacity: 0, y: 40 },
    { opacity: 1, y: 0, duration: 1.4, ease: 'back.out(1.5)', delay: 0.3 }
  );

  // Stagger checklist ticks
  ['chk-1', 'chk-2', 'chk-3'].forEach((id, i) => {
    setTimeout(() => {
      const el = document.getElementById(id);
      el.classList.add('chk-done');
    }, 900 + i * 500);
  });

  // Boot the rest
  initScrollAnimations();
  initHotspots();
  initChallengeButtons();
}

/* ════════════════════════════════════════════════════
   THREE.JS STARFIELD
════════════════════════════════════════════════════ */
function initStarfield() {
  const canvas   = document.getElementById('star-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  State.threeRenderer = renderer;

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 5;

  /* ── Main star layer ── */
  const N_STARS = 3800;
  const starPos = new Float32Array(N_STARS * 3);
  const starAlp = new Float32Array(N_STARS);

  for (let i = 0; i < N_STARS; i++) {
    starPos[i * 3]     = (Math.random() - 0.5) * 130;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 130;
    starPos[i * 3 + 2] = (Math.random() - 0.5) * 70 - 5;
    starAlp[i]         = Math.random();
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));

  const starMat = new THREE.PointsMaterial({
    color:          0xffffff,
    size:           0.07,
    sizeAttenuation:true,
    transparent:    true,
    opacity:        0.92,
  });

  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ── Subtle nebula plane ── */
  const nebulaGeo = new THREE.PlaneGeometry(60, 40);
  const nebulaMat = new THREE.MeshBasicMaterial({
    color: 0x0a0f2a, transparent: true, opacity: 0.0,
  });
  const nebula = new THREE.Mesh(nebulaGeo, nebulaMat);
  nebula.position.z = -12;
  scene.add(nebula);

  /* ── Mouse parallax ── */
  let tgtRotX = 0, tgtRotY = 0;
  let curRotX = 0, curRotY = 0;

  window.addEventListener('mousemove', (e) => {
    tgtRotY = (e.clientX / window.innerWidth  - 0.5) * 0.35;
    tgtRotX = (e.clientY / window.innerHeight - 0.5) * 0.18;
  });

  /* ── Resize ── */
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ── Twinkle state ── */
  const twinkleSpeeds = new Float32Array(N_STARS).map(() => Math.random() * 0.02 + 0.005);
  let time = 0;

  /* ── Render loop ── */
  function tick() {
    requestAnimationFrame(tick);
    time += 0.016;

    // Smooth tilt
    curRotX += (tgtRotX - curRotX) * 0.04;
    curRotY += (tgtRotY - curRotY) * 0.04;
    stars.rotation.x = curRotX;
    stars.rotation.y = curRotY;

    // Gentle drift with scroll
    const scrollY      = window.scrollY;
    stars.position.z   = scrollY * 0.0009;
    stars.rotation.z   = scrollY * 0.00008;
    stars.position.y   = -scrollY * 0.0003;

    // Twinkle
    if (Math.floor(time * 60) % 3 === 0) {
      starMat.opacity = 0.88 + Math.sin(time * 1.3) * 0.06;
    }

    renderer.render(scene, camera);
  }

  tick();
}

/* ════════════════════════════════════════════════════
   HUD HELPERS
════════════════════════════════════════════════════ */
function setHUD(status, dist, crew) {
  if (status) {
    const el = document.getElementById('hud-status');
    el.textContent = status;
    el.style.color = status.includes('ALERT') || status.includes('DANGER')
      ? 'var(--danger)' : 'var(--hud)';
    el.style.textShadow = el.style.color === 'var(--danger)'
      ? 'var(--glow-danger)' : 'var(--glow-hud)';
  }
  if (dist)  document.getElementById('hud-dist').textContent  = dist;
  if (crew)  {
    const el = document.getElementById('hud-crew');
    el.textContent  = crew;
    el.style.color  = crew === 'ALERT' ? 'var(--danger)' : 'var(--hud)';
  }
}

/* ════════════════════════════════════════════════════
   LAUNCH SEQUENCE
════════════════════════════════════════════════════ */
function initLaunchButton() {
  const btn = document.getElementById('launch-btn');

  btn.addEventListener('click', () => {
    if (State.launched) return;
    State.launched = true;
    btn.disabled   = true;
    btn.querySelector('.btn-label').textContent = 'INITIATING...';
    runCountdown();
  });
}

function runCountdown() {
  const wrap  = document.getElementById('countdown-wrap');
  const digit = document.getElementById('countdown-digit');

  wrap.classList.remove('hidden');

  let n = 3;

  /* Initial shake */
  bodyShake(0.4);

  const iv = setInterval(() => {
    gsap.fromTo(digit,
      { scale: 1.8, opacity: 0 },
      { scale: 1,   opacity: 1, duration: 0.35, ease: 'back.out(2)' }
    );

    if (n === 0) {
      clearInterval(iv);
      digit.textContent = 'IGNITION';
      gsap.fromTo(digit, { scale: 2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4 });
      bodyShake(0.7);
      setTimeout(() => {
        wrap.classList.add('hidden');
        fireRocket();
      }, 900);
      return;
    }

    digit.textContent = n;
    n--;
    bodyShake(0.25);
  }, 1000);
}

function fireRocket() {
  const exhaust   = document.getElementById('exhaust');
  const flameCore = document.querySelector('.flame-core');
  const flameOut  = document.querySelector('.flame-outer');
  const rocketEl  = document.getElementById('rocket-scene');

  setHUD('LAUNCH', '225,000,000 km', 'NOMINAL');

  /* Light exhaust */
  gsap.to(exhaust, { opacity: 1, duration: 0.3 });
  gsap.to(flameCore, { height: 100, duration: 0.6, ease: 'power2.out' });
  gsap.to(flameOut,  { height: 150, duration: 0.7 });

  /* Smoke puffs */
  document.querySelectorAll('.smoke').forEach((s, i) => {
    gsap.to(s, {
      opacity:  0.5,
      scale:    2.2,
      y:        60,
      delay:    i * 0.15,
      duration: 1.2,
      ease:     'power1.out',
      onComplete: () => gsap.to(s, { opacity: 0, duration: 0.6 }),
    });
  });

  /* Rumble */
  gsap.to('#s-launch', {
    x: 6, duration: 0.04, repeat: 28, yoyo: true, ease: 'none',
    onComplete: () => gsap.set('#s-launch', { x: 0 }),
  });

  /* Liftoff after short delay */
  setTimeout(() => {
    gsap.to(flameCore, { height: 180, duration: 1.2 });
    gsap.to(rocketEl,  {
      y: '-220vh',
      duration: 3.5,
      ease: 'power2.in',
    });

    /* Fade launch section */
    gsap.to('#s-launch', {
      opacity: 0,
      duration: 2,
      delay: 1.5,
    });
  }, 600);
}

/* ════════════════════════════════════════════════════
   SCROLL ANIMATIONS (GSAP ScrollTrigger)
════════════════════════════════════════════════════ */
function initScrollAnimations() {

  /* ── §2 SPACE TRAVEL ── */

  // Earth drifts left and shrinks
  gsap.to('#planet-earth', {
    x:       '-28vw',
    scale:   0.28,
    opacity: 0,
    scrollTrigger: {
      trigger: '#s-space',
      start:   'top top',
      end:     '55% bottom',
      scrub:   1.5,
    },
  });

  // Mars grows and brightens
  gsap.to('#planet-mars-far', {
    x:       '-12vw',
    scale:   1.4,
    opacity: 1,
    scrollTrigger: {
      trigger: '#s-space',
      start:   '25% top',
      end:     'bottom bottom',
      scrub:   1.5,
    },
  });

  // Craft floats across
  gsap.to('#craft', {
    x: '22vw',
    scrollTrigger: {
      trigger: '#s-space',
      start:   'top top',
      end:     'bottom bottom',
      scrub:   2.5,
    },
  });

  // Stats fade in
  gsap.to('.space-stats', {
    opacity: 1, y: 0,
    duration: 1,
    scrollTrigger: {
      trigger: '#s-space',
      start:   'top 75%',
    },
  });

  // Narrative reveal
  gsap.fromTo('#space-narrative',
    { opacity: 0, y: 50 },
    {
      opacity: 1, y: 0,
      scrollTrigger: {
        trigger: '#s-space',
        start:   '35% center',
        end:     '65% center',
        scrub:   1,
      },
    }
  );

  // Live counter
  ScrollTrigger.create({
    trigger: '#s-space',
    start:   'top top',
    end:     'bottom bottom',
    onUpdate: ({ progress }) => {
      const day   = Math.floor(progress * 182) + 1;
      const vel   = Math.round(29800 - progress * 4800);
      const delay = Math.round(progress * 18 + 3);
      const dist  = Math.round(225 - progress * 75);

      document.getElementById('ss-day').textContent = String(day).padStart(3, '0');
      document.getElementById('ss-vel').textContent = `${vel.toLocaleString()} m/s`;
      document.getElementById('ss-sig').textContent = `${delay} min`;
      document.getElementById('hud-dist').textContent = `${dist},000,000 km`;
    },
  });

  // Enter/leave section callbacks
  ScrollTrigger.create({
    trigger: '#s-space',
    start:   'top 60%',
    onEnter: () => setHUD('IN TRANSIT', null, 'NOMINAL'),
  });

  /* ── §3 CHALLENGES ── */
  ScrollTrigger.create({
    trigger: '#s-challenges',
    start:   'top 65%',
    onEnter: () => {
      setHUD('DANGER ALERT', '149,000,000 km', 'ALERT');
      showChallenge(1);
    },
  });

  /* ── §4 LANDING ── */
  ScrollTrigger.create({
    trigger: '#s-landing',
    start:   'top 65%',
    onEnter: () => {
      setHUD('APPROACH', '0 km', 'NOMINAL');
      startLandingSequence();
    },
  });

  /* ── §5 MARS EXPLORATION ── */
  ScrollTrigger.create({
    trigger: '#s-mars',
    start:   'top 65%',
    onEnter: () => {
      setHUD('MARS BASE', 'ARRIVED', 'NOMINAL');
      revealMarsBase();
    },
  });

  /* ── Generic fade-in for cards/elements ── */
  gsap.fromTo('.c-card',
    { opacity: 0, y: 40 },
    {
      opacity: 1, y: 0, duration: 0.85,
      scrollTrigger: {
        trigger: '#s-challenges',
        start:   'top 60%',
      },
    }
  );
}

/* ════════════════════════════════════════════════════
   CHALLENGE SYSTEM
════════════════════════════════════════════════════ */
const CHALLENGE_DATA = {
  1: {
    warnMsg:  'OXYGEN LEAK — MODULE B PRESSURE CRITICAL',
    duration: 47,
    outcomes: {
      repair:  { type: 'success', text: '✓ HULL BREACH SEALED — O₂ PRESSURE STABILIZING — CREW SAFE' },
      reroute: { type: 'success', text: '✓ BACKUP O₂ FLOW ACTIVE — PRESSURE NORMALIZING — MINIMAL DAMAGE' },
    },
  },
  2: {
    warnMsg:  'ASTEROID INCOMING — IMPACT IN 23 SECONDS',
    duration: 23,
    outcomes: {
      evade:  { type: 'success', text: '✓ EVASIVE BURN COMPLETE — ASTEROID CLEARED BY 3.8 km — HULL INTACT' },
      shield: { type: 'partial', text: '⚡ SHIELD HELD — MICRO-IMPACTS DETECTED — STRUCTURAL INTEGRITY: 89%' },
    },
  },
  3: {
    warnMsg:  'SOLAR FLARE IMMINENT — CME DETECTED',
    duration: 18,
    outcomes: {
      shelter: { type: 'success', text: '✓ STORM SHELTER SEALED — DOSE: 0.3 Sv — CREW FULLY PROTECTED' },
      deflect: { type: 'partial', text: '⚡ EM FIELD 82% EFFECTIVE — DOSE: 1.9 Sv — WITHIN SAFE LIMITS' },
    },
  },
};

function showChallenge(num) {
  // Hide all cards
  document.querySelectorAll('.c-card').forEach(c => {
    c.classList.add('hidden-card');
    c.style.display = 'none';
  });

  const card = document.getElementById(`c-${num}`);
  if (!card) return;

  State.currentChallenge = num;
  card.classList.remove('hidden-card');
  card.style.display = 'flex';

  // Update warning strip
  document.getElementById('warn-msg').textContent =
    CHALLENGE_DATA[num]?.warnMsg || 'SYSTEM ALERT DETECTED';

  // Flash danger vignette
  flashDanger();

  // Animate card entry
  gsap.fromTo(card,
    { opacity: 0, x: -30 },
    { opacity: 1, x: 0, duration: 0.55, ease: 'power2.out' }
  );

  // Start countdown timer
  startChallengeTimer(num, CHALLENGE_DATA[num]?.duration || 30);
}

function startChallengeTimer(num, seconds) {
  clearInterval(State.timers[num]);

  const timerEl = document.getElementById(`ct-${num}`);
  if (!timerEl) return;

  let remaining = seconds;

  State.timers[num] = setInterval(() => {
    remaining--;
    const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
    const secs = String(remaining % 60).padStart(2, '0');
    timerEl.textContent = `${mins}:${secs}`;

    if (remaining <= 8) {
      timerEl.style.fontSize = '3.2rem';
      bodyShake(0.1);
    }

    if (remaining <= 0) {
      clearInterval(State.timers[num]);
      timerEl.textContent = '00:00';
      autoFailChallenge(num);
    }
  }, 1000);
}

function autoFailChallenge(num) {
  const resultEl = document.getElementById(`cr-${num}`);
  if (resultEl.classList.contains('show')) return; // already answered

  resultEl.textContent = '⚠ TIME EXPIRED — EMERGENCY PROTOCOLS ACTIVATED — DAMAGE SUSTAINED';
  resultEl.classList.add('show', 'res-partial');
  flashDanger();
  bodyShake(0.4);

  setTimeout(() => advanceChallenge(num), 2400);
}

function initChallengeButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-outcome]');
    if (!btn) return;

    const outcome  = btn.dataset.outcome;
    const cnum     = parseInt(btn.dataset.cnum, 10);

    // Stop timer
    clearInterval(State.timers[cnum]);

    resolveChallenge(cnum, outcome);
  });
}

function resolveChallenge(num, outcome) {
  const data     = CHALLENGE_DATA[num];
  const result   = data?.outcomes?.[outcome];
  if (!result) return;

  const resultEl = document.getElementById(`cr-${num}`);

  resultEl.textContent = result.text;
  resultEl.classList.add('show', result.type === 'success' ? 'res-success' : 'res-partial');

  // Visual feedback
  if (result.type === 'success') {
    gsap.to('.warn-strip', {
      borderColor: 'var(--success)', color: 'var(--success)', duration: 0.5,
      onComplete: () => {
        setTimeout(() => gsap.to('.warn-strip', { borderColor: '', color: '', duration: 0.3 }), 2000);
      },
    });
  } else {
    flashDanger();
    bodyShake(0.35);
  }

  setTimeout(() => advanceChallenge(num), 2500);
}

function advanceChallenge(num) {
  State.challengesDone++;

  if (num < 3) {
    showChallenge(num + 1);
  } else {
    // All done
    document.getElementById('warn-msg').textContent = 'ALL THREATS NEUTRALIZED — APPROACH MARS';
    gsap.to('.warn-strip', {
      borderColor: 'var(--success)',
      color:       'var(--success)',
      duration:    0.5,
    });
    setHUD('APPROACH', '50,000 km', 'NOMINAL');
  }
}

function flashDanger() {
  const v = document.getElementById('danger-vignette');
  v.classList.remove('pulse-danger');
  void v.offsetWidth; // reflow
  v.classList.add('pulse-danger');
}

/* ════════════════════════════════════════════════════
   LANDING SEQUENCE
════════════════════════════════════════════════════ */
function startLandingSequence() {
  const heat      = document.getElementById('entry-heat');
  const altEl     = document.getElementById('lhud-alt');
  const spdEl     = document.getElementById('lhud-spd');
  const tmpEl     = document.getElementById('lhud-tmp');
  const intEl     = document.getElementById('lhud-int');
  const chuteWrap = document.getElementById('chute-prompt');
  const chuteBtn  = document.getElementById('chute-btn');

  let altitude    = 125;
  let speed       = 5400;
  let temp        = 1650;
  let integrity   = 100;
  let deployed    = false;

  // Show entry heat glow
  gsap.to(heat, { opacity: 1, duration: 0.6 });

  // Subtle shake during entry
  gsap.to('#s-landing', {
    x: 5, duration: 0.05, repeat: 40, yoyo: true, ease: 'none',
    onComplete: () => gsap.set('#s-landing', { x: 0 }),
  });

  const iv = setInterval(() => {
    if (State.parachuteDeployed) {
      speed     = Math.max(speed     - 90,  95);
      temp      = Math.max(temp      - 55, 180);
      altitude  = Math.max(altitude  -  0.8, 0.5);
      integrity = Math.min(integrity + 0.5, 100);
    } else {
      altitude  = Math.max(altitude  - 1.8, 7);
      speed     = Math.max(speed     - 22, 5040);
      temp      = Math.max(temp      -  8, 1480);
      integrity = Math.max(integrity - 0.2, 85);
    }

    altEl.textContent = `${altitude.toFixed(0)} km`;
    spdEl.textContent = `${Math.round(speed).toLocaleString()} m/s`;
    tmpEl.textContent = `${Math.round(temp).toLocaleString()}°C`;
    intEl.textContent = `${integrity.toFixed(0)}%`;

    if (altitude <= 7 && !State.parachuteDeployed) {
      clearInterval(iv);
      chuteWrap.classList.add('active');

      // Urgent shake
      gsap.to('#s-landing', {
        x: 8, y: 4, duration: 0.04, repeat: 45, yoyo: true,
        onComplete: () => gsap.set('#s-landing', { clearProps: 'x,y' }),
      });
    }

    if (altitude <= 0.5 && State.parachuteDeployed) {
      clearInterval(iv);
      touchdown();
    }
  }, 140);

  // Parachute deploy
  chuteBtn.addEventListener('click', () => {
    if (State.parachuteDeployed) return;
    State.parachuteDeployed = true;

    chuteBtn.textContent  = '✓ PARACHUTE DEPLOYED';
    chuteBtn.style.borderColor = 'var(--success)';
    chuteBtn.style.color       = 'var(--success)';
    chuteBtn.disabled = true;

    gsap.to(heat, { opacity: 0, duration: 1.5 });
    setHUD('DESCENT', '7 km', 'NOMINAL');

    // Mars ground rises
    const ground = document.getElementById('mars-ground');
    ground.classList.add('risen');

    // Brief shake
    gsap.to('#s-landing', {
      x: 6, duration: 0.05, repeat: 30, yoyo: true,
      onComplete: () => gsap.set('#s-landing', { x: 0 }),
    });
  });
}

function touchdown() {
  document.getElementById('landing-title').innerHTML =
    `TOUCHDOWN!<br><span>WELCOME TO MARS</span>`;

  setHUD('SURFACE', '0 km', 'NOMINAL');
  bodyShake(0.6);

  gsap.to('#lhud-alt', { color: 'var(--success)', textShadow: '0 0 8px var(--success)' });
}

/* ════════════════════════════════════════════════════
   MARS EXPLORATION
════════════════════════════════════════════════════ */
const HOTSPOT_INFO = {
  habitat: {
    icon:  '🏠',
    title: 'HABITAT ALPHA',
    desc:  'Your home on Mars. Prefabricated modules assembled by advance robots. Pressurized to 101 kPa, maintaining Earth-like atmosphere while keeping the 600 Pa Martian environment at bay.',
    stats: ['PRESSURE: 101.3 kPa', 'INTERIOR TEMP: 22°C', 'CREW CAPACITY: 6', 'STATUS: FULLY OPERATIONAL'],
  },
  rover: {
    icon:  '🛸',
    title: 'ROVER ARES',
    desc:  'Nuclear-powered exploration vehicle with a 200 km operational radius. Carries a full instrument suite including ground-penetrating radar, spectrometers, and a sample drill.',
    stats: ['POWER: RTG 4.8 kW', 'RANGE: 200 km', 'TOP SPEED: 25 km/h', 'STATUS: READY FOR DEPLOYMENT'],
  },
  oxygen: {
    icon:  '⚗️',
    title: 'O₂ GENERATOR',
    desc:  'MOXIE-class electrolysis system processing the 95% CO₂ Martian atmosphere into breathable oxygen. Capable of sustaining the entire crew indefinitely.',
    stats: ['OUTPUT: 2.4 kg O₂/day', 'EFFICIENCY: 97.1%', 'FUEL: CO₂ electrolysis', 'STATUS: NOMINAL'],
  },
};

function initHotspots() {
  const panel   = document.getElementById('info-panel');
  const closeBtn = document.getElementById('ip-close');

  document.querySelectorAll('.hotspot').forEach(hs => {
    hs.addEventListener('click', () => {
      const key  = hs.dataset.id;
      const info = HOTSPOT_INFO[key];
      if (!info) return;

      document.getElementById('ip-icon').textContent  = info.icon;
      document.getElementById('ip-title').textContent = info.title;
      document.getElementById('ip-desc').textContent  = info.desc;

      const statsEl = document.getElementById('ip-stats');
      statsEl.innerHTML = info.stats.map(s => `<li>— ${s}</li>`).join('');

      panel.classList.add('open');
    });
  });

  closeBtn.addEventListener('click', () => panel.classList.remove('open'));
}

function revealMarsBase() {
  // Stagger hotspots
  gsap.fromTo('.hotspot',
    { opacity: 0, y: 35, scale: 0.85 },
    {
      opacity: 1, y: 0, scale: 1,
      duration: 0.9,
      stagger:  0.35,
      ease:     'back.out(1.8)',
    }
  );

  // Final message after delay
  setTimeout(() => {
    gsap.to('#final-msg', {
      opacity:  1,
      duration: 2,
      ease:     'power2.out',
    });
  }, 1800);
}

/* ════════════════════════════════════════════════════
   MOUSE CRAFT TILT (§2)
════════════════════════════════════════════════════ */
function initCraftMouseTilt() {
  const craft = document.getElementById('craft');
  if (!craft) return;

  window.addEventListener('mousemove', (e) => {
    const rx = (e.clientY / window.innerHeight - 0.5) * -14;
    const ry = (e.clientX / window.innerWidth  - 0.5) *  22;

    craft.style.transform =
      `translate(-50%, -50%) rotateX(${rx}deg) rotateY(${ry}deg)`;
  });
}

/* ════════════════════════════════════════════════════
   UTILITY: BODY SHAKE
════════════════════════════════════════════════════ */
function bodyShake(duration = 0.5) {
  document.body.classList.remove('shake');
  void document.body.offsetWidth;
  document.body.classList.add('shake');
  setTimeout(() => document.body.classList.remove('shake'), duration * 1000);
}

/* ════════════════════════════════════════════════════
   KEYBOARD ESCAPE — close info panel
════════════════════════════════════════════════════ */
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.getElementById('info-panel')?.classList.remove('open');
  }
});

/* ════════════════════════════════════════════════════
   BOOTSTRAP
════════════════════════════════════════════════════ */
function bootstrap() {
  initStarfield();
  initLoader();
  initLaunchButton();
  initCraftMouseTilt();
}

/* Start when DOM is ready */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
