---
paths:
  - "tests/**"
---

# Testing rules

- Layout: `tests/unit/` (pure logic), `tests/integration/` (several modules, local services), `tests/contract/` (public API shapes), `tests/data/` (data acceptance).
- Markers: `gpu`, `slow`, `network`, `contract`, `data` (declared in pyproject; `--strict-markers` is on). `make test` skips gpu/slow/network.
- Fixtures are synthetic, tiny and committed under `tests/fixtures/`. Never copy downloaded dataset files or anything resembling real PHI into fixtures.
- Validators and adapters: table-driven tests (`pytest.mark.parametrize`) covering valid, invalid and edge cases.
- Tests are deterministic: fixed seeds, no wall-clock dependence, no network by default.
- Name tests for the behaviour: `test_npi_with_bad_check_digit_is_rejected`.
- A bug fix starts with a failing test that reproduces it.
