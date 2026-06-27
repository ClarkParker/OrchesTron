# SFZ support

[SFZ](https://sfzformat.org) is the open, text-based standard for mapping samples
across the keyboard and velocity range. OrchesTron treats SFZ as **the** import
format: if a free library ships `.sfz` files, OrchesTron can load it.

## The pipeline

`tools/sfz_to_orchestron.py` turns an `.sfz` mapping into the two things the
instrument needs:

1. an **`externals` block** for `OrchesTron.cmajorpatch` — the JSON the Cmajor
   runtime uses to load each region's `.wav` into the `external` sample array
   (the documented Cmajor "Piano" sampler pattern: each entry is
   `{ "source": "<wav>", "rootNote": N, ... }`);
2. a flat **`regions` map** (same data) for inspection, tooling and presets.

```bash
python3 tools/sfz_to_orchestron.py INSTRUMENT.sfz \
        --sample-prefix samples/myinst/ \
        --externals externals.generated.json \
        --regions  regions.generated.json \
        --report
```

Or merge straight into the patch manifest:

```bash
python3 tools/sfz_to_orchestron.py INSTRUMENT.sfz \
        --merge-into OrchesTron.cmajorpatch --report
```

## What it understands

| SFZ feature | Handling |
|---|---|
| `<global>`, `<master>`, `<group>`, `<region>` | full scope inheritance (global → master → group → region) |
| `<control> default_path` | prepended to every `sample=` path |
| `sample=` with spaces / backslashes | parsed correctly; `\` → `/` |
| `key`, `lokey`, `hikey`, `pitch_keycenter` | note **names** (`c4`, `f#3`, `Bb5`) or numbers; `key=` sets all three |
| `lovel`, `hivel` | velocity layers |
| `loop_mode`, `loop_start`, `loop_end` | mapped to `loopMode` 0/1/2 + frames |
| `tune`, `pitch`, `transpose` | summed into `tuneCents` |
| `offset` | start offset |
| `volume`, `pan` | per-region gain / pan |
| `seq_length`, `seq_position` | round-robin metadata |
| `//` and `/* */` comments | stripped |

The contract: **every key in the emitted JSON has the same name as a field of
`struct Region` in `dsp/SamplerEngine.cmajor`**, because Cmajor binds an external
struct array by member name.

## Note naming

By default `c4 = MIDI 60` (the common SFZ/ARIA convention). If a library uses the
`c3 = 60` convention, pass `--middle-c 3`. Numeric keys are always passed through
unchanged.

## Caps & limits

Cmajor `external` arrays are sized at **link time**, so the player has a
compile-time `MAX_REGIONS` (256). Very large multisamples are capped with a
warning; for pads/atmospheres — few keys, 1–2 velocity layers, long loops — this
is plenty. Reduce a big instrument with fewer velocity layers or a sparser key
map before importing.

## Tests

`python3 tests/test_sfz.py` covers note-name parsing, scope inheritance, velocity
layering, loop carry-over and the externals shaping against
`tools/fixtures/pad_strings.sfz`.
