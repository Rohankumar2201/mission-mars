# 🚀 MISSION MARS — You Are the Astronaut

> A cinematic, scroll-based interactive experience where you play as an astronaut traveling from Earth to Mars.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?logo=greensock&logoColor=white)

---

## ✨ Features

| Section | Experience |
|---|---|
| 🛸 **Launch** | CSS rocket, pre-launch checklist, 3-2-1 countdown with screen shake |
| 🌌 **Space Travel** | Three.js starfield, Earth → Mars scroll animation, live mission stats |
| ⚠️ **Challenges** | 3 timed crisis events — oxygen leak, asteroid, solar flare — with real countdowns |
| 🔥 **Landing** | Atmospheric entry heat, live altitude/speed HUD, parachute deploy |
| 🔴 **Mars Base** | Explorable surface with clickable structures and mission data panels |

### Tech Highlights
- **Zero build tools** — pure HTML, CSS, JS, opens straight from disk
- **GSAP 3** with ScrollTrigger for all scroll-based animations
- **Three.js** starfield with mouse parallax and scroll-driven drift
- **Cyberpunk HUD aesthetic** — Orbitron font, scanlines, corner brackets
- **Fully responsive** — works from 320px mobile to 4K desktop

---

## 🚀 Quick Start

```bash
git clone https://github.com/yourusername/mission-mars.git
cd mission-mars
open index.html   # macOS
# or just double-click index.html on Windows/Linux
```

No npm, no webpack, no dependencies to install. It just works.

---

## 📁 Project Structure

```
mission-mars/
├── index.html      # Full HTML structure — 5 sections + HUD + loader
├── styles.css      # ~900 lines — design tokens, all section styles, animations
├── script.js       # ~420 lines — Three.js, GSAP, challenge system, landing logic
├── LICENSE
├── CONTRIBUTING.md
└── README.md
```

---

## 🎮 How to Play

1. **Wait for the loader** to complete system checks
2. **Click INITIATE LAUNCH** — watch the countdown and rocket liftoff
3. **Scroll down** through space — watch Earth shrink and Mars grow
4. **React to challenges** — each has a live timer, pick your response
5. **Deploy the parachute** when prompted during landing
6. **Explore Mars base** — click the habitat, rover, and O₂ tower for data

---

## 🛠 Built With

- [GSAP](https://greensock.com/gsap/) — scroll animations and timeline sequences
- [Three.js](https://threejs.org/) — WebGL starfield
- [Orbitron](https://fonts.google.com/specimen/Orbitron) + [Rajdhani](https://fonts.google.com/specimen/Rajdhani) — Google Fonts

---

## 🤝 Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines. PRs welcome — especially accessibility improvements, mobile polish, and new Mars surface features.

---

## 📄 License

MIT — see [LICENSE](./LICENSE) for details. Use it, fork it, ship it.

---

<p align="center">Made with ☕ and a lot of <code>gsap.to()</code> calls</p>
