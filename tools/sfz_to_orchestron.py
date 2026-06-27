#!/usr/bin/env python3
"""
sfz_to_orchestron.py — turn an SFZ multisample mapping into OrchesTron data.

SFZ (https://sfzformat.org) is the lingua franca of open sample mapping. The CC0
VCSL library ships ready-made SFZ files (the `sfz` branch of sgossner/VCSL), and
so do countless other free libraries. If OrchesTron speaks SFZ, it can load all
of them.

This tool parses an .sfz file and emits the two artefacts OrchesTron needs:

  1. an `externals` block for the .cmajorpatch manifest — the JSON that Cmajor's
     runtime uses to load each region's .wav into the `external` sample array
     (the documented Cmajor "Piano" sampler pattern: each entry is
     { "source": "<wav>", "rootNote": N, ... }).

  2. a flat `regions` map (same data) for inspection / tooling / presets.

It understands the SFZ opcodes that matter for static multisample playback:
header scoping with global/master/group/region inheritance, <control> with
`default_path`, note-name OR numeric keys, velocity layers, loop points, tuning,
volume and round-robin sequence position.

Pure standard library — no pip installs. Tested against tools/fixtures/.

USAGE
  python3 sfz_to_orchestron.py INSTRUMENT.sfz [options]

  --namespace NAME   Cmajor external array path (default: orchestron::sampler::regions)
  --sample-prefix P  prefix prepended to every emitted wav path (default: samples/)
  --max-regions N    cap region count (Cmajor external arrays are fixed-size; default 256)
  --middle-c {3,4}   octave that note "c<n>" maps to MIDI 60 (default 4: c4=60)
  --externals FILE   write the manifest "externals" object here (default: stdout)
  --regions FILE     also write the flat region map here
  --merge-into PATCH merge the externals block into an existing .cmajorpatch in place
  --report           print a human-readable summary to stderr
"""

import argparse
import json
import os
import re
import sys

LOOP_MODES = {"no_loop": 0, "one_shot": 0, "loop_continuous": 1, "loop_sustain": 2}
NOTE_BASE = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}

# opcodes we carry into a region (others are parsed but ignored for static playback)
REGION_DEFAULTS = {
    "sample": None, "lokey": 0, "hikey": 127, "key": None, "pitch_keycenter": 60,
    "lovel": 0, "hivel": 127, "loop_mode": None, "loop_start": 0, "loop_end": 0,
    "tune": 0, "pitch": 0, "transpose": 0, "offset": 0, "end": 0,
    "volume": 0.0, "pan": 0.0, "seq_length": 1, "seq_position": 1,
}


def note_to_midi(token, middle_c=4):
    """Accept a MIDI number or an SFZ note name (c4, f#3, Bb5, c-1)."""
    token = str(token).strip()
    if re.fullmatch(r"-?\d+", token):
        return max(0, min(127, int(token)))
    m = re.fullmatch(r"([a-gA-G])([#b]?)(-?\d+)", token)
    if not m:
        raise ValueError(f"unparseable key '{token}'")
    letter, accidental, octave = m.group(1).lower(), m.group(2), int(m.group(3))
    semis = NOTE_BASE[letter] + (1 if accidental == "#" else -1 if accidental == "b" else 0)
    # c<middle_c> == 60  ->  midi = semis + 12*(octave + (5 - middle_c))
    midi = semis + 12 * (octave + (5 - middle_c))
    return max(0, min(127, midi))


def strip_comments(text):
    # SFZ comments start with // (line) ; block comments /* */ are rare but handle them
    text = re.sub(r"/\*.*?\*/", " ", text, flags=re.DOTALL)
    out = []
    for line in text.splitlines():
        idx = line.find("//")
        out.append(line if idx < 0 else line[:idx])
    return "\n".join(out)


def tokenize(text):
    """Yield ('header', name) and ('opcode', key, value) in document order.

    SFZ opcode values can contain spaces (notably `sample=`), so we split on the
    next `key=` boundary rather than on whitespace.
    """
    text = strip_comments(text)
    # normalise headers onto their own boundaries
    pos = 0
    token_re = re.compile(r"<(\w+)>|([a-zA-Z0-9_]+)=")
    items = []
    for m in token_re.finditer(text):
        items.append((m.start(), m.end(), m))
    for i, (start, end, m) in enumerate(items):
        if m.group(1):  # header
            yield ("header", m.group(1).lower())
        else:           # opcode key= ; value runs to the next token
            key = m.group(2).lower()
            val_end = items[i + 1][0] if i + 1 < len(items) else len(text)
            value = text[end:val_end].strip()
            yield ("opcode", key, value)


def parse_sfz(path, middle_c=4, _seen=None):
    """Return (control_dict, list_of_region_dicts) with inheritance resolved."""
    _seen = _seen or set()
    real = os.path.realpath(path)
    if real in _seen:
        return {}, []
    _seen.add(real)
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        text = f.read()

    control = {}
    scopes = {"global": {}, "master": {}, "group": {}, "region": {}}
    cur = None
    regions = []
    base_dir = os.path.dirname(os.path.abspath(path))

    def flush_region():
        if scopes["region"]:
            merged = {}
            for level in ("global", "master", "group", "region"):
                merged.update(scopes[level])
            regions.append(merged)
        scopes["region"] = {}

    for tok in tokenize(text):
        if tok[0] == "header":
            name = tok[1]
            if name == "region":
                flush_region()
                cur = "region"
            elif name == "group":
                flush_region()
                scopes["group"] = {}
                cur = "group"
            elif name == "master":
                flush_region()
                scopes["group"] = {}
                scopes["master"] = {}
                cur = "master"
            elif name == "global":
                scopes["global"] = {}
                cur = "global"
            elif name == "control":
                cur = "control"
            else:
                cur = name  # curve/effect/etc. — ignored
        else:
            _, key, value = tok
            if key == "default_path":
                control["default_path"] = value.replace("\\", "/")
            elif cur == "control":
                control[key] = value
            elif cur in scopes:
                scopes[key_scope(cur)][key] = value
    flush_region()

    out = []
    for r in regions:
        out.append(resolve_region(r, control, base_dir, middle_c))
    return control, [r for r in out if r is not None]


