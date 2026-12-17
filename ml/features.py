"""Feature engineering aligned with browser inference (web/src/features.js)."""

from typing import Dict, Any


def build_profile_feature_row(row: Dict[str, Any], pawpularity_pred: float = 38.0) -> Dict[str, float]:
    """Convert a PetFinder Adoption Prediction row into browser-compatible features.

    Note: Uses only single-profile attributes (no RescuerID group leakage) so
    inference works identically on brand-new user uploads in the browser.
    """
    desc = str(row.get("Description") or "").strip()
    words = len(desc.split()) if desc else 0

    return {
        "is_dog": 1.0 if int(row.get("Type", 1)) == 1 else 0.0,
        "age_months": max(0.0, float(row.get("Age", 0) or 0)),
        "vaccinated": 1.0 if int(row.get("Vaccinated", 2)) == 1 else 0.0,
        "dewormed": 1.0 if int(row.get("Dewormed", 2)) == 1 else 0.0,
        "sterilized": 1.0 if int(row.get("Sterilized", 2)) == 1 else 0.0,
        "fee_rm": max(0.0, float(row.get("Fee", 0) or 0)),
        "desc_chars": float(len(desc)),
        "desc_words": float(words),
        "pawpularity_pred": float(pawpularity_pred),
    }
