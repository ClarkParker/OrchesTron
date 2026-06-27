// OrchesTron UI — single-file Web Component for the Amorph_Instrument.
// WINDOW SIZE: 920x560
//
// Sectioned knob panel (Source · Envelopes · Filter · Modulation · Granular · FX
// · Global) + an output meter + a playable keyboard. Single file, no imports,
// light DOM, full cleanup. The param NUMBER is the DSP<->UI contract (param1..42).

const PCT  = v => Math.round(v * 100) + "%";
const MS   = v => (v >= 1000 ? (v / 1000).toFixed(2) + " s" : Math.round(v) + " ms");
const HZ   = v => v.toFixed(2) + " Hz";
const ST   = v => v.toFixed(0) + " st";
const CT   = v => v.toFixed(0) + " ct";
const DB   = v => v.toFixed(1) + " dB";
const SGN  = v => (v > 0 ? "+" : "") + Math.round(v * 100) + "%";

// Enumerated params render as click-to-cycle chips.
const ENUM = {
  param1:  ["Ensemble", "Granular", "Blend"],
  param21: ["Sine", "Tri", "Saw", "S&H"],
  param38: ["LFO1", "LFO2", "ModEnv", "Vel", "Key"],
  param39: ["Pitch", "Cutoff", "Texture", "Scan", "Level"],
  param41: ["LFO1", "LFO2", "ModEnv", "Vel", "Key"],
  param42: ["Pitch", "Cutoff", "Texture", "Scan", "Level"],
};

const SECTIONS = [
  { name: "Source", controls: [
    { id: "param1",  label: "Engine",     min: 0,  max: 2 },
    { id: "param2",  label: "Character",  min: 0,  max: 1,    init: 0.4,  fmt: PCT },
    { id: "param3",  label: "Texture",    min: 0,  max: 1,    init: 0.5,  fmt: PCT },
    { id: "param4",  label: "Coarse",     min: -24,max: 24,   init: 0,    fmt: ST },
    { id: "param5",  label: "Fine",       min: -50,max: 50,   init: 0,    fmt: CT },
    { id: "param6",  label: "Glide",      min: 0,  max: 2000, init: 0,    fmt: MS },
  ]},
  { name: "Envelopes", controls: [
    { id: "param7",  label: "Attack",     min: 1,  max: 8000, init: 600,  fmt: MS },
    { id: "param8",  label: "Decay",      min: 1,  max: 8000, init: 1200, fmt: MS },
    { id: "param9",  label: "Sustain",    min: 0,  max: 1,    init: 0.85, fmt: PCT },
    { id: "param10", label: "Release",    min: 1,  max:12000, init: 2500, fmt: MS },
    { id: "param11", label: "M.Attack",   min: 1,  max: 8000, init: 1500, fmt: MS },
    { id: "param12", label: "M.Decay",    min: 1,  max: 8000, init: 2000, fmt: MS },
    { id: "param13", label: "M.Sustain",  min: 0,  max: 1,    init: 0.5,  fmt: PCT },
    { id: "param14", label: "M.Release",  min: 1,  max:12000, init: 3000, fmt: MS },
  ]},
  { name: "Filter", controls: [
    { id: "param15", label: "Cutoff",     min: 0,  max: 1,    init: 0.6,  fmt: PCT },
    { id: "param16", label: "Resonance",  min: 0,  max: 1,    init: 0.15, fmt: PCT },
    { id: "param17", label: "Env>Cut",    min: -1, max: 1,    init: 0.3,  fmt: SGN },
    { id: "param18", label: "KeyTrack",   min: 0,  max: 1,    init: 0.25, fmt: PCT },
  ]},
  { name: "Modulation", controls: [
    { id: "param19", label: "LFO1 Rate",  min: 0.01,max:12,   init: 0.3,  fmt: HZ },
    { id: "param20", label: "LFO1>Pitch", min: 0,  max: 1,    init: 0.06, fmt: PCT },
    { id: "param21", label: "LFO1 Shape", min: 0,  max: 3 },
    { id: "param22", label: "LFO2 Rate",  min: 0.01,max:12,   init: 0.12, fmt: HZ },
    { id: "param23", label: "LFO2>Cut",   min: 0,  max: 1,    init: 0.2,  fmt: PCT },
    { id: "param38", label: "Mod1 Src",   min: 0,  max: 4 },
    { id: "param39", label: "Mod1 Dst",   min: 0,  max: 4 },
    { id: "param40", label: "Mod1 Amt",   min: -1, max: 1,    init: 0,    fmt: SGN },
    { id: "param41", label: "Mod2 Src",   min: 0,  max: 4 },
    { id: "param42", label: "Mod2 Dst",   min: 0,  max: 4 },
  ]},
  { name: "Granular", controls: [
    { id: "param24", label: "Grain Size", min: 10, max: 400,  init: 120,  fmt: MS },
    { id: "param25", label: "Density",    min: 0,  max: 1,    init: 0.6,  fmt: PCT },
    { id: "param26", label: "Spray",      min: 0,  max: 1,    init: 0.4,  fmt: PCT },
    { id: "param27", label: "Grain Pitch",min: -12,max: 12,   init: 0,    fmt: ST },
    { id: "param28", label: "Scan",       min: 0,  max: 1,    init: 0,    fmt: PCT },
  ]},
  { name: "FX", controls: [
    { id: "param29", label: "Chorus",     min: 0,  max: 1,    init: 0.35, fmt: PCT },
    { id: "param30", label: "Rev Size",   min: 0,  max: 1,    init: 0.7,  fmt: PCT },
    { id: "param31", label: "Rev Mix",    min: 0,  max: 1,    init: 0.35, fmt: PCT },
    { id: "param32", label: "Drive",      min: 0,  max: 1,    init: 0.1,  fmt: PCT },
    { id: "param33", label: "Tilt",       min: -1, max: 1,    init: 0,    fmt: SGN },
  ]},
  { name: "Global", controls: [
    { id: "param34", label: "Unison",     min: 1,  max: 4,    init: 2,    fmt: v => v.toFixed(0) },
    { id: "param35", label: "Detune",     min: 0,  max: 1,    init: 0.3,  fmt: PCT },
    { id: "param36", label: "Width",      min: 0,  max: 1,    init: 0.8,  fmt: PCT },
    { id: "param37", label: "Level",      min: -24,max: 6,    init: -8,   fmt: DB },
  ]},
];

