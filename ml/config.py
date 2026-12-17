"""Shared configuration for Kaggle training and ONNX export."""

from pathlib import Path

KAGGLE_ADOPTION_DIR = Path("/kaggle/input/petfinder-adoption-prediction")
KAGGLE_PAWPULARITY_DIR = Path("/kaggle/input/petfinder-pawpularity-score")
EXPORT_DIR = Path("./exported_models")

IMAGE_SIZE = 224
MAX_TOTAL_ONNX_MB = 10.0

COMPOSITION_FLAGS = [
    "Subject Focus",
    "Eyes",
    "Face",
    "Near",
    "Action",
    "Accessory",
    "Group",
    "Collage",
    "Human",
    "Occlusion",
    "Info",
    "Blur",
]

TABULAR_FEATURES = [
    "is_dog",
    "age_months",
    "vaccinated",
    "dewormed",
    "sterilized",
    "fee_rm",
    "desc_chars",
    "desc_words",
    "pawpularity_pred",
]
