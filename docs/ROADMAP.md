# Roadmap

The goal: the perfect machine for orchestral pads, textures, drones and
atmospheres. v0.1 ships the playable core and the sample-ready foundation; the
"kitchen-sink" vision is staged below so each phase is releasable on its own.

## v0.1 — Core (this release) ✅

- 24-voice Ensemble source · per-voice TPT-SVF · Amp + Mod ADSR
- Global granular cloud (24 grains) with size / density / spray / pitch / scan
- Modulation matrix (5 hard-wired routes + 2 assignable slots)
- FX tail: chorus, plate reverb, saturation, tilt EQ, width
- Single-file sectioned UI + on-screen keyboard + meter
- SFZ importer (`sfz_to_orchestron.py`) + tests
- SamplerEngine module written, pending host external-binding

## v0.2 — Samples live (when Amorph beta binds externals)

- Activate `SamplerEngine.cmajor` per `docs/SAMPLES_IN_AMORPH.md`
- `Engine = Sampler` mode; sample ↔ ensemble blend parameter
- Verify `std::audio_data` struct; add `Stereo` import path
- Ship 2–3 VCSL-based factory pad packs (externals JSON only; samples referenced)

## v0.3 — Deeper sampler

- Per-key round-robin (currently a single rolling counter)
- Velocity crossfade between layers (not just hard zones)
- Sample start/loop modulation; reverse grains
- SFZ `amp_veltrack`, `ampeg_*` envelope import

## v0.4 — Spectral resynthesis

Cmajor exposes `std::frequency::realOnlyForwardFFT`, so a phase-vocoder /
additive resynthesis engine is feasible:

- STFT analysis of the loaded sample → partial tracks
- Spectral freeze, blur, and time-stretch independent of pitch
- A third `Engine` mode feeding the same ring/FX path
- Risk: streaming-FFT correctness needs careful testing on a live toolchain

## v0.5 — Expanded FX rack (Airwindows-derived)

Port selected [Airwindows](https://github.com/airwindows/airwindows) algorithms
(MIT) per the dev-kit porting rules — candidates for pads/atmos:

- A console/tape colour stage before the reverb
- A richer ensemble/dimension chorus
- A shimmer (pitch-shifted reverb feedback)
- Air / highpass-tilt and a gentle compressor for glue

## v0.6 — Presets & polish

- A preset/morph system within the 50-parameter budget
- Factory atmosphere/drone/pad bank
- Visual feedback (grain scatter, spectrum) in the UI
- A CI workflow running `preflight.py` + `tests/test_sfz.py`

## Known constraints to design around

- **50-parameter limit** (Amorph). v0.1 uses 42; sampler/resynth additions must
  fit the remaining 8, or fold controls into shared macros.
- **Fixed-size arrays** (Cmajor). Ring/grain/reverb buffers and `MAX_REGIONS` are
  compile-time constants.
- **Linters are static.** Every phase must be compiled and A/B-tested in Amorph
  before release.
