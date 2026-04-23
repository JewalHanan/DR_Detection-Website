# Diabetic Retinopathy Detection — Model Documentation

## Overview

This document describes the machine learning model used for binary classification of diabetic retinopathy (DR) in retinal fundus images. The model was trained on the APTOS 2019 Blindness Detection dataset with severity levels collapsed into a binary classification.

---

## Model Specifications

| Property | Value |
|---|---|
| **Framework** | TensorFlow/Keras |
| **Model File** | `64x3-CNN.model/` (TensorFlow SavedModel) |
| **Fallback File** | `64x3-CNN.model/export.pkl` (pickled model, ~87MB) |
| **Classification** | Binary |
| **Input Shape** | `(224, 224, 3)` — RGB images |
| **Output Shape** | `(2,)` — softmax probabilities |
| **Test Accuracy** | **92.18%** on 550 held-out test images |

---

## Class Mapping

> [!IMPORTANT]
> The class ordering is determined by `flow_from_directory`, which assigns indices **alphabetically**.

| Index | Class | Meaning |
|-------|-------|---------|
| **0** | `DR` | Diabetic retinopathy detected |
| **1** | `No_DR` | No diabetic retinopathy |

### Original Severity Levels (Collapsed to Binary)

| Original Level | Original Label | Binary Label |
|----------------|----------------|--------------|
| 0 | No_DR | No_DR |
| 1 | Mild | DR |
| 2 | Moderate | DR |
| 3 | Severe | DR |
| 4 | Proliferate_DR | DR |

---

## Model Architecture

```
tf.keras.Sequential:
  ┌─────────────────────────────────────────────────────┐
  │ Conv2D(8, (3,3), padding="valid", activation='relu')│
  │ MaxPooling2D(pool_size=(2,2))                       │
  │ BatchNormalization()                                │
  ├─────────────────────────────────────────────────────┤
  │ Conv2D(16, (3,3), padding="valid", activation='relu')│
  │ MaxPooling2D(pool_size=(2,2))                       │
  │ BatchNormalization()                                │
  ├─────────────────────────────────────────────────────┤
  │ Conv2D(32, (4,4), padding="valid", activation='relu')│  ← Grad-CAM target layer
  │ MaxPooling2D(pool_size=(2,2))                       │
  │ BatchNormalization()                                │
  ├─────────────────────────────────────────────────────┤
  │ Flatten()                                           │
  │ Dense(32, activation='relu')                        │
  │ Dropout(0.15)                                       │
  │ Dense(2, activation='softmax')                      │  ← Output
  └─────────────────────────────────────────────────────┘
```

**Optimizer**: Adam(learning_rate=1e-5)
**Loss**: BinaryCrossentropy

---

## Preprocessing Pipeline

> [!CAUTION]
> The preprocessing **MUST** be replicated exactly at inference time. Getting this wrong will degrade model accuracy catastrophically.

### Step-by-Step Pipeline

1. **Decode** the image from bytes (supports JPEG, PNG, TIFF)
2. **Convert BGR → RGB** (OpenCV loads images as BGR)
3. **Apply Gaussian filter** for blood vessel enhancement:
   ```python
   cv2.addWeighted(img, 4, cv2.GaussianBlur(img, (0,0), 30), -4, 128)
   ```
4. **Resize** to `(224, 224)` using bilinear interpolation
5. **Rescale** to `[0, 1]` by dividing by 255.0:
   ```python
   img = img.astype(np.float32) / 255.0
   ```
6. **Add batch dimension**: shape becomes `(1, 224, 224, 3)`

### Why the Gaussian Filter?

The training data was pre-processed through a Gaussian filter pipeline that enhances blood vessel visibility in retinal images. The source images came from a `gaussian_filtered_images/` directory. This filter uses a weighted combination:

```python
# Sharpen + high-pass filter effect:
#   4 × original - 4 × blurred + 128 (brightness offset)
filtered = cv2.addWeighted(img, 4, cv2.GaussianBlur(img, (0,0), sigmaX=30), -4, 128)
```

---

## Backend Integration

### Quick Start

```python
from ml.inference import DRModel

# Initialize (loads model on first call — singleton pattern)
model = DRModel()

# Run prediction
with open("retinal_image.jpg", "rb") as f:
    result = model.predict(f.read())

print(result)
# {
#     "prediction": "DR",
#     "confidence": 0.9521,
#     "probabilities": {"DR": 0.9521, "No_DR": 0.0479},
#     "severity_note": "Signs of diabetic retinopathy detected..."
# }
```

### Grad-CAM Visualization

```python
from ml.grad_cam import generate_heatmap

with open("retinal_image.jpg", "rb") as f:
    png_bytes = generate_heatmap(f.read())

# Save or return as HTTP response
with open("heatmap.png", "wb") as f:
    f.write(png_bytes)
```

### Error Handling

```python
from ml.inference import DRModel, PredictionError, ModelLoadError
from ml.preprocessing import PreprocessingError
from ml.grad_cam import GradCAMError

try:
    result = model.predict(image_bytes)
except PredictionError as e:
    # Bad image, model failure, etc.
    return {"error": str(e)}, 400
```

### Thread Safety

The `DRModel` class uses a `threading.Lock` around the `predict()` call, making it safe for concurrent use in multi-threaded web servers (Flask, Django, FastAPI with thread pools).

---

## File Structure

```
ml/
├── __init__.py           # Package init
├── preprocessing.py      # Image preprocessing (Gaussian filter + rescaling)
├── inference.py          # DRModel singleton class
├── grad_cam.py           # Grad-CAM heatmap generation
├── test_inference.py     # Test script (run to verify setup)
├── requirements.txt      # Python dependencies
└── MODEL_INFO.md         # This file
```

---

## Dependencies

```
tensorflow>=2.10,<2.16
opencv-python-headless
numpy
Pillow
```

Install with:
```bash
pip install -r ml/requirements.txt
```

---

## Testing

Run the test script to verify the model loads correctly and the pipeline works:

```bash
python ml/test_inference.py
```

This will:
1. Verify preprocessing produces correct tensor shapes `(1, 224, 224, 3)`
2. Load the model and print architecture details
3. Run a dummy prediction and verify probability outputs
4. Generate a Grad-CAM heatmap and verify PNG output

---

## Training Details

| Property | Value |
|---|---|
| **Dataset** | APTOS 2019 (3,662 images) |
| **Train/Val/Test Split** | 70/15/15 stratified |
| **Train Images** | 2,562 |
| **Val/Test Images** | 550 each |
| **Epochs** | 30 |
| **Final Train Accuracy** | 99.69% |
| **Final Val Accuracy** | 92.91% |
| **Test Accuracy** | 92.18% |
| **Batch Size** | 32 (default for flow_from_directory) |

> [!NOTE]
> The model shows some overfitting (train 99.7% vs test 92.2%), which is common with small datasets. The Gaussian preprocessing helps compensate by standardizing input quality.
