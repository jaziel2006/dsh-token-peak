// Smoke-test the dsh-token-peak client bundle: load lib/client.js in a VM
// with a mocked __ModuleLoader__ + fake React, then exercise the pure
// schedule helpers through a test-only export injected into the factory.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const file = path.join(__dirname, '..', 'lib', 'client.js');
let src = fs.readFileSync(file, 'utf8');

// Inject test-only exports into the factory scope (real shipped code).
const MARK = 'exports.inject = inject;';
if (!src.includes(MARK)) throw new Error('marker not found');
src = src.replace(
  MARK,
  MARK + '\n\t\texports.__test = { isPeakAt: isPeakAt, nextTransition: nextTransition, stripSegments: stripSegments, parseTime: parseTime, fmtTime: fmtTime, resolveDayStatus: resolveDayStatus, Strip: Strip };',
);

let loaded = null;
const sandbox = {
  window: { __ModuleLoader__: { load(entry) { loaded = entry; } } },
  console,
  Object, Array, Number, String, Math, Date, JSON, Symbol, RegExp,
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: file });

if (!loaded) throw new Error('__ModuleLoader__.load was not called');
console.log('module id:', loaded.id);

const React = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useState: () => [undefined, () => {}],
  useEffect: () => {},
  useRef: () => ({ current: null }),
};
const mod = loaded.factory((name) => {
  if (name === 'react') return React;
  throw new Error('unexpected require: ' + name);
});
console.log('exports:', Object.keys(mod));
if (typeof mod.apply !== 'function') throw new Error('no apply');
if (!Array.isArray(mod.inject) || mod.inject.join(',') !== 'slots,locale') throw new Error('bad inject');
if (!mod.__test) throw new Error('no test exports');

const { isPeakAt, nextTransition, stripSegments, parseTime, fmtTime, resolveDayStatus, Strip } = mod.__test;
const assert = (cond, msg) => { if (!cond) throw new Error('ASSERT: ' + msg); };
const segChildren = (el) => {
  const out = [];
  const walk = (node) => {
    if (!node) return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (node.props && node.props.className === 'dsh-token-peak-seg') out.push(node);
  };
  (el.children || []).forEach(walk);
  return out;
};
const hasSeg = (el) => segChildren(el).length > 0;

// Strip: only amber (peak) segments are drawn; forced idle shows the green base
const stripEl = Strip({ minutes: 600, ranges: [{ start: 9 * 60, end: 23 * 60 }], forced: 'idle' });
assert(stripEl.type === 'div' && stripEl.props.className === 'dsh-token-peak-strip', 'strip root class');
assert(!hasSeg(stripEl), 'forced idle -> no amber segments (green base)');
const peakEl = Strip({ minutes: 600, ranges: [{ start: 9 * 60, end: 23 * 60 }], forced: 'peak' });
assert(hasSeg(peakEl), 'forced peak -> amber segment present');
const schedEl = Strip({ minutes: 600, ranges: [{ start: 9 * 60, end: 23 * 60 }] });
assert(hasSeg(schedEl) && segChildren(schedEl).length === 1, 'schedule -> amber segment per peak range');
const idleSchedEl = Strip({ minutes: 600, ranges: [], forced: null });
assert(!hasSeg(idleSchedEl), 'empty schedule -> no amber segments');

// resolveDayStatus: per-weekday manual overrides
assert(resolveDayStatus(undefined, 1, true) === true, 'no overrides -> schedule peak');
assert(resolveDayStatus({}, 1, false) === false, 'empty overrides -> schedule idle');
assert(resolveDayStatus({ '3': 'peak' }, 3, false) === true, 'forced peak wins over idle schedule');
assert(resolveDayStatus({ '3': 'peak' }, 3, true) === true, 'forced peak stays peak');
assert(resolveDayStatus({ '3': 'idle' }, 3, true) === false, 'forced idle wins over peak schedule');
assert(resolveDayStatus({ '3': 'peak' }, 4, false) === false, 'other weekday unaffected');
assert(resolveDayStatus({ '3': 'idle' }, 2, true) === true, 'non-overridden day follows schedule');
assert(resolveDayStatus({ '0': 'idle' }, 0, true) === false, 'sunday forced idle');
assert(resolveDayStatus({ '6': 'peak' }, 6, false) === true, 'saturday forced peak');
assert(resolveDayStatus({ '1': 'bogus' }, 1, true) === true, 'invalid value ignored -> schedule');