const LOW_NOTE = 36, N_KEYS = 37, BLACK = new Set([1, 3, 6, 8, 10]);

class OrchesTronUI extends HTMLElement {
  constructor(pc) {
    super();
    this.pc = pc;
    this._set = new Map();   // id -> setter(value, notify)
    this._cur = {};
    this._listener = null;
    this._meterCb = null;
    this._held = new Set();
    this._tab = 0;
  }

  connectedCallback() {
    this.innerHTML = this.getHTML();
    SECTIONS.forEach((s, si) => s.controls.forEach(c => this._wire(c)));
    this._wireTabs();
    this._wireKeyboard();
    this._showTab(0);

    this._listener = ({ endpointID, value }) => this._set.get(endpointID)?.(value, false);
    this.pc.addAllParameterListener(this._listener);
    this._set.forEach((_, id) => this.pc.requestParameterValue(id));

    // output meter (DSP emits levelOut)
    this._meterCb = (v) => {
      const lvl = typeof v === "number" ? v : (v && v.value) || 0;
      const bar = this.querySelector(".meter-fill");
      if (bar) bar.style.transform = `scaleX(${Math.min(1, lvl * 3)})`;
    };
    this.pc.addEndpointListener?.("levelOut", this._meterCb);

    window.__amorphProcessMidi = (messages) => {
      messages.forEach(({ s, d1, d2 }) => {
        const type = s & 0xF0;
        if (type === 0x90 && d2 > 0) this._light(d1, true);
        else if (type === 0x80 || (type === 0x90 && d2 === 0)) this._light(d1, false);
      });
    };
  }

  disconnectedCallback() {
    if (this._listener) this.pc.removeAllParameterListener(this._listener);
    if (this._meterCb) this.pc.removeEndpointListener?.("levelOut", this._meterCb);
    delete window.__amorphProcessMidi;
  }

  _isEnum(id) { return ENUM[id] !== undefined; }

