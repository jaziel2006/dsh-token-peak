/**
 * dsh-token-peak — client half source. Compiled into lib/client.js (the
 * browser bundle served at /plugins/dsh-token-peak/client.js through the
 * `dsh.client` manifest). Written in the family "UMD + inline types" style
 * (see dsh-quota-panel): the shipped artifact is exactly this file with the
 * type annotations stripped, so keep lib/client.js in sync when editing.
 *
 * Registers one `sidebar.footer.action` slot entry rendering a compact
 * "token usage peak / idle" indicator at the BOTTOM of the left sidebar —
 * the row above the settings button — right-aligned:
 *
 *   [● 高峰 21:37 · 23:00 转空闲] [━━ 24h 时段条 ━━]
 *
 * The status is a pure function of the local clock and a configurable set of
 * "peak" time ranges (default 09:00–23:00: daytime is peak, deep night is
 * idle). Clicking the capsule opens a small settings card where the peak
 * schedule can be edited (multiple ranges, midnight wrap allowed), presets
 * applied, or the indicator hidden — persisted to localStorage under
 * `dsh.tokenPeak.v1`, never sent anywhere.
 */
(window as any).__ModuleLoader__.load({
	id: "dsh-token-peak",
	factory: (require) => {
		var module = { exports: {} as any };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		var React = require("react");

		var NS = "token-peak";
		var STORAGE_KEY = "dsh.tokenPeak.v1";
		var MINUTE = 60;
		var DAY = 24 * 60;

		/** i18n: namespace registered into the shell locale service (apply). */
		var DICT: Record<string, Record<string, string>> = {
			zh: {
				title: "Token 时段",
				peak: "高峰",
				idle: "空闲",
				currentPeak: "当前为 Token 使用高峰时段",
				currentIdle: "当前为 Token 使用空闲时段",
				nextTransit: "{time} 转 {status}",
				inMinutes: "{n} 分钟后",
				inHours: "{h} 小时 {m} 分后",
				steadyPeak: "全天高峰，无切换",
				steadyIdle: "全天空闲，无切换",
				rangesTitle: "高峰时段",
				addRange: "+ 添加时段",
				presetsTitle: "预设",
				presetDay: "白天 09–12 · 14–18",
				expandPresets: "展开预设",
				collapsePresets: "收起预设",
				reset: "恢复默认",
				hide: "隐藏指示器",
				show: "显示指示器",
				close: "关闭",
				invalidHint: "时段的开始与结束不能相同",
				hint: "高峰时段内的请求记为「高峰」，其余为「空闲」。可为每天单独指定状态。",
				restoreLabel: "显示 Token 时段指示器",
				dailyTitle: "每日状态",
				follow: "跟随时段",
				manualPeak: "今日手动：高峰（忽略时段）",
				manualIdle: "今日手动：空闲（忽略时段）",
				d0: "周日",
				d1: "周一",
				d2: "周二",
				d3: "周三",
				d4: "周四",
				d5: "周五",
				d6: "周六"
			},
			en: {
				title: "Token peak",
				peak: "Peak",
				idle: "Idle",
				currentPeak: "Currently a token-usage peak period",
				currentIdle: "Currently a token-usage idle period",
				nextTransit: "{time} → {status}",
				inMinutes: "in {n} min",
				inHours: "in {h}h {m}m",
				steadyPeak: "Peak all day, no transition",
				steadyIdle: "Idle all day, no transition",
				rangesTitle: "Peak ranges",
				addRange: "+ Add range",
				presetsTitle: "Presets",
				presetDay: "Day 09–12 · 14–18",
				expandPresets: "Expand presets",
				collapsePresets: "Collapse presets",
				reset: "Reset defaults",
				hide: "Hide indicator",
				show: "Show indicator",
				close: "Close",
				invalidHint: "Start and end must differ",
				hint: "Requests inside peak ranges count as peak; everything else is idle. You can also force a status per weekday.",
				restoreLabel: "Show the token-peak indicator",
				dailyTitle: "Daily status",
				follow: "Follow",
				manualPeak: "Manual today: peak (schedule ignored)",
				manualIdle: "Manual today: idle (schedule ignored)",
				d0: "Sun",
				d1: "Mon",
				d2: "Tue",
				d3: "Wed",
				d4: "Thu",
				d5: "Fri",
				d6: "Sat"
			}
		};

		var CSS = [
			'#dsh-token-peak{display:flex;align-items:center;gap:8px;margin-left:auto;min-width:0;max-width:100%;color:var(--dsw-alias-label-primary,#1b1b1c);font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);font-size:12px;line-height:1.4}',
			'#dsh-token-peak .dsh-token-peak-capsule{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));border-radius:999px;background:var(--dsw-alias-bg-layer-2,#fff);cursor:pointer;font:inherit;color:inherit;white-space:nowrap;transition:background-color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-capsule:hover{background:var(--dsw-alias-bg-overlay,#ebeef2)}',
			'#dsh-token-peak .dsh-token-peak-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--dsw-static-green-500,#22c55e)}',
			'#dsh-token-peak .dsh-token-peak-dot.state-peak{background:var(--dsw-static-amber-500,#f59e0b)}',
			'#dsh-token-peak .dsh-token-peak-status{font-weight:600;font-variant-numeric:tabular-nums}',
			'#dsh-token-peak .dsh-token-peak-status.state-peak{color:var(--dsw-static-amber-600,#d97706)}',
			'#dsh-token-peak .dsh-token-peak-status.state-idle{color:var(--dsw-static-green-600,#16a34a)}',
			'#dsh-token-peak .dsh-token-peak-next{color:var(--dsw-alias-label-tertiary,#818590);font-variant-numeric:tabular-nums}',
			'#dsh-token-peak .dsh-token-peak-strip{position:relative;flex:none;width:76px;height:6px;overflow:hidden;border-radius:999px;background:var(--dsw-static-green-500,#22c55e);opacity:.9}',
			'#dsh-token-peak .dsh-token-peak-seg{position:absolute;top:0;bottom:0;background:var(--dsw-static-amber-500,#f59e0b)}',
			'#dsh-token-peak .dsh-token-peak-mark{position:absolute;top:-1px;bottom:-1px;width:2px;border-radius:2px;background:var(--dsw-alias-label-primary,#1b1b1c)}',
			'#dsh-token-peak .dsh-token-peak-restore{display:inline-grid;place-items:center;width:20px;height:20px;padding:0;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));border-radius:50%;background:var(--dsw-alias-bg-layer-2,#fff);color:var(--dsw-alias-label-secondary,#61666b);font-size:11px;line-height:1;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-restore:hover{color:var(--dsw-alias-label-primary,#1b1b1c);background:var(--dsw-alias-bg-overlay,#ebeef2)}',
			'#dsh-token-peak .dsh-token-peak-card{position:fixed;z-index:1400;width:276px;max-width:calc(100vw - 24px);padding:12px 14px 13px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));border-radius:14px;background:var(--dsw-alias-bg-layer-2,#fff);box-shadow:var(--dsw-shadow-lv3,0 8px 26px rgba(15,17,21,.12),0 2px 6px rgba(15,17,21,.06));box-sizing:border-box;color:var(--dsw-alias-label-primary,#1b1b1c);font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);font-size:12px;line-height:1.5}',
			'#dsh-token-peak .dsh-token-peak-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
			'#dsh-token-peak .dsh-token-peak-card-title{font-size:13px;font-weight:600;line-height:20px}',
			'#dsh-token-peak .dsh-token-peak-card-close{display:inline-grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#61666b);font-size:13px;line-height:1;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-card-close:hover{color:var(--dsw-alias-label-primary,#1b1b1c);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-card-line{color:var(--dsw-alias-label-primary,#1b1b1c);font-size:12px;line-height:20px}',
			'#dsh-token-peak .dsh-token-peak-card-line.state-peak{color:var(--dsw-static-amber-600,#d97706)}',
			'#dsh-token-peak .dsh-token-peak-card-line.state-idle{color:var(--dsw-static-green-600,#16a34a)}',
			'#dsh-token-peak .dsh-token-peak-card-sub{color:var(--dsw-alias-label-secondary,#61666b);font-size:12px;line-height:20px}',
			'#dsh-token-peak .dsh-token-peak-card .dsh-token-peak-strip{width:100%;height:7px;margin:8px 0 10px}',
			'#dsh-token-peak .dsh-token-peak-section-title{margin:10px 0 5px;color:var(--dsw-alias-label-primary,#1b1b1c);font-size:12px;font-weight:600;line-height:18px}',
			'#dsh-token-peak .dsh-token-peak-range-row{display:flex;align-items:center;gap:6px;padding:3px 0}',
			'#dsh-token-peak .dsh-token-peak-range-row input[type=time]{flex:1;min-width:0;padding:3px 6px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:8px;background:var(--dsw-alias-bg-layer-1,#fff);color:var(--dsw-alias-label-primary,#1b1b1c);font:inherit;font-size:12px;line-height:18px;box-sizing:border-box}',
			'#dsh-token-peak .dsh-token-peak-range-row input[type=time]:focus{outline:none;border-color:var(--dsw-static-deepseek-500,#4176e6)}',
			'#dsh-token-peak .dsh-token-peak-range-sep{flex:none;color:var(--dsw-alias-label-tertiary,#818590)}',
			'#dsh-token-peak .dsh-token-peak-range-del{flex:none;display:inline-grid;place-items:center;width:22px;height:22px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#61666b);font-size:13px;line-height:1;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-range-del:hover{color:var(--dsw-static-red-500,#ef4444);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-add{margin-top:2px;padding:3px 10px;border:1px dashed var(--dsw-alias-border-l2,rgba(0,0,0,.18));border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#61666b);font:inherit;font-size:12px;line-height:18px;cursor:pointer;transition:color 120ms ease,background-color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-add:hover{color:var(--dsw-alias-label-primary,#1b1b1c);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-presets{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
			'#dsh-token-peak .dsh-token-peak-chip{padding:2px 9px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,#61666b);font:inherit;font-size:11px;line-height:18px;cursor:pointer;transition:color 120ms ease,background-color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-chip:hover{color:var(--dsw-static-deepseek-500,#4176e6);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:9px;border-top:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.06))}',
			'#dsh-token-peak .dsh-token-peak-card-btn{padding:3px 10px;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#61666b);font:inherit;font-size:12px;line-height:18px;cursor:pointer;transition:color 120ms ease,background-color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-card-btn:hover{color:var(--dsw-alias-label-primary,#1b1b1c);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-invalid{color:var(--dsw-static-red-500,#ef4444);font-size:11px;line-height:16px}',
			'#dsh-token-peak .dsh-token-peak-hint{margin-top:8px;color:var(--dsw-alias-label-tertiary,#818590);font-size:11px;line-height:16px}',
			'#dsh-token-peak .dsh-token-peak-day-row{display:flex;align-items:center;gap:6px;padding:2px 0}',
			'#dsh-token-peak .dsh-token-peak-day-label{flex:none;width:34px;color:var(--dsw-alias-label-secondary,#61666b);font-size:12px;line-height:18px}',
			'#dsh-token-peak .dsh-token-peak-day-btn{flex:1;min-width:0;padding:2px 0;border:1px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#61666b);font:inherit;font-size:11px;line-height:18px;cursor:pointer;transition:color 120ms ease,background-color 120ms ease,border-color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-day-btn:hover{color:var(--dsw-alias-label-primary,#1b1b1c);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-day-btn.is-active{color:var(--dsw-static-deepseek-500,#4176e6);border-color:var(--dsw-static-deepseek-500,#4176e6);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}',
			'#dsh-token-peak .dsh-token-peak-day-btn.is-peak.is-active{color:var(--dsw-static-amber-600,#d97706);border-color:var(--dsw-static-amber-500,#f59e0b)}',
			'#dsh-token-peak .dsh-token-peak-day-btn.is-idle.is-active{color:var(--dsw-static-green-600,#16a34a);border-color:var(--dsw-static-green-500,#22c55e)}',
			'#dsh-token-peak .dsh-token-peak-collapse{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:10px;padding:6px 0 2px;border:0;border-top:1px solid var(--dsw-alias-border-l1,rgba(0,0,0,.06));background:transparent;color:var(--dsw-alias-label-primary,#1b1b1c);font:inherit;font-size:12px;font-weight:600;line-height:18px;cursor:pointer;transition:color 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-collapse:hover{color:var(--dsw-static-deepseek-500,#4176e6)}',
			'#dsh-token-peak .dsh-token-peak-collapse .dsh-token-peak-chevron{color:var(--dsw-alias-label-tertiary,#818590);font-size:10px;transition:transform 120ms ease}',
			'#dsh-token-peak .dsh-token-peak-collapse.is-open .dsh-token-peak-chevron{transform:rotate(90deg)}'
		].join("\n");

		// ---------- time & schedule helpers ----------

		/** "09:30" -> minutes-of-day; null when unparseable. */
		function parseTime(text: string): number | null {
			if (typeof text !== "string") return null;
			var m = /^(\d{1,2}):(\d{1,2})$/.exec(text.trim());
			if (!m) return null;
			var h = Number(m[1]);
			var mi = Number(m[2]);
			if (h > 23 || mi > 59) return null;
			return h * MINUTE + mi;
		}

		/** minutes-of-day -> "09:30". */
		function fmtTime(minutes: number): string {
			var h = Math.floor(minutes / MINUTE) % 24;
			var mi = minutes % MINUTE;
			return (h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi;
		}

		/** Whether minutes-of-day `t` falls inside any peak range (midnight wrap supported). */
		function isPeakAt(ranges: Array<{ start: number; end: number }>, t: number): boolean {
			if (!Array.isArray(ranges) || ranges.length === 0) return false;
			for (var i = 0; i < ranges.length; i++) {
				var s = ranges[i].start;
				var e = ranges[i].end;
				if (!(s >= 0) || !(e >= 0)) continue;
				if (s === e) continue;
				if (s < e) {
					if (t >= s && t < e) return true;
				} else if (t >= s || t < e) {
					return true;
				}
			}
			return false;
		}

		/**
		 * Effective peak flag for a day: a manual per-weekday override
		 * ("peak" | "idle" keyed by Date.getDay()) wins over the schedule;
		 * otherwise the schedule result stands. Pure helper, unit-tested.
		 */
		function resolveDayStatus(dayOverrides: Record<string, string> | undefined, dayIndex: number, schedulePeak: boolean): boolean {
			var v = dayOverrides && dayOverrides[String(dayIndex)];
			if (v === "peak") return true;
			if (v === "idle") return false;
			return schedulePeak === true;
		}

		/** Next minute-of-day where the status flips, or null when steady. */
		function nextTransition(ranges: Array<{ start: number; end: number }>, t: number): { at: number; peak: boolean; minutes: number } | null {
			var cur = isPeakAt(ranges, t);
			for (var m = 1; m <= DAY; m++) {
				var at = (t + m) % DAY;
				if (isPeakAt(ranges, at) !== cur) {
					return { at: at, peak: isPeakAt(ranges, at), minutes: m };
				}
			}
			return null;
		}

		/** 24h strip segments: { left, width } in % of the day, peak=true amber. */
		function stripSegments(ranges: Array<{ start: number; end: number }>): Array<{ left: number; width: number; peak: boolean }> {
			if (!Array.isArray(ranges) || ranges.length === 0) {
				return [{ left: 0, width: 100, peak: false }];
			}
			var segs: Array<{ left: number; width: number; peak: boolean }> = [];
			for (var i = 0; i < ranges.length; i++) {
				var s = ranges[i].start;
				var e = ranges[i].end;
				if (!(s >= 0) || !(e >= 0) || s === e) continue;
				if (s < e) {
					segs.push({ left: (s / DAY) * 100, width: ((e - s) / DAY) * 100, peak: true });
				} else {
					segs.push({ left: (s / DAY) * 100, width: ((DAY - s) / DAY) * 100, peak: true });
					segs.push({ left: 0, width: (e / DAY) * 100, peak: true });
				}
			}
			if (segs.length === 0) return [{ left: 0, width: 100, peak: false }];
			return segs;
		}

		// ---------- persistence ----------

		function readSettings(): { ranges: Array<{ start: number; end: number }>; hidden: boolean; dayOverrides: Record<string, string> } {
			var base: { ranges: Array<{ start: number; end: number }>; hidden: boolean; dayOverrides: Record<string, string> } = { ranges: [{ start: 9 * MINUTE, end: 12 * MINUTE }, { start: 14 * MINUTE, end: 18 * MINUTE }], hidden: false, dayOverrides: {} };
			try {
				var raw = globalThis.localStorage.getItem(STORAGE_KEY);
				if (raw !== null) {
					var parsed = JSON.parse(raw);
					if (parsed && typeof parsed === "object") {
						if (Array.isArray(parsed.ranges)) {
							var clean: Array<{ start: number; end: number }> = [];
							for (var i = 0; i < parsed.ranges.length; i++) {
								var r = parsed.ranges[i];
								var s = Number(r && r.start);
								var e = Number(r && r.end);
								if (Number.isFinite(s) && Number.isFinite(e) && s >= 0 && s < DAY && e >= 0 && e <= DAY && s !== e) {
									clean.push({ start: s, end: e });
								}
							}
							if (clean.length > 0) base.ranges = clean;
						}
						if (parsed.hidden === true) base.hidden = true;
						if (parsed.dayOverrides && typeof parsed.dayOverrides === "object") {
							var overrides: Record<string, string> = {};
							for (var d = 0; d < 7; d++) {
								var v = (parsed.dayOverrides as Record<string, unknown>)[String(d)];
								if (v === "peak" || v === "idle") overrides[String(d)] = v;
							}
							base.dayOverrides = overrides;
						}
					}
				}
			} catch (err) {}
			return base;
		}

		function writeSettings(settings: { ranges: Array<{ start: number; end: number }>; hidden: boolean; dayOverrides: Record<string, string> }) {
			try {
				globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
			} catch (err) {}
		}

		function fmtCountdown(minutes: number, t: (key: string, params?: Record<string, unknown>) => string): string {
			if (minutes < 60) return t("inMinutes", { n: minutes });
			var h = Math.floor(minutes / 60);
			var m = minutes % 60;
			return t("inHours", { h: h, m: m });
		}

		/** The 24h strip element (shared by capsule and card). `forced` ("peak" | "idle") renders a full-day solid strip. */
		function Strip(props: { minutes: number; ranges: Array<{ start: number; end: number }>; forced?: "peak" | "idle" | null }) {
			var minutes = props.minutes;
			var ranges = props.ranges;
			var forced = props.forced;
			var segs = forced ? [{ left: 0, width: 100, peak: forced === "peak" }] : stripSegments(ranges);
			// The strip base is green (idle); only amber segments are drawn, so a
			// `peak: false` segment (forced idle / no peak ranges) shows the base.
			var children: any[] = [];
			for (var i = 0; i < segs.length; i++) {
				if (!segs[i].peak) continue;
				children.push(React.createElement("div", {
					key: "seg" + i,
					className: "dsh-token-peak-seg",
					style: { left: segs[i].left + "%", width: segs[i].width + "%" }
				}));
			}
			children.push(React.createElement("div", {
				key: "mark",
				className: "dsh-token-peak-mark",
				style: { left: ((minutes / DAY) * 100) + "%" }
			}));
			return React.createElement("div", { className: "dsh-token-peak-strip" }, children);
		}

		const inject = ["slots", "locale"];

		function apply(ctx: any) {
			// Standard cordis effect: setup runs now, the RETURNED function is the
			// disposer (do NOT invoke the callback inline).
			ctx.effect(function () {
				var tag = document.createElement("style");
				tag.dataset.plugin = "dsh-token-peak";
				tag.textContent = CSS;
				document.head.append(tag);
				return function () { tag.remove(); };
			});

			function TokenPeakWidget(props: any) {
				var t = props.t;
				var wide = props.wide;
				var settingsState = React.useState(readSettings);
				var settings = settingsState[0];
				var nowState = React.useState(function () { return new Date(); });
				var now = nowState[0];
				var openState = React.useState(false);
				var open = openState[0];
				var anchorState = React.useState(null);
				var anchor = anchorState[0];
				var draftState = React.useState(null);
				var draft = draftState[0];
				var invalidState = React.useState(false);
				var hasInvalid = invalidState[0];
				var presetsOpenState = React.useState(false);
				var presetsOpen = presetsOpenState[0];
				var rangesOpenState = React.useState(false);
				var rangesOpen = rangesOpenState[0];
				var dailyOpenState = React.useState(false);
				var dailyOpen = dailyOpenState[0];
				var capsuleRef = React.useRef(null);
				var cardRef = React.useRef(null);

				var commit = function (patch: Partial<{ ranges: Array<{ start: number; end: number }>; hidden: boolean; dayOverrides: Record<string, string> }>) {
					var next = Object.assign({}, settings, patch);
					writeSettings(next);
					settingsState[1](next);
				};

				// Clock tick (every 15s; refresh on tab visibility change).
				React.useEffect(function () {
					var tick = function () { nowState[1](new Date()); };
					tick();
					var id = window.setInterval(tick, 15000);
					var onVis = function () { if (!document.hidden) tick(); };
					document.addEventListener("visibilitychange", onVis);
					return function () {
						window.clearInterval(id);
						document.removeEventListener("visibilitychange", onVis);
					};
				}, []);

				var ranges = settings.ranges;
				var hidden = settings.hidden === true;
				var dayOverrides = settings.dayOverrides || {};
				var dayIndex = now.getDay();
				var dayOverride = dayOverrides[String(dayIndex)];
				var overridden = dayOverride === "peak" || dayOverride === "idle";
				var minutes = now.getHours() * MINUTE + now.getMinutes();
				var curPeak = overridden ? dayOverride === "peak" : isPeakAt(ranges, minutes);
				var transit = overridden ? null : nextTransition(ranges, minutes);

				var openCard = function () {
					var el = capsuleRef.current;
					if (el) {
						var rect = el.getBoundingClientRect();
						var vw = window.innerWidth;
						var CARD_W = 276;
						// Default open position: centered above the pill, growing
						// upward; clamped horizontally so the card stays visible.
						var left = rect.left + rect.width / 2 - CARD_W / 2;
						left = Math.max(8, Math.min(left, vw - 8 - CARD_W));
						anchorState[1]({
							left: left,
							bottom: Math.max(8, window.innerHeight - rect.top + 8),
							maxHeight: "calc(100vh - 24px)",
							overflowY: "auto"
						});
					} else {
						anchorState[1]({ right: 12, bottom: 96 });
					}
					draftState[1](ranges.map(function (r) {
						return { startText: fmtTime(r.start), endText: fmtTime(r.end) };
					}));
					invalidState[1](false);
					openState[1](true);
				};
				var closeCard = function () {
					openState[1](false);
					draftState[1](null);
				};

				// Close on outside click / Esc while the card is open.
				React.useEffect(function () {
					if (!open) return;
					var onDown = function (event: PointerEvent) {
						var target = event.target as Node | null;
						var card = cardRef.current;
						var cap = capsuleRef.current;
						if (card && card.contains(target)) return;
						if (cap && cap.contains(target)) return;
						closeCard();
					};
					var onKey = function (event: KeyboardEvent) {
						if (event.key === "Escape") closeCard();
					};
					document.addEventListener("pointerdown", onDown);
					document.addEventListener("keydown", onKey);
					return function () {
						document.removeEventListener("pointerdown", onDown);
						document.removeEventListener("keydown", onKey);
					};
				}, [open]);

				// ---------- schedule editing (draft -> committed) ----------
				var updateDraft = function (index: number, field: "startText" | "endText", value: string) {
					if (!draft) return;
					var next = draft.slice();
					next[index] = Object.assign({}, next[index]);
					next[index][field] = value;
					draftState[1](next);
					var s = parseTime(next[index].startText);
					var e = parseTime(next[index].endText);
					if (s !== null && e !== null && s !== e) {
						var newRanges = ranges.slice();
						newRanges[index] = { start: s, end: e };
						invalidState[1](false);
						commit({ ranges: newRanges });
					} else {
						invalidState[1](true);
					}
				};
				var addRow = function () {
					if (!draft) return;
					var next = draft.slice();
					next.push({ startText: "09:00", endText: "23:00" });
					draftState[1](next);
				};
				var removeRow = function (index: number) {
					var newRanges = ranges.slice();
					newRanges.splice(index, 1);
					commit({ ranges: newRanges });
					if (draft) {
						var next = draft.slice();
						next.splice(index, 1);
						draftState[1](next.length ? next : null);
					}
				};
				var applyPreset = function (presetRanges: Array<{ start: number; end: number }>) {
					var newRanges = presetRanges.map(function (r) { return { start: r.start, end: r.end }; });
					commit({ ranges: newRanges });
					draftState[1](newRanges.map(function (r) { return { startText: fmtTime(r.start), endText: fmtTime(r.end) }; }));
					invalidState[1](false);
				};
				var resetDefaults = function () {
					var def = { ranges: [{ start: 9 * MINUTE, end: 12 * MINUTE }, { start: 14 * MINUTE, end: 18 * MINUTE }], hidden: false, dayOverrides: {} };
					commit(def);
					draftState[1](def.ranges.map(function (r) { return { startText: fmtTime(r.start), endText: fmtTime(r.end) }; }));
					invalidState[1](false);
				};
				var toggleHidden = function () {
					commit({ hidden: !hidden });
					if (!hidden) closeCard();
				};
				var setDayOverride = function (day: number, value: string) {
					var overrides = Object.assign({}, dayOverrides);
					if (value === "peak" || value === "idle") overrides[String(day)] = value;
					else delete overrides[String(day)];
					commit({ dayOverrides: overrides });
				};

				// Collapsed rail: render nothing.
				if (!wide) return null;

				var statusText = curPeak ? t("peak") : t("idle");
				var nextText = overridden
					? (curPeak ? t("manualPeak") : t("manualIdle"))
					: (transit
						? t("nextTransit", { time: fmtTime(transit.at), status: transit.peak ? t("peak") : t("idle") }) + " · " + fmtCountdown(transit.minutes, t)
						: (curPeak ? t("steadyPeak") : t("steadyIdle")));
				var rangeSummary = ranges.map(function (r) { return fmtTime(r.start) + "–" + fmtTime(r.end); }).join(", ");
				var titleLines = [
					(curPeak ? t("currentPeak") : t("currentIdle")) + (overridden ? "（" + t("d" + dayIndex) + "）" : ""),
					nextText,
					t("rangesTitle") + ": " + (rangeSummary || "—")
				];

				var presets = [
					{ id: "day", label: t("presetDay"), ranges: [{ start: 9 * MINUTE, end: 12 * MINUTE }, { start: 14 * MINUTE, end: 18 * MINUTE }] }
				];

				// ---------- capsule (main view: the current period only) ----------
				var capsule = React.createElement("button", {
					ref: capsuleRef,
					className: "dsh-token-peak-capsule",
					type: "button",
					title: titleLines.join("\n"),
					"aria-expanded": open ? "true" : "false",
					onClick: function () { open ? closeCard() : openCard(); }
				}, [
					React.createElement("span", { key: "dot", className: "dsh-token-peak-dot state-" + (curPeak ? "peak" : "idle") }),
					React.createElement("span", { key: "status", className: "dsh-token-peak-status state-" + (curPeak ? "peak" : "idle") }, statusText)
				]);

				// ---------- settings card ----------
				var card = null;
				if (open) {
					var cardStyle = anchor || { right: 12, bottom: 96 };
					var rows: any[] = [];
					if (draft) {
						for (var i = 0; i < draft.length; i++) {
							(function (index: number) {
								rows.push(React.createElement("div", { key: "row" + index, className: "dsh-token-peak-range-row" },
									React.createElement("input", {
										type: "time",
										value: draft[index].startText,
										"aria-label": "start",
										onChange: function (event: any) { updateDraft(index, "startText", event.target.value); }
									}),
									React.createElement("span", { className: "dsh-token-peak-range-sep" }, "–"),
									React.createElement("input", {
										type: "time",
										value: draft[index].endText,
										"aria-label": "end",
										onChange: function (event: any) { updateDraft(index, "endText", event.target.value); }
									}),
									React.createElement("button", {
										className: "dsh-token-peak-range-del",
										type: "button",
										title: t("close"),
										onClick: function () { removeRow(index); }
									}, "×")));
							})(i);
						}
					}
					var presetChips = presets.map(function (preset) {
						return React.createElement("button", {
							key: preset.id,
							className: "dsh-token-peak-chip",
							type: "button",
							onClick: function () { applyPreset(preset.ranges); }
						}, preset.label);
					});
					var dayRows: any[] = [];
					for (var d = 0; d < 7; d++) {
						(function (day: number) {
							var cur = dayOverrides[String(day)] || "follow";
							var btns = ["follow", "peak", "idle"].map(function (opt) {
								var active = cur === opt;
								var cls = "dsh-token-peak-day-btn"
									+ (active ? " is-active" : "")
									+ (opt === "peak" ? " is-peak" : "")
									+ (opt === "idle" ? " is-idle" : "");
								var label = opt === "follow" ? t("follow") : (opt === "peak" ? t("peak") : t("idle"));
								return React.createElement("button", {
									key: opt,
									className: cls,
									type: "button",
									"aria-pressed": active ? "true" : "false",
									onClick: function () { setDayOverride(day, opt); }
								}, label);
							});
							dayRows.push(React.createElement("div", { key: "day" + day, className: "dsh-token-peak-day-row" },
								React.createElement("span", { className: "dsh-token-peak-day-label" }, t("d" + day)),
								btns));
						})(d);
					}
					card = React.createElement("div", {
						ref: cardRef,
						className: "dsh-token-peak-card",
						style: cardStyle
					}, [
						React.createElement("div", { key: "head", className: "dsh-token-peak-card-head" },
							React.createElement("span", { className: "dsh-token-peak-card-title" }, t("title")),
							React.createElement("button", {
								className: "dsh-token-peak-card-close",
								type: "button",
								title: t("close"),
								"aria-label": t("close"),
								onClick: closeCard
							}, "×")),
						React.createElement("div", { key: "status", className: "dsh-token-peak-card-line state-" + (curPeak ? "peak" : "idle") },
							(curPeak ? t("currentPeak") : t("currentIdle")) + " · " + fmtTime(minutes)),
						React.createElement("div", { key: "next", className: "dsh-token-peak-card-sub" }, nextText),
						React.createElement(Strip, { key: "strip", minutes: minutes, ranges: ranges, forced: overridden ? (curPeak ? "peak" : "idle") : null }),
						React.createElement("button", {
							key: "rt",
							className: "dsh-token-peak-collapse" + (rangesOpen ? " is-open" : ""),
							type: "button",
							"aria-expanded": rangesOpen ? "true" : "false",
							title: rangesOpen ? t("collapsePresets") : t("expandPresets"),
							onClick: function () { rangesOpenState[1](!rangesOpen); }
						}, [
							React.createElement("span", { key: "label" }, t("rangesTitle")),
							React.createElement("span", { key: "chev", className: "dsh-token-peak-chevron" }, "▸")
						]),
						rangesOpen ? (rows.length ? rows : React.createElement("div", { key: "empty", className: "dsh-token-peak-card-sub" }, "—")) : null,
						rangesOpen && hasInvalid ? React.createElement("div", { key: "inv", className: "dsh-token-peak-invalid" }, t("invalidHint")) : null,
						rangesOpen ? React.createElement("button", { key: "add", className: "dsh-token-peak-add", type: "button", onClick: addRow }, t("addRange")) : null,
						React.createElement("button", {
							key: "pt",
							className: "dsh-token-peak-collapse" + (presetsOpen ? " is-open" : ""),
							type: "button",
							"aria-expanded": presetsOpen ? "true" : "false",
							title: presetsOpen ? t("collapsePresets") : t("expandPresets"),
							onClick: function () { presetsOpenState[1](!presetsOpen); }
						}, [
							React.createElement("span", { key: "label" }, t("presetsTitle")),
							React.createElement("span", { key: "chev", className: "dsh-token-peak-chevron" }, "▸")
						]),
						presetsOpen ? React.createElement("div", { key: "presets", className: "dsh-token-peak-presets" }, presetChips) : null,
						React.createElement("button", {
							key: "dt",
							className: "dsh-token-peak-collapse" + (dailyOpen ? " is-open" : ""),
							type: "button",
							"aria-expanded": dailyOpen ? "true" : "false",
							title: dailyOpen ? t("collapsePresets") : t("expandPresets"),
							onClick: function () { dailyOpenState[1](!dailyOpen); }
						}, [
							React.createElement("span", { key: "label" }, t("dailyTitle")),
							React.createElement("span", { key: "chev", className: "dsh-token-peak-chevron" }, "▸")
						]),
						dailyOpen ? dayRows : null,
						React.createElement("div", { key: "foot", className: "dsh-token-peak-card-foot" },
							React.createElement("button", { className: "dsh-token-peak-card-btn", type: "button", onClick: resetDefaults }, t("reset")),
							React.createElement("button", { className: "dsh-token-peak-card-btn", type: "button", onClick: toggleHidden }, hidden ? t("show") : t("hide"))),
						React.createElement("div", { key: "hint", className: "dsh-token-peak-hint" }, t("hint"))
					]);
				}

				// Main view: the current period only (hidden state shows the tiny
				// restore button; the settings card overlays in both states).
				var mainView = hidden
					? React.createElement("button", {
						ref: capsuleRef,
						className: "dsh-token-peak-restore",
						type: "button",
						title: t("restoreLabel"),
						"aria-label": t("restoreLabel"),
						onClick: openCard
					}, "◎")
					: capsule;
				return React.createElement("div", { id: "dsh-token-peak" }, [mainView, card]);
			}

			ctx.effect(function () {
				return ctx.locale.register(NS, DICT);
			}, "dsh-token-peak: dictionaries");
			var t = ctx.locale.bind(NS);
			ctx.slots.inject("sidebar.footer.action", function () {
				return ctx.slots.register({
					name: "sidebar.footer.action",
					id: "dsh-token-peak",
					order: 100,
					label: function () { return t("title"); },
					locale: NS
				}, TokenPeakWidget);
			});
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