// parseTime / fmtTime
assert(parseTime('09:30') === 570, 'parseTime 09:30');
assert(parseTime('00:00') === 0, 'parseTime 00:00');
assert(parseTime('23:59') === 1439, 'parseTime 23:59');
assert(parseTime('24:00') === null, 'parseTime rejects 24:00');
assert(parseTime('9:5') === 545, 'parseTime 9:5');
assert(parseTime('') === null, 'parseTime empty');
assert(fmtTime(570) === '09:30', 'fmtTime 570');
assert(fmtTime(0) === '00:00', 'fmtTime 0');
assert(fmtTime(1439) === '23:59', 'fmtTime 1439');
assert(fmtTime(1440) === '00:00', 'fmtTime 1440 wraps');

// default day range 09:00-23:00
const day = [{ start: 9 * 60, end: 23 * 60 }];
assert(isPeakAt(day, 9 * 60) === true, '09:00 is peak');
assert(isPeakAt(day, 22 * 60 + 59) === true, '22:59 is peak');
assert(isPeakAt(day, 23 * 60) === false, '23:00 is idle');
assert(isPeakAt(day, 8 * 60 + 59) === false, '08:59 idle');
assert(isPeakAt(day, 0) === false, '00:00 idle');

let tr = nextTransition(day, 22 * 60 + 50);
assert(tr.at === 23 * 60 && tr.peak === false && tr.minutes === 10, 'next 23:00 idle');
tr = nextTransition(day, 23 * 60 + 5);
assert(tr.at === 9 * 60 && tr.peak === true && tr.minutes === 595, 'next 09:00 peak (wrap)');
tr = nextTransition(day, 9 * 60);
assert(tr.at === 23 * 60, '09:00 -> 23:00');
tr = nextTransition(day, 23 * 60);
assert(tr.at === 9 * 60 && tr.peak === true, '23:00 -> 09:00');

// night range 23:00-09:00 (wrap)
const night = [{ start: 23 * 60, end: 9 * 60 }];
assert(isPeakAt(night, 23 * 60) === true, '23:00 night peak');
assert(isPeakAt(night, 3 * 60) === true, '03:00 night peak');
assert(isPeakAt(night, 8 * 60 + 59) === true, '08:59 night peak');
assert(isPeakAt(night, 9 * 60) === false, '09:00 idle');
assert(isPeakAt(night, 22 * 60 + 59) === false, '22:59 idle');
tr = nextTransition(night, 2 * 60);
assert(tr.at === 9 * 60 && tr.peak === false, 'night -> 09:00 idle');
tr = nextTransition(night, 12 * 60);
assert(tr.at === 23 * 60 && tr.peak === true, 'day -> 23:00 peak');

// all-day range {0, 1440}
const allDay = [{ start: 0, end: 1440 }];
assert(isPeakAt(allDay, 0) === true && isPeakAt(allDay, 720) === true && isPeakAt(allDay, 1439) === true, 'all day peak');
assert(nextTransition(allDay, 100) === null, 'all day steady');

// empty ranges
assert(isPeakAt([], 100) === false, 'empty idle');
assert(nextTransition([], 100) === null, 'empty steady');

// two adjacent ranges where an end coincides with a start -> always peak
const two = [{ start: 9 * 60, end: 23 * 60 }, { start: 23 * 60, end: 9 * 60 }];
assert(isPeakAt(two, 5 * 60) === true && isPeakAt(two, 12 * 60) === true, 'coincident ranges cover day');
assert(nextTransition(two, 12 * 60) === null, 'coincident ranges steady');

// strip segments
const segs = stripSegments(day);
assert(segs.length === 1 && segs[0].peak === true, 'day one segment');
assert(Math.abs(segs[0].left - 37.5) < 1e-9 && Math.abs(segs[0].width - 58.3333) < 1e-3, 'day segment geometry');
const nsegs = stripSegments(night);
assert(nsegs.length === 2 && nsegs.every((s) => s.peak), 'night two wrap segments');
assert(Math.abs(nsegs[0].left - 95.8333) < 1e-3, 'night seg1 left');
assert(stripSegments([]).length === 1 && stripSegments([])[0].peak === false, 'empty strip idle');
assert(stripSegments(allDay).length === 1 && stripSegments(allDay)[0].peak === true, 'all-day strip');

// zero-length range skipped
const bad = [{ start: 600, end: 600 }, { start: 9 * 60, end: 23 * 60 }];
assert(isPeakAt(bad, 10 * 60) === true, 'zero-length skipped, later range wins');
assert(isPeakAt(bad, 0) === false, 'zero-length skipped idle');

console.log('ALL LOGIC CHECKS PASSED');
