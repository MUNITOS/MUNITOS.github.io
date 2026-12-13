const originals = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
const active = new Map();
globalThis.setTimeout = function(fn, delay, ...args) { const error = new Error().stack; const h = originals.setTimeout(function(...cbArgs) { active.delete(h); fn(...cbArgs); }, delay, ...args); active.set(h, { kind: 'timeout', delay, stack: error }); return h; };
globalThis.clearTimeout = function(h) { active.delete(h); return originals.clearTimeout(h); };
globalThis.setInterval = function(fn, delay, ...args) { const error = new Error().stack; const h = originals.setInterval(fn, delay, ...args); active.set(h, { kind: 'interval', delay, stack: error }); return h; };
globalThis.clearInterval = function(h) { active.delete(h); return originals.clearInterval(h); };
setInterval(() => { process.stderr.write('TIMERS ' + JSON.stringify([...active.values()].map(x=>({kind:x.kind,delay:x.delay,stack:x.stack.split('\n').slice(1,5)}))) + '\n'); }, 3000).unref();
await import('./02-automation/run.mjs');