def key_scope(cur):
    return cur if cur in ("global", "master", "group", "region") else "region"


def resolve_region(raw, control, base_dir, middle_c):
    if "sample" not in raw:
        return None
    g = dict(REGION_DEFAULTS)
    g.update({k: v for k, v in raw.items() if k in REGION_DEFAULTS})

    def num(x, default=0):
        try:
            return int(float(x))
        except (TypeError, ValueError):
            return default

    def fnum(x, default=0.0):
        try:
            return float(x)
        except (TypeError, ValueError):
            return default

    # key: a single `key=` sets lokey=hikey=pitch_keycenter
    if raw.get("key") is not None:
        k = note_to_midi(raw["key"], middle_c)
        lokey = hikey = root = k
    else:
        lokey = note_to_midi(raw.get("lokey", 0), middle_c)
        hikey = note_to_midi(raw.get("hikey", 127), middle_c)
        root = note_to_midi(raw.get("pitch_keycenter", 60), middle_c)

    sample = raw["sample"].replace("\\", "/")
    default_path = control.get("default_path", "")
    rel = (default_path + sample) if default_path else sample

    loop_mode = raw.get("loop_mode")
    loop_flag = LOOP_MODES.get(loop_mode, 1 if (num(g["loop_end"]) > 0) else 0)

    cents = fnum(g["tune"]) + fnum(g["pitch"]) + 100.0 * num(g["transpose"])

    return {
        "source": rel,
        "rootNote": root,
        "loKey": lokey, "hiKey": hikey,
        "loVel": num(g["lovel"], 0), "hiVel": num(g["hivel"], 127),
        "loopStart": num(g["loop_start"], 0),
        "loopEnd": num(g["loop_end"], 0),
        "loopMode": loop_flag,
        "offset": num(g["offset"], 0),
        "tuneCents": round(cents, 2),
        "volumeDb": round(fnum(g["volume"], 0.0), 2),
        "pan": round(fnum(g["pan"], 0.0), 2),
        "seqLength": num(g["seq_length"], 1),
        "seqPosition": num(g["seq_position"], 1),
    }


def build_externals(regions, namespace, sample_prefix, max_regions):
    capped = regions[:max_regions]
    entries = []
    for r in capped:
        e = dict(r)
        src = e["source"]
        if not (src.startswith(sample_prefix) or os.path.isabs(src)):
            e["source"] = sample_prefix + src.lstrip("/")
        entries.append(e)
    return {namespace: entries}, len(regions) - len(capped)


def summarize(regions):
    if not regions:
        return "no regions found"
    keys = [r["rootNote"] for r in regions]
    vel_layers = sorted({(r["loVel"], r["hiVel"]) for r in regions})
    looped = sum(1 for r in regions if r["loopMode"] != 0)
    lo = min(r["loKey"] for r in regions)
    hi = max(r["hiKey"] for r in regions)
    return (f"{len(regions)} regions · key range {lo}-{hi} · "
            f"{len(vel_layers)} velocity layer(s) · {looped} looped · "
            f"{len(set(keys))} distinct root notes")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Convert an SFZ mapping to OrchesTron externals.")
    ap.add_argument("sfz")
    ap.add_argument("--namespace", default="orchestron::sampler::regions")
    ap.add_argument("--sample-prefix", default="samples/")
    ap.add_argument("--max-regions", type=int, default=256)
    ap.add_argument("--middle-c", type=int, choices=(3, 4), default=4)
    ap.add_argument("--externals")
    ap.add_argument("--regions")
    ap.add_argument("--merge-into")
    ap.add_argument("--report", action="store_true")
    args = ap.parse_args(argv)

    control, regions = parse_sfz(args.sfz, middle_c=args.middle_c)
    externals, dropped = build_externals(regions, args.namespace,
                                         args.sample_prefix, args.max_regions)

    if args.report or not (args.externals or args.merge_into):
        sys.stderr.write(f"[sfz] {os.path.basename(args.sfz)}: {summarize(regions)}\n")
        if dropped:
            sys.stderr.write(f"[sfz] WARNING: capped at --max-regions; dropped {dropped} region(s)\n")

    payload = json.dumps(externals, indent=2)

    if args.merge_into:
        with open(args.merge_into, "r", encoding="utf-8") as f:
            patch = json.load(f)
        patch.setdefault("externals", {}).update(externals)
        with open(args.merge_into, "w", encoding="utf-8") as f:
            json.dump(patch, f, indent=2)
            f.write("\n")
        sys.stderr.write(f"[sfz] merged externals into {args.merge_into}\n")
    elif args.externals:
        with open(args.externals, "w", encoding="utf-8") as f:
            f.write(payload + "\n")
    else:
        print(payload)

    if args.regions:
        with open(args.regions, "w", encoding="utf-8") as f:
            json.dump({"regions": regions}, f, indent=2)
            f.write("\n")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
