/*
  A quiet night sky behind the whole exhibition. Most stars are still; a few
  twinkle slowly. Stands still for visitors who ask for less motion, and while
  the tab is hidden.
*/
const ROOM = 5200; // square px per star: lower means more stars
const EVERY = 90; // ms between drawings; slow twinkling needs no more

export default function mountSky(canvas) {
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  let stars = [], w = 0, h = 0, timer;

  function scatter() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round((w * h) / ROOM) }, () => {
      const bright = Math.random() ** 3; // mostly faint, a few bright
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.35 + bright * 0.95,
        a: 0.16 + bright * 0.62,
        warm: Math.random() < 0.6,
        speed: Math.random() < 0.3 ? 0.4 + Math.random() * 0.9 : 0,
        from: Math.random() * 6.28,
      };
    });
    draw();
  }

  function draw() {
    const t = performance.now() / 1000;
    ctx.clearRect(0, 0, w, h);
    stars.forEach((s) => {
      ctx.globalAlpha = s.speed && !still ? s.a * (0.6 + 0.4 * Math.sin(t * s.speed + s.from)) : s.a;
      ctx.fillStyle = s.warm ? "#f6ead9" : "#dfe6f5";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.29);
      ctx.fill();
    });
  }

  const watch = new ResizeObserver(() => {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) scatter();
  });
  watch.observe(canvas);
  scatter();
  if (!still) timer = setInterval(() => document.hidden || draw(), EVERY);

  return () => { clearInterval(timer); watch.disconnect(); };
}
