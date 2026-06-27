# tools

| Tool | What it does |
|---|---|
| [`sfz_to_orchestron.py`](sfz_to_orchestron.py) | Parse an `.sfz` mapping → Cmajor `externals` JSON + flat region map. Handles scope inheritance, note names, velocity layers, loops, tuning. Pure stdlib. |
| [`fixtures/pad_strings.sfz`](fixtures/pad_strings.sfz) | A VCSL-style fixture used by the tests. |

```bash
# convert + report
python3 tools/sfz_to_orchestron.py INSTRUMENT.sfz --report

# merge externals straight into the patch manifest
python3 tools/sfz_to_orchestron.py INSTRUMENT.sfz --merge-into OrchesTron.cmajorpatch

# run the regression tests
python3 tests/test_sfz.py
```

For the DSP/UI/manifest linters, use the Amorph dev kit's `tools/preflight.py`.
See [`../docs/SFZ.md`](../docs/SFZ.md) for the full opcode coverage.
