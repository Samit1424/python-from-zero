// A lesson opens when its video goes live. On localhost everything is open; add ?at=2026-12-26T12:00:00Z to test a date.
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const now = () => local ? Date.parse(new URLSearchParams(location.search).get("at")) || Infinity : Date.now();
const isOpen = live => Date.parse(live) <= now();
const opens = (live, opts) => new Date(live).toLocaleString("en-US", opts);
const reloadAt = live => { const ms = Date.parse(live) - now(); if (ms > 0 && ms < 2 ** 31) setTimeout(() => location.reload(), ms + 1000); };
