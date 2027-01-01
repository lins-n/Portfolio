import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

/* a few of the favourites, from public/exhibition */
const PHOTOS = ["01/41", "05/04", "10/26", "01/44", "08/06", "12/04", "04/27", "12/31"];

const V2Archive = () => (
  <section
    id="archive"
    className="py-24 lg:py-32"
    style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
  >
    <motion.div
      className="v2-section"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      viewport={{ once: true }}
    >
      <Link
        to="/365"
        className="group grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center"
        style={{ textDecoration: "none" }}
      >
        <div className="lg:col-span-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#6757d4] mb-3">04</p>
          <h2
            className="font-grotesk text-[#ebebeb]"
            style={{ fontSize: "clamp(6rem, 15vw, 13rem)", fontWeight: 600, lineHeight: 0.85, letterSpacing: "-0.04em", marginLeft: "-0.04em" }}
          >
            365
          </h2>
          <p
            className="font-grotesk mt-8"
            style={{ color: "#999", fontWeight: 300, fontSize: "1.05rem", lineHeight: 1.7, maxWidth: "24rem" }}
          >
            I took a photo every day of 2026. These are the ones I kept coming back to.
          </p>
          <span className="inline-block mt-10 px-8 py-4 font-grotesk text-base text-[#ebebeb] border border-[#6757d4] group-hover:bg-[#6757d4] transition-colors duration-300">
            Enter the exhibition
          </span>
        </div>

        <div className="lg:col-span-7 grid grid-cols-4 gap-2 md:gap-2.5">
          {PHOTOS.map((photo) => (
            <div key={photo} className="overflow-hidden" style={{ aspectRatio: "3 / 4" }}>
              <img
                src={`/exhibition/${photo}-s.webp`}
                alt=""
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </Link>
    </motion.div>
  </section>
);

export default V2Archive;
