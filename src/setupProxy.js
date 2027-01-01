/*
  Only used by `npm start`, never by the live site. Runs the signature board's
  api/signatures.js on this computer, keeping the names in a file here, apart
  from the real board.
*/
const path = require("path");
const fs = require("fs");
const express = require("express");
const signatures = require("../api/signatures");

/* stands in for the database */
const board = path.join(process.cwd(), "node_modules/.cache/365-signatures.json");
const read = () => (fs.existsSync(board) ? JSON.parse(fs.readFileSync(board, "utf8")) : []);
const write = (list) => { fs.mkdirSync(path.dirname(board), { recursive: true }); fs.writeFileSync(board, JSON.stringify(list)); };
const store = {
  all: async () => read(),
  add: async (entry) => write([...read(), entry]),
  remove: async (entry) => write(read().filter((e) => e !== entry)),
  size: async () => read().length,
  count: async () => 1,
};

module.exports = (app) => {
  app.all("/api/signatures", express.json(), (req, res) => signatures(req, res, store));
};
