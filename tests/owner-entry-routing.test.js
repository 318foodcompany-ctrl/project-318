"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const config = require("../vercel.json");

test("saved dashboard links redirect before Vercel serves the old static file", () => {
  const route = config.redirects.find(rule => rule.source === "/admin.html");
  assert.deepEqual(route, {
    source: "/admin.html",
    destination: "/owner-entry.html",
    permanent: false
  });
});