  _wire(c) {
    const el = this.querySelector(`.ctl[data-param="${c.id}"]`);
    if (!el) return;
    const val = el.querySelector(".val");

    if (this._isEnum(c.id)) {
      const opts = ENUM[c.id];
      const chip = el.querySelector(".chip");
      const setValue = (v, notify) => {
        const idx = Math.max(0, Math.min(opts.length - 1, Math.round(v)));
        chip.textContent = opts[idx];
        this._cur[c.id] = idx;
        if (notify) this.pc.sendEventOrValue(c.id, idx);
      };
      this._set.set(c.id, setValue);
      chip.addEventListener("click", () => {
        const next = ((this._cur[c.id] ?? 0) + 1) % opts.length;
        setValue(next, true);
      });
      setValue(c.init ?? c.min, false);
      return;
    }

    const dial = el.querySelector(".dial");
    const span = c.max - c.min;
    let dragging = false, startY = 0, startVal = c.init ?? c.min;
    const setValue = (v, notify) => {
      v = Math.min(c.max, Math.max(c.min, v));
      dial.style.setProperty("--norm", (v - c.min) / span);
      val.textContent = c.fmt ? c.fmt(v) : v.toFixed(2);
      this._cur[c.id] = v;
      if (notify) this.pc.sendEventOrValue(c.id, v);
    };
    this._set.set(c.id, setValue);
    dial.addEventListener("pointerdown", e => {
      dragging = true; startY = e.clientY; startVal = this._cur[c.id] ?? (c.init ?? c.min);
      dial.setPointerCapture(e.pointerId); e.preventDefault();
    });
    dial.addEventListener("pointermove", e => {
      if (dragging) setValue(startVal + ((startY - e.clientY) / 180) * span * (e.shiftKey ? 0.2 : 1), true);
    });
    const end = e => { dragging = false; dial.releasePointerCapture?.(e.pointerId); };
    dial.addEventListener("pointerup", end);
    dial.addEventListener("pointercancel", end);
    dial.addEventListener("dblclick", () => setValue(c.init ?? c.min, true));
    setValue(c.init ?? c.min, false);
  }

  _wireTabs() {
    this.querySelectorAll(".tab").forEach((t, i) =>
      t.addEventListener("click", () => this._showTab(i)));
  }
  _showTab(i) {
    this._tab = i;
    this.querySelectorAll(".tab").forEach((t, k) => t.classList.toggle("on", k === i));
    this.querySelectorAll(".page").forEach((p, k) => p.style.display = k === i ? "flex" : "none");
  }

  _wireKeyboard() {
    this.querySelectorAll(".key").forEach(key => {
      const note = parseInt(key.dataset.note, 10);
      key.addEventListener("pointerdown", e => {
        key.setPointerCapture(e.pointerId); e.preventDefault(); this._noteOn(note);
      });
      const off = () => this._noteOff(note);
      key.addEventListener("pointerup", off);
      key.addEventListener("pointercancel", off);
      key.addEventListener("pointerleave", () => { if (this._held.has(note)) this._noteOff(note); });
    });
  }
  _noteOn(note) {
    if (this._held.has(note)) return;
    this._held.add(note);
    this.pc.sendMIDIInputEvent("midiIn", (0x90 << 16) | (note << 8) | 96);
    this._light(note, true);
  }
  _noteOff(note) {
    if (!this._held.has(note)) return;
    this._held.delete(note);
    this.pc.sendMIDIInputEvent("midiIn", (0x80 << 16) | (note << 8) | 0);
    this._light(note, false);
  }
  _light(note, on) {
    const key = this.querySelector(`.key[data-note="${note}"]`);
    if (key) key.classList.toggle("on", on);
  }

