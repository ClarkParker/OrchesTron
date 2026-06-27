#!/usr/bin/env python3
"""Regression tests for tools/sfz_to_orchestron.py (pure stdlib, no deps).

Run:  python3 tests/test_sfz.py
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))

import sfz_to_orchestron as sfz  # noqa: E402

FIX = os.path.join(ROOT, "tools", "fixtures", "pad_strings.sfz")

fails = []


def check(cond, msg):
    if not cond:
        fails.append(msg)


# --- note name parsing (c4 = 60 convention) ---
check(sfz.note_to_midi("c4") == 60, "c4 should be 60")
check(sfz.note_to_midi("c3") == 48, "c3 should be 48")
check(sfz.note_to_midi("a4") == 69, "a4 should be 69 (concert A)")
check(sfz.note_to_midi("f#3") == 54, "f#3 should be 54")
check(sfz.note_to_midi("bb3") == 58, "bb3 should be 58 (b3=59, flattened)")
check(sfz.note_to_midi("60") == 60, "numeric key passthrough")
check(sfz.note_to_midi("c3", middle_c=3) == 60, "middle_c=3 makes c3=60")

# --- full parse + inheritance ---
control, regions = sfz.parse_sfz(FIX)
check(len(regions) == 4, f"expected 4 regions, got {len(regions)}")

soft_c = regions[0]
check(soft_c["rootNote"] == 48, "soft C region root = c3 = 48")
check(soft_c["loKey"] == 48 and soft_c["hiKey"] == 52, "soft C key span c3..e3")
check(soft_c["hiVel"] == 63, "soft layer hivel = 63")
check(soft_c["volumeDb"] == -6.0, "group volume -6 overrides global -3")
check(soft_c["loopMode"] == 1, "loop_continuous -> 1")
check(soft_c["loopStart"] == 12000 and soft_c["loopEnd"] == 58000, "loop points carried")

soft_f = regions[1]
check(soft_f["tuneCents"] == -4.0, "tune=-4 carried as cents")

loud_c = regions[2]
check(loud_c["loVel"] == 64, "loud layer lovel = 64")
check(loud_c["volumeDb"] == -3.0, "loud group inherits global volume -3")
check(loud_c["rootNote"] == 48 and loud_c["loKey"] == 48 and loud_c["hiKey"] == 48,
      "key=48 sets lokey=hikey=root")

# --- externals shaping ---
ext, dropped = sfz.build_externals(regions, "orchestron::sampler::regions", "samples/", 256)
check(dropped == 0, "no regions dropped under cap")
key = "orchestron::sampler::regions"
check(key in ext, "externals keyed by namespace")
check(all(e["source"].startswith("samples/") for e in ext[key]), "sample prefix applied")

_, dropped2 = sfz.build_externals(regions, key, "samples/", 2)
check(dropped2 == 2, "max-regions cap reports dropped count")

if fails:
    print("FAIL:")
    for f in fails:
        print("  -", f)
    sys.exit(1)
print(f"ok — all SFZ tests passed ({4} regions, note-mapping, inheritance, externals)")
