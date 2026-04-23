"""
Test script for the DR detection ML inference pipeline.

This script:
  1. Loads the model and prints architecture details (input/output shapes, layer names)
  2. Creates a dummy 224x224x3 image and runs prediction
  3. Prints the class mapping and probabilities
  4. Verifies the preprocessing pipeline produces correct tensor shapes
"""

import sys
import os
import numpy as np

# Ensure the project root is on the path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Fix Windows console encoding for Unicode
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")


def test_preprocessing():
    """Test that preprocessing produces the correct tensor shape."""
    from ml.preprocessing import preprocess_image, preprocess_for_display, PreprocessingError
    import cv2

    print("=" * 60)
    print("TEST 1: Preprocessing Pipeline")
    print("=" * 60)

    # Create a dummy retinal-like image (300x400 RGB)
    dummy_img = np.random.randint(0, 256, (300, 400, 3), dtype=np.uint8)

    # Encode as JPEG bytes
    success, encoded = cv2.imencode(".jpg", dummy_img)
    assert success, "Failed to encode dummy image"
    image_bytes = encoded.tobytes()

    # Test preprocess_image
    tensor = preprocess_image(image_bytes)
    print(f"  preprocess_image output shape: {tensor.shape}")
    print(f"  dtype: {tensor.dtype}")
    print(f"  value range: [{tensor.min():.4f}, {tensor.max():.4f}]")
    assert tensor.shape == (1, 224, 224, 3), f"Wrong shape: {tensor.shape}"
    assert tensor.dtype == np.float32, f"Wrong dtype: {tensor.dtype}"
    assert 0.0 <= tensor.min() and tensor.max() <= 1.0, "Values out of [0,1] range"
    print("  [PASS] preprocess_image\n")

    # Test preprocess_for_display
    display = preprocess_for_display(image_bytes)
    print(f"  preprocess_for_display output shape: {display.shape}")
    print(f"  dtype: {display.dtype}")
    print(f"  value range: [{display.min()}, {display.max()}]")
    assert display.shape == (224, 224, 3), f"Wrong shape: {display.shape}"
    assert display.dtype == np.uint8, f"Wrong dtype: {display.dtype}"
    print("  [PASS] preprocess_for_display\n")

    # Test validation -- empty bytes
    try:
        preprocess_image(b"")
        print("  [FAIL] Should have raised PreprocessingError for empty bytes")
    except PreprocessingError as e:
        print(f"  [PASS] Empty bytes correctly rejected: {e}")

    # Test validation -- invalid bytes
    try:
        preprocess_image(b"not_an_image")
        print("  [FAIL] Should have raised PreprocessingError for invalid bytes")
    except PreprocessingError as e:
        print(f"  [PASS] Invalid bytes correctly rejected: {e}")

    print()


def test_model_loading():
    """Test that the model loads correctly and inspect its architecture."""
    from ml.inference import DRModel, CLASS_INDICES, INDEX_TO_CLASS

    print("=" * 60)
    print("TEST 2: Model Loading & Architecture")
    print("=" * 60)

    # Reset singleton for clean test
    DRModel.reset()

    model_instance = DRModel()
    model = model_instance.model

    # Print model summary
    print("\n  Model Summary:")
    print("  " + "-" * 56)
    model.summary(print_fn=lambda x: print(f"  {x}"))
    print("  " + "-" * 56)

    # Input/output shapes
    print(f"\n  Input shape:  {model.input_shape}")
    print(f"  Output shape: {model.output_shape}")

    # Layer names
    print(f"\n  Layer names ({len(model.layers)} layers):")
    for i, layer in enumerate(model.layers):
        config = layer.get_config()
        layer_type = type(layer).__name__
        detail = ""
        if hasattr(layer, 'filters'):
            detail = f" (filters={layer.filters})"
        elif hasattr(layer, 'units'):
            detail = f" (units={layer.units})"
        print(f"    [{i:2d}] {layer.name:30s} {layer_type}{detail}")

    # Class mapping
    print(f"\n  Class indices: {CLASS_INDICES}")
    print(f"  Index to class: {INDEX_TO_CLASS}")
    print(f"  -> Index 0 = {INDEX_TO_CLASS[0]}")
    print(f"  -> Index 1 = {INDEX_TO_CLASS[1]}")
    print()


def test_dummy_prediction():
    """Run a prediction with a dummy image and print results."""
    from ml.inference import DRModel
    import cv2

    print("=" * 60)
    print("TEST 3: Dummy Image Prediction")
    print("=" * 60)

    # Create a dummy image
    dummy_img = np.random.randint(0, 256, (224, 224, 3), dtype=np.uint8)
    success, encoded = cv2.imencode(".jpg", dummy_img)
    assert success
    image_bytes = encoded.tobytes()

    model_instance = DRModel()
    result = model_instance.predict(image_bytes)

    print(f"  Prediction:    {result['prediction']}")
    print(f"  Confidence:    {result['confidence']:.6f}")
    print(f"  Probabilities:")
    print(f"    DR:    {result['probabilities']['DR']:.6f}")
    print(f"    No_DR: {result['probabilities']['No_DR']:.6f}")
    print(f"  Severity note: {result['severity_note'][:80]}...")
    print()

    # Verify probabilities sum to ~1
    prob_sum = result['probabilities']['DR'] + result['probabilities']['No_DR']
    print(f"  Probability sum: {prob_sum:.6f}")
    assert abs(prob_sum - 1.0) < 0.01, f"Probabilities don't sum to 1: {prob_sum}"
    print("  [PASS] Probabilities sum to ~1.0")
    print()


def test_grad_cam():
    """Test Grad-CAM heatmap generation."""
    from ml.grad_cam import generate_heatmap
    import cv2

    print("=" * 60)
    print("TEST 4: Grad-CAM Heatmap Generation")
    print("=" * 60)

    # Create a dummy image
    dummy_img = np.random.randint(0, 256, (224, 224, 3), dtype=np.uint8)
    success, encoded = cv2.imencode(".jpg", dummy_img)
    assert success
    image_bytes = encoded.tobytes()

    png_bytes = generate_heatmap(image_bytes)
    print(f"  Heatmap PNG size: {len(png_bytes)} bytes")

    # Verify it's a valid PNG
    assert png_bytes[:8] == b'\x89PNG\r\n\x1a\n', "Output is not valid PNG"
    print("  [PASS] Valid PNG output")

    # Decode and check dimensions
    img_array = np.frombuffer(png_bytes, dtype=np.uint8)
    decoded = cv2.imdecode(img_array, cv2.IMREAD_COLOR)
    print(f"  Decoded shape: {decoded.shape}")
    assert decoded.shape == (224, 224, 3), f"Wrong shape: {decoded.shape}"
    print("  [PASS] Correct dimensions (224x224x3)")
    print()


if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("  DR Detection -- ML Inference Pipeline Tests")
    print("=" * 60 + "\n")

    try:
        test_preprocessing()
        test_model_loading()
        test_dummy_prediction()
        test_grad_cam()

        print("=" * 60)
        print("  ALL TESTS PASSED")
        print("=" * 60)
    except Exception as e:
        print(f"\n  [FAIL] TEST FAILED: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
