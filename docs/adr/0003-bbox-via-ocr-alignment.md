# ADR-0003: Bounding boxes via value-to-OCR alignment

- **Status:** Proposed (confirm in week 3 with the approach decision)
- **Date:** 2026-12-07
- **Deciders:** Project 3 owner

## Context

Every extracted field must carry `page` and `bbox` (ground rule). Small models are unreliable at emitting coordinates, and coordinates inflate output length and latency.

## Options considered

1. **Model emits bbox.** Simple pipeline; poor accuracy, longer outputs, harder guided decoding.
2. **Model emits values; align each value to OCR tokens to recover page + bbox.** Works for both OCR+text and VLM approaches.

## Decision (proposed)

Option 2. The model emits values only. A deterministic aligner matches normalised values to OCR tokens (fuzzy match, nearest to label cues when ambiguous) and sets `bbox_source: aligned`. Values that cannot be aligned keep `bbox: null` and have lower confidence.

## Consequences

- OCR runs even for the VLM approach (for alignment).
- Aligner accuracy becomes a tracked metric (bbox IoU on generated docs, where true boxes are known).
