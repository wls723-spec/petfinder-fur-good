"""ONNX export helpers to run inside the Kaggle Notebook environment."""

from pathlib import Path
from typing import Iterable


def verify_onnx_bundle_size(paths: Iterable[Path], max_total_mb: float = 10.0) -> float:
    """Verify exported ONNX models stay under the browser budget."""
    total_bytes = 0
    for p in paths:
        if p.exists():
            total_bytes += p.stat().st_size
    total_mb = total_bytes / (1024 * 1024)
    if total_mb > max_total_mb:
        raise ValueError(f"ONNX bundle {total_mb:.2f} MB exceeds {max_total_mb:.2f} MB budget")
    return total_mb


def export_lightgbm_to_onnx(model, n_features: int, output_path: Path) -> Path:
    """Export a trained LightGBM regressor/classifier to ONNX via onnxmltools."""
    import onnxmltools
    from onnxmltools.convert.common.data_types import FloatTensorType

    initial_types = [("input", FloatTensorType([None, n_features]))]
    onnx_model = onnxmltools.convert_lightgbm(model, initial_types=initial_types, target_opset=15)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    onnxmltools.utils.save_model(onnx_model, str(output_path))
    return output_path


def export_torch_vision_to_onnx(model, output_path: Path, image_size: int = 224) -> Path:
    """Export a PyTorch vision model (e.g. MobileNetV3-Small) to ONNX."""
    import torch

    model.eval()
    dummy = torch.randn(1, 3, image_size, image_size)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    torch.onnx.export(
        model,
        dummy,
        str(output_path),
        input_names=["input"],
        output_names=["output"],
        dynamic_axes={"input": {0: "batch"}, "output": {0: "batch"}},
        opset_version=15,
    )
    return output_path
