"""Business-rule validators run after extraction (dates, CPT list, units, money ordering,
CARC codes, NPI Luhn). A failed rule lowers field confidence and routes it to review.
Pure functions only: no I/O, no model calls. See docs/SCHEMAS.md#validation-rules.
"""
