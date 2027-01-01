/*
  Only used by `npm start`, never by the live site. Runs the signature
  board and the likes on this computer, keeping them in files here, apart from
  the real ones.
*/
const path = require("path");
const fs = require("fs");
const express = require("express");
const signatures = require("../api/signatures");
const likes = require("../api/likes");

/* stands in for the database */
const file = (name) => path.join(process.cwd(), `node_modules/.cache/365-${name}.json`);
const read = (name) => (fs.existsSync(file(name)) ? JSON.parse(fs.readFileSync(file(name), "utf8")) : []);
const write = (name, list) => { fs.mkdirSync(path.dirname(file(name)), { recursive: true }); fs.writeFileSync(file(name), JSON.stringify(list)); };
const board = {
  all: async () => read("signatures"),
  add: async (entry) => write("signatures", [...read("signatures"), entry]),
  remove: async (entry) => write("signatures", read("signatures").filter((e) => e !== entry)),
  size: async () => read("signatures").length,
  count: async () => 1,
};
/* "photo:visitor" for every like */
const hearts = {
  all: async () => read("likes").reduce((n, l) => { const id = l.split(":")[0]; n[id] = (n[id] || 0) + 1; return n; }, {}),
  like: async (id, visitor, on) => {
    const list = new Set(read("likes"));
    list[on ? "add" : "delete"](`${id}:${visitor}`);
    write("likes", [...list]);
    return [...list].filter((l) => l.startsWith(`${id}:`)).length;
  },
};

module.exports = (app) => {
  app.all("/api/signatures", express.json(), (req, res) => signatures(req, res, board));
  app.all("/api/likes", express.json(), (req, res) => likes(req, res, hearts));
};
