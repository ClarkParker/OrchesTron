# Architecture

OrchesTron is one Cmajor `processor` (`dsp/OrchesTronDSP.cmajor`) plus a
single-file UI. It is an `Amorph_Instrument`: `midiIn` → stereo `out`, 42
parameters (`param1..param42`), one throttled meter output (`levelOut`).

## The voice

24 voices, allocated with oldest-voice stealing. Each voice carries:

- **Ensemble source** — up to 4 detuned layers per voice that morph from sine to
  saw (`Character`), spread by `Detune`/`Unison`. This is the always-available
  sound source and the fallback when no samples are bound.
- **TPT state-variable low-pass** — the canonical zero-delay-feedback SVF
  (stable, self-oscillation-safe). Cutoff is driven by `Cutoff` + key-track +
  Mod-Env (`Env>Cut`) + LFO2 + the mod-matrix.
- **Amp ADSR** and a second **Mod ADSR** (a modulation source in its own right).

Voices sum to a mono `dry` signal which is (a) sent to the output path and (b)
written into a global ring buffer.

## The granular cloud

A 131 072-sample (power-of-two) global ring buffer is continuously fed by the
voice sum. A pool of **24 grains** reads back from it:

- `Grain Size` (10–400 ms) Hann-windowed grains,
- `Density` controls spawn rate,
- `Spray` randomises read position (texture/wash),
- `Grain Pitch` transposes grains,
- `Scan` sweeps the read head back through the buffer (freeze-like motion).

Because the granular layer reads a *buffer*, it is indifferent to what filled it.
Today that's the Ensemble; once the sampler is active it's VCSL material — the
granular engine needs no change.

## Engine modes (`param1`)

- **Ensemble** — dry voices only.
- **Granular** — grain cloud only.
- **Blend** — `Texture` crossfades dry ↔ granular.

## Modulation matrix

Sources: `LFO1`, `LFO2`, `Mod-Env`, `Velocity`, `Key`.
Destinations: `Pitch`, `Cutoff`, `Texture`, `Scan`, `Level`.

Five musical routes are hard-wired (LFO1→pitch vibrato, LFO2→cutoff, Mod-Env→
cutoff, velocity→amp, key→cutoff via key-track) and **two fully assignable slots**
(`Mod1/Mod2 Src/Dst/Amt`) let the player patch anything to anything. Matrix
sources are evaluated with a one-sample delay so the routing stays cheap and
order-independent inside the audio loop.

## FX tail

Post-mix, stereo:

1. **Chorus** — a modulated interpolated delay tap per channel (quarter-phase
   offset for width).
2. **Plate reverb** — 4 damped Schroeder combs + 2 allpass diffusers, `Rev Size`
   scales feedback and damping, `Rev Mix` blends. Tuned for long, smooth pad
   tails.
3. **Saturation + Tilt EQ** — `Drive` soft-clips (`tanh`), `Tilt` shifts spectral
   balance dark↔bright.
4. **Width** (mid/side) and **Level**.

## Conventions & safety

The DSP follows the dev-kit's verified Cmajor rules (no `double`; fixed-size
arrays indexed with `.at()`; `out <-` + `advance()` every iteration; cutoff
clamped below Nyquist; guarded divisions; feedback < 1). It passes
`cmajor_lint.py`, `ui_lint.py`, `manifest_check.py` and `check_sync.py`. The
linters are static — **compile in Amorph before release**.

## Parameter map

| # | Name | # | Name | # | Name |
|---|---|---|---|---|---|
| 1 | Engine | 15 | Cutoff | 29 | Chorus |
| 2 | Character | 16 | Resonance | 30 | Rev Size |
| 3 | Texture | 17 | Env>Cut | 31 | Rev Mix |
| 4 | Coarse | 18 | KeyTrack | 32 | Drive |
| 5 | Fine | 19 | LFO1 Rate | 33 | Tilt |
| 6 | Glide | 20 | LFO1>Pitch | 34 | Unison |
| 7 | Attack | 21 | LFO1 Shape | 35 | Detune |
| 8 | Decay | 22 | LFO2 Rate | 36 | Width |
| 9 | Sustain | 23 | LFO2>Cut | 37 | Level |
| 10 | Release | 24 | Grain Size | 38 | Mod1 Src |
| 11 | M.Attack | 25 | Density | 39 | Mod1 Dst |
| 12 | M.Decay | 26 | Spray | 40 | Mod1 Amt |
| 13 | M.Sustain | 27 | Grain Pitch | 41 | Mod2 Src |
| 14 | M.Release | 28 | Scan | 42 | Mod2 Dst |

(42 of Amorph's 50-parameter budget — leaving headroom for the Sampler's
`Engine`/blend additions.)
