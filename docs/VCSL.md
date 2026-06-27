# Using VCSL with OrchesTron

The [Versilian Community Sample Library (VCSL)](https://github.com/sgossner/VCSL)
is a **CC0 / public-domain** collection of dozens of orchestral, world and
experimental instruments — exactly the raw material OrchesTron is designed to
turn into pads, drones and atmospheres. CC0 means no royalties, no attribution
requirement, free for commercial use (crediting Versilian Studios is still a
kind thing to do).

## Get it

VCSL is distributed as a git repository. It has two relevant branches:

- `master` — the raw `.wav` files, organised by instrument family.
- `sfz` — auto-generated **SFZ mappings** for those samples. This is the branch
  OrchesTron's importer wants.

```bash
git clone --branch sfz https://github.com/sgossner/VCSL.git
```

Each instrument is ~20–75 MB of `.wav`. Do **not** commit them into this repo —
`samples/` and `*.wav` are git-ignored on purpose. Keep VCSL wherever you like and
point the importer at it.

## Import an instrument

```bash
# example: a sustained string section -> pad source
python3 tools/sfz_to_orchestron.py \
        /path/to/VCSL/Strings/.../Section_Sustain.sfz \
        --sample-prefix samples/vcsl_strings/ \
        --merge-into OrchesTron.cmajorpatch --report
```

Then copy the referenced `.wav` files under `samples/vcsl_strings/` (matching the
`--sample-prefix`), and follow the activation checklist in
[`SAMPLES_IN_AMORPH.md`](SAMPLES_IN_AMORPH.md).

## Best picks for pads / atmospheres

VCSL is large; for OrchesTron's purpose the most rewarding sources are sustained,
evolving, or noisy material (the granular cloud and reverb do the rest):

- **Sustained strings / string ensembles** — classic warm pads.
- **Choir / vocal sustains** — instant "ah/ooh" atmospheres.
- **Bowed metals, glass, waterphone, bowed vibraphone** — eerie drones.
- **Flutes / reeds held notes** — airy textures.
- **Mallets & plucked (with long grains + freeze `Scan`)** — shimmering beds.

Short one-shots work too: set `Engine = Granular`, a long `Grain Size`, high
`Spray`, and freeze with `Scan` to stretch a single hit into an endless wash.

## Licensing reminder

VCSL audio is CC0. OrchesTron's code is MIT. You can ship a commercial instrument
built from both; you do not need to redistribute the samples through this repo
(and shouldn't — keep it lean and reference VCSL instead).
