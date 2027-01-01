import React, { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import MONTHS from "./months";
import FAVOURITES from "./favourites.json";
import mountExhibition from "./engine";
import "./exhibition.css";

const LETTER =
  "I took a photograph, and then another: three hundred and sixty-five of them in a year, all on a Samsung phone. Most were never meant for a wall. They sat in a private chat, one after the next, waiting. These are the ones I kept coming back to, in the order they happened, beginning in January.";
const SIGNED = "Collins, December 2026";

/* "2026", drawn as four pen strokes */
export const PEN = [
  "M4 13C8 1 27 0 25 12 23 24 9 33 2 42 12 37 20 43 31 38",
  "M54 6C41 8 35 37 45 41 58 44 64 10 51 6",
  "M70 13C74 1 93 0 91 12 89 24 75 33 68 42 78 37 86 43 97 38",
  "M125 3C109 13 101 33 109 40 120 46 129 27 116 25 110 25 106 30 104 35",
];

/* every letter gets its place in the line, so they can sharpen one by one */
const Sharpening = ({ children }) => {
  let n = 0;
  return children.split(" ").map((word, w) => {
    const letters = [...word].map((c) => (
      <i key={n} style={{ "--n": n++ }}>{c}</i>
    ));
    n++;
    return (
      <React.Fragment key={w}>
        <span className="w">{letters}</span>{" "}
      </React.Fragment>
    );
  });
};

const Exhibition = () => {
  const root = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => mountExhibition(root.current, MONTHS, PEN, FAVOURITES), []);

  /* back to wherever they came from, or home if they opened the link directly */
  const exit = () => (location.key === "default" ? navigate("/") : navigate(-1));

  return (
    <div className="x365" ref={root}>
      <canvas className="x-sky" aria-hidden="true" />
      <div className="x-open" role="dialog" aria-label="Introduction">
        <h1 className="x-sr">Three hundred and sixty-five, 2026</h1>
        <p className="x-sr">{LETTER}</p>
        <div className="x-lock" aria-hidden="true">
          <span>THREE HUNDRED</span>
          <span><small>AND</small>SIXTY-FIVE</span>
          <svg viewBox="0 0 132 46">
            <g transform="skewX(-14) translate(10 0)">
              {PEN.map((d) => <path key={d} pathLength="1" d={d} />)}
            </g>
          </svg>
        </div>
        <div className="x-letter">
          <p aria-hidden="true"><Sharpening>{LETTER}</Sharpening></p>
          <p className="x-sign" style={{ "--n": LETTER.length }}>{SIGNED}</p>
        </div>
        <button className="lk x-snd">Sound</button>
        <button className="x-go">Skip intro</button>
      </div>

      <section className="x-gal view" aria-label="Exhibition">
        <div className="x-ttl gone" />
        <div className="x-st"><div className="x-wr"><div className="x-bk" /></div></div>
        <aside className="x-pan">
          <div className="x-nav">
            <button className="x-pv" aria-label="Previous photo">
              <svg viewBox="0 0 22 22"><path d="M19 11H3M9 5l-6 6 6 6" /></svg>
            </button>
            <button className="x-nx" aria-label="Next photo">
              <svg viewBox="0 0 22 22"><path d="M3 11h16M13 5l6 6-6 6" /></svg>
            </button>
            <button className="x-like" hidden>
              <svg viewBox="0 0 22 22"><path d="M11 18.8S3.2 14.3 3.2 8.5A4.2 4.2 0 0 1 11 6.3a4.2 4.2 0 0 1 7.8 2.2c0 5.8-7.8 10.3-7.8 10.3Z" /></svg>
              <span />
            </button>
          </div>
          <div className="x-ft">
            <button className="lk x-tall">All photos</button>
            <button className="lk x-tmon">Months</button>
            <button className="lk x-snd">Sound</button>
            <button className="lk" onClick={exit}>Exit</button>
          </div>
        </aside>
      </section>

      <section className="x-all view off" aria-label="All photos">
        <div className="x-top">
          <button className="lk x-aback">Back</button>
          <h2>{" "}</h2>
          <button className="lk x-amon">Months</button>
        </div>
        <div className="x-wall" />
        <div className="x-zoom">
          <button className="x-zi" aria-label="Larger photos">
            <svg viewBox="0 0 14 14"><path d="M7 1v12M1 7h12" /></svg>
          </button>
          <button className="x-zo" aria-label="Smaller photos">
            <svg viewBox="0 0 14 14"><path d="M1 7h12" /></svg>
          </button>
        </div>
      </section>

      <section className="x-mon view off" aria-label="Months">
        <div className="x-top">
          <button className="lk x-again">Intro</button>
          <button className="lk x-tofav">Favourites</button>
          <button className="lk x-tobrd">Signatures</button>
          <button className="lk x-mback">Back</button>
        </div>
        <div className="x-trk">
          <div className="x-pin">
            <div className="x-fl" />
            <div className="x-nm" aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="x-brd view off" aria-label="Signature board">
        <div className="side">
          <h2>That was the year</h2>
          <p className="sum">
            A photo a day, from a concert on the first night to Adomi Bridge on the last. In between: a climb up
            Afadzato, a handful of moons, two cats, one crab and a goat called Ronaldo. All of it on a Samsung phone.
          </p>
          <p className="say" aria-live="polite">Leave your name before you go. Everyone who comes after will see it.</p>
          <form>
            <input aria-label="Your name" placeholder="Your name" maxLength="28" autoComplete="name" spellCheck="false" />
            <button>Sign</button>
          </form>
          <div className="ft">
            <button className="lk x-bback">Back</button>
            <button className="lk export" hidden>Save as image</button>
            <button className="lk undo" hidden>Undo</button>
            <button className="lk" onClick={exit}>Exit</button>
          </div>
        </div>
        <div className="frame">
          <div className="board">
            <div className="world" aria-hidden="true"><svg><defs /></svg></div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Exhibition;
