# Samples in Amorph — how OrchesTron plugs in

## The situation

Amorph's host adds **external-sample binding** in its next beta. "External
binding" is the mechanism by which a Cmajor patch declares an `external` sample
array and the host loads `.wav` files into it from the manifest's `externals`
property. This is the standard Cmajor sampler mechanism (the official "Piano"
example), and it is what OrchesTron's `dsp/SamplerEngine.cmajor` is written
against.

Until that ships, OrchesTron runs entirely on its built-in synthesis core, so it
is a complete, releasable instrument **today**. The sampler is staged behind the
host feature, not blocking the release.

## How the binding works (Cmajor)

In the DSP you declare an external array of region structs:

```cmajor
namespace orchestron::sampler
{
    struct Region {
        std::audio_data::Mono source;   // the wav, loaded by the runtime
        int rootNote; int loKey; int hiKey; /* ... */
    }
    external Region[] regions;
}
```

In the `.cmajorpatch` manifest you tell the runtime what to load:

```json
"externals": {
  "orchestron::sampler::regions": [
    { "source": "samples/strings/vln_susC3_p.wav", "rootNote": 48,
      "loKey": 48, "hiKey": 52, "loVel": 0, "hiVel": 63,
      "loopStart": 12000, "loopEnd": 58000, "loopMode": 1,
      "tuneCents": 0.0, "volumeDb": -6.0 }
  ]
}
```

`tools/sfz_to_orchestron.py` generates exactly this block from any SFZ mapping.

## Activation checklist (when the beta lands)

1. **Confirm the audio-data struct.** Verify `std::audio_data::Mono` member names
   (`frames`, `sampleRate`) against the Cmajor build Amorph ships — these are the
   only `[verify-on-beta]` points in `SamplerEngine.cmajor`. Switch to `Stereo`
   if you import stereo material.
2. **Generate externals:**
   `python3 tools/sfz_to_orchestron.py yourinstrument.sfz --merge-into OrchesTron.cmajorpatch`
3. **Add the module** to the manifest `source` array:
   `"source": ["dsp/OrchesTronDSP.cmajor", "dsp/SamplerEngine.cmajor"]`
4. **Wire it into the voice** per the integration note at the bottom of
   `SamplerEngine.cmajor` (≈8 lines: a `Player` per voice, `startNote` on note-on,
   `nextSample` blended into the voice source).
5. **Drop the `.wav` files** under `samples/` (git-ignored).
6. **Compile in Amorph**, A/B against the source library.

## Why nothing breaks if the host is late

The shipping `OrchesTronDSP.cmajor` does not reference `external` data at all.
`SamplerEngine.cmajor` is not in the manifest `source` list yet, so it is never
compiled into the released patch. The granular cloud and FX are fed by the
Ensemble source in the meantime. When samples arrive, they flow into the *same*
ring buffer and FX tail — the texture machine is already built around them.
