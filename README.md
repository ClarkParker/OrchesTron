# OrchesTron

**A sample-ready texture & pad instrument for [Amorph](https://code.claude.com)
(Cmajor DSP + single-file Web Component UI).**

OrchesTron is built for one thing: *incredible orchestral pads, evolving
textures, drones and atmospheres* — assembled from free CC0 source material (the
[VCSL](https://github.com/sgossner/VCSL) library and any other
[SFZ](https://sfzformat.org) mapping) and reshaped by a granular cloud, a
modulation matrix and a lush FX tail.

> **Status: v0.1.0-beta.** The synthesis core (Ensemble + Granular + Mod-Matrix +
> FX) is complete and plays today. The **SFZ/VCSL multisample player** is written
> and ready (`dsp/SamplerEngine.cmajor` + `tools/sfz_to_orchestron.py`) but
> activates only once Amorph ships its **external-sample binding** in the next
> beta — see [`docs/SAMPLES_IN_AMORPH.md`](docs/SAMPLES_IN_AMORPH.md). Nothing in
> the shipping patch depends on an unreleased host feature, so it is releasable
> now and "snaps to samples" the day the host is ready.
>
> The Cmajor here passes the Amorph dev-kit linters (`preflight.py`) but has **not
> been compiled against a live Cmajor toolchain in this environment** — compile in
> Amorph before release.

---

## Why this design

Amorph's sample support arrives *next* beta. Rather than wait, OrchesTron is
architected so that **the same engine** that makes sound today from its built-in
Ensemble oscillator will, the moment the host can bind externals, make sound from
VCSL. The trick: everything downstream of the voice — the per-voice filter, the
amp envelope, the global granular ring buffer, and the whole FX tail — is
**source-agnostic**. Swap the source from Ensemble to a multisample and the
texture machine keeps working unchanged.

```
midiIn ─▶ voices ─▶ [ Ensemble osc  | Sampler (SFZ/VCSL, pending host) ]
                        │  per-voice TPT-SVF · Amp ADSR · Mod ADSR
                        ▼ sum
                    global ring buffer ─▶ Granular cloud (24 grains)
                        │                        │
                        └── dry ──┬── blend ─────┘
                                  ▼
                          Chorus ▶ Plate Reverb ▶ Saturate/Tilt ▶ Width ▶ Level ▶ out
            Modulation: LFO1 · LFO2 · Mod-Env · Velocity · Key  →  Mod-Matrix
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full breakdown.

## SFZ is the import format

OrchesTron loads multisamples through **SFZ**, the open standard for sample
mapping. VCSL ships ready-made SFZ files; so do hundreds of other free libraries.
The pipeline:

```bash
# 1. point the tool at any .sfz mapping (e.g. a VCSL instrument)
python3 tools/sfz_to_orchestron.py path/to/Strings.sfz \
        --sample-prefix samples/strings/ \
        --merge-into OrchesTron.cmajorpatch --report

# 2. (once Amorph binds externals) add the sampler module to the patch source
#    and drop the referenced .wav files under samples/
```

The tool resolves SFZ scoping/inheritance, note-name or numeric keys, velocity
layers, loop points and tuning into the Cmajor `externals` JSON that the runtime
uses to load each region. See [`docs/SFZ.md`](docs/SFZ.md) and
[`docs/VCSL.md`](docs/VCSL.md).

## Repository layout

```
OrchesTron.cmajorpatch        the Amorph patch manifest (shipping)
dsp/
  OrchesTronDSP.cmajor        the instrument: voices, granular, mod-matrix, FX
  SamplerEngine.cmajor        SFZ multisample player (drop-in; pending host beta)
ui/
  OrchesTronUI.js             single-file Web Component UI (7 sections + keyboard)
tools/
  sfz_to_orchestron.py        SFZ → Cmajor externals + region map (tested)
  fixtures/pad_strings.sfz     test fixture
tests/
  test_sfz.py                 regression tests for the importer
docs/                         architecture, SFZ, VCSL, samples-in-Amorph, roadmap
```

## Develop & check

This repo reuses the verified patterns and linters from the **Amorph dev kit**.
With that kit checked out alongside:

```bash
python3 ../Amorph_DEV_KIt/tools/preflight.py .   # endpoints + DSP/UI lint + sync
python3 tests/test_sfz.py                         # SFZ importer tests
```

## Roadmap

The full "kitchen-sink" vision (spectral resynthesis, per-key round-robin, stereo
multisamples, an expanded Airwindows-derived FX rack, preset packs) is tracked in
[`docs/ROADMAP.md`](docs/ROADMAP.md). v0.1 ships the playable core and the
sample-ready foundation.

## License

Code: MIT. Samples: none bundled — bring CC0 material (VCSL is CC0/public domain).
See [`LICENSE`](LICENSE).
