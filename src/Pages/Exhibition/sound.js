/*
  Music for the exhibition: public/exhibition/sound.mp3, looped.
  Browsers only allow sound once the visitor has clicked something, so it
  starts right away if they came from another page of the site, and on their
  first click if they opened the link directly. To change the music, replace
  the file.
*/
const LEVEL = 0.6;
const KEY = "365-sound";

const recall = () => {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
};
const remember = (on) => {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* private window */ }
};

export default function mountSound(root) {
  const audio = new Audio();
  const buttons = [...root.querySelectorAll(".x-snd")];
  let wanted = recall(), closed = false, fading;

  audio.loop = true;
  audio.volume = 0;
  audio.preload = wanted ? "auto" : "none";
  audio.src = `${process.env.PUBLIC_URL}/exhibition/sound.mp3`;

  /* the button says what pressing it will do */
  const label = () => buttons.forEach((b) => {
    const playing = wanted && !audio.paused;
    b.textContent = playing ? "Mute" : "Sound";
    b.setAttribute("aria-label", playing ? "Mute the music" : "Play the music");
  });

  function fade(to, done) {
    clearInterval(fading);
    fading = setInterval(() => {
      const gap = to - audio.volume;
      audio.volume = Math.abs(gap) < 0.02 ? to : audio.volume + Math.sign(gap) * 0.02;
      if (audio.volume === to) { clearInterval(fading); if (done) done(); }
    }, 40);
  }

  function start() {
    if (closed || !wanted || document.hidden) return;
    audio.play().then(() => {
      if (closed || !wanted) return audio.pause();
      fade(LEVEL);
    }, () => {}).then(label);
  }

  function toggle() {
    wanted = !(wanted && !audio.paused);
    remember(wanted);
    if (wanted) start();
    else { fade(0, () => { audio.pause(); label(); }); label(); }
  }

  const onClick = (e) => {
    if (e.target.closest(".x-snd")) toggle();
    else if (wanted && audio.paused) start();
  };
  /* quiet while the tab is in the background */
  const onHide = () => {
    if (document.hidden) { clearInterval(fading); audio.pause(); } else start();
  };

  root.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", onHide);
  label();
  start();

  return () => {
    closed = true;
    clearInterval(fading);
    audio.pause();
    audio.removeAttribute("src");
    root.removeEventListener("click", onClick);
    document.removeEventListener("visibilitychange", onHide);
  };
}
