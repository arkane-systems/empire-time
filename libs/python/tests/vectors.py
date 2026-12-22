"""The test vectors that every library shares, read from where the specification keeps them."""

import json
from pathlib import Path
from typing import Any

VECTORS: dict[str, Any] = json.loads(
    (Path(__file__).parents[3] / "spec" / "test-vectors.json").read_text(encoding="utf-8")
)
INSTANTS: list[dict[str, Any]] = VECTORS["instants"]


def label_of(vector: Any) -> str:
    """Name a case in test output, in plain ASCII."""
    return ascii(vector["label"] if "label" in vector else vector.get("note", vector))
