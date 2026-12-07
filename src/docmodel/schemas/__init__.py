"""Pydantic output schemas for the 4 document types plus the note-review contract.

Every extracted field uses the same envelope: value, confidence, page, bbox.
Schemas are exported to JSON Schema and drive constrained decoding. See docs/SCHEMAS.md.
"""