  getHTML() {
    const ctl = c => this._isEnum(c.id)
      ? `<div class="ctl enum" data-param="${c.id}">
           <div class="chip">--</div><span class="lbl">${c.label}</span>
         </div>`
      : `<div class="ctl" data-param="${c.id}">
           <div class="dial"></div><span class="val">--</span><span class="lbl">${c.label}</span>
         </div>`;
    const tabs = SECTIONS.map((s, i) => `<div class="tab${i === 0 ? " on" : ""}">${s.name}</div>`).join("");
    const pages = SECTIONS.map(s =>
      `<div class="page">${s.controls.map(ctl).join("")}</div>`).join("");
    let keys = "";
    for (let i = 0; i < N_KEYS; i += 1) {
      const note = LOW_NOTE + i;
      keys += `<div class="key ${BLACK.has(note % 12) ? "black" : "white"}" data-note="${note}"></div>`;
    }
    return `
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { overflow: hidden; margin: 0; }
  orchestron-ui { display: block; width: 100%; height: 100%; overflow: hidden;
    background: radial-gradient(120% 100% at 50% 0%, #1a2030 0%, #0a0c12 70%);
    color: #d6deea; font-family: system-ui, sans-serif; user-select: none; -webkit-user-select: none; }
  orchestron-ui .chassis { width: 100%; height: 100%; display: flex; flex-direction: column; padding: 16px 20px; }
  orchestron-ui .hdr { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  orchestron-ui .name { font-size: 19px; font-weight: 800; letter-spacing: 4px; color: #eaf0f8; }
  orchestron-ui .name span { color: #6f9cf0; }
  orchestron-ui .sub { font-size: 8px; letter-spacing: 2px; opacity: .45; text-transform: uppercase; }
  orchestron-ui .meter { width: 120px; height: 6px; background: #11151f; border-radius: 3px; overflow: hidden; }
  orchestron-ui .meter-fill { width: 100%; height: 100%; transform: scaleX(0); transform-origin: left;
    background: linear-gradient(90deg, #4fd6a0, #6f9cf0 70%, #f06f8f); transition: transform .08s linear; }
  orchestron-ui .tabs { display: flex; gap: 4px; margin-bottom: 10px; flex-wrap: wrap; }
  orchestron-ui .tab { font-size: 10px; letter-spacing: 1.5px; text-transform: uppercase; padding: 6px 12px;
    background: #141a26; border-radius: 5px; cursor: pointer; opacity: .6; }
  orchestron-ui .tab.on { background: #24304a; opacity: 1; color: #cfe0ff; }
  orchestron-ui .body { flex: 1; background: #0d111b; border-radius: 8px; padding: 16px; display: flex; align-items: center; }
  orchestron-ui .page { display: flex; gap: 20px 26px; flex-wrap: wrap; justify-content: center; width: 100%; }
  orchestron-ui .ctl { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 64px; }
  orchestron-ui .dial { width: 50px; height: 50px; border-radius: 50%; cursor: ns-resize;
    background: conic-gradient(#6f9cf0 calc(var(--norm,0) * 1turn), #1e2536 0);
    -webkit-mask: radial-gradient(circle at center, transparent 41%, #000 43%);
            mask: radial-gradient(circle at center, transparent 41%, #000 43%); }
  orchestron-ui .chip { min-width: 56px; height: 50px; display: flex; align-items: center; justify-content: center;
    background: #1e2536; border: 1px solid #2c3650; border-radius: 7px; cursor: pointer; font-size: 11px;
    color: #cfe0ff; padding: 0 8px; text-align: center; }
  orchestron-ui .chip:hover { background: #283350; }
  orchestron-ui .val { font-size: 10px; font-variant-numeric: tabular-nums; min-height: 12px; }
  orchestron-ui .lbl { font-size: 9px; letter-spacing: 1px; text-transform: uppercase; opacity: .6; text-align: center; }
  orchestron-ui .keyboard { position: relative; height: 78px; display: flex; margin-top: 12px;
    background: #05070c; border-radius: 6px; padding: 4px; }
  orchestron-ui .key.white { flex: 1; background: linear-gradient(#eef2f9, #c7cfdd); border-radius: 0 0 4px 4px;
    margin: 0 1px; cursor: pointer; }
  orchestron-ui .key.white.on { background: linear-gradient(#9bd0ff, #6f9cf0); }
  orchestron-ui .key.black { width: 0; height: 60%; background: linear-gradient(#262d3c, #0f121b);
    border-radius: 0 0 3px 3px; margin: 0 -6px; z-index: 2; flex: 0 0 12px; cursor: pointer;
    box-shadow: 0 0 0 1px #05070c; }
  orchestron-ui .key.black.on { background: linear-gradient(#6f9cf0, #2a4a8f); }
</style>
<div class="chassis">
  <div class="hdr">
    <div>
      <div class="name">ORCHES<span>TRON</span></div>
      <div class="sub">sample-ready texture instrument</div>
    </div>
    <div class="meter"><div class="meter-fill"></div></div>
  </div>
  <div class="tabs">${tabs}</div>
  <div class="body">${pages}</div>
  <div class="keyboard">${keys}</div>
</div>`;
  }
}

const TAG = "orchestron-ui";
if (!customElements.get(TAG)) customElements.define(TAG, OrchesTronUI);

export default function createPatchView(patchConnection) {
  return new OrchesTronUI(patchConnection);
}
