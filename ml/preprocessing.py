"""
Preprocessing pipeline for Diabetic Retinopathy detection.

Replicates the EXACT preprocessing used during training:
  1. Gaussian filtering: cv2.addWeighted(img, 4, cv2.GaussianBlur(img, (0,0), 30), -4, 128)
  2. Resize to 224×224
  3. Rescale pixel values to [0, 1] by dividing by 255.0
  4. Add batch dimension → (1, 224, 224, 3)

The training data was pre-processed with Gaussian filtering to enhance blood
vessel visibility in retinal images, then fed through
ImageDataGenerator(rescale=1./255).flow_from_directory(..., target_size=(224,224)).
"""

import cv2
import numpy as np
from PIL import Image
import io
from typing import Tuple

# Minimum image dimensions accepted (in pixels)
MIN_IMAGE_DIM = 50

# Target input size for the model
TARGET_SIZE: Tuple[int, int] = (224, 224)

# Supported image extensions (for validation messaging)
SUPPORTED_FORMATS = {"JPEG", "PNG", "TIFF", "BMP", "WEBP"}


class PreprocessingError(Exception):
    """Raised when image preprocessing fails."""
    pass


def _validate_image_bytes(file_bytes: bytes) -> np.ndarray:
    """
    Validate that the input bytes represent a valid image and decode it.

    Args:
        file_bytes: Raw image file bytes.

    Returns:
        Decoded image as a NumPy array in BGR format (OpenCV default).

    Raises:
        PreprocessingError: If the input is not a valid image.
    """
    if not file_bytes or len(file_bytes) == 0:
        raise PreprocessingError("Empty file provided. Please upload a valid image.")

    # Try PIL first for format validation
    try:
        pil_image = Image.open(io.BytesIO(file_bytes))
        pil_image.verify()  # Verify it's a valid image
    except Exception:
        raise PreprocessingError(
            "Invalid image file. Supported formats: JPEG, PNG, TIFF, BMP, WEBP."
        )

    # Re-open after verify() (verify consumes the stream)
    try:
        pil_image = Image.open(io.BytesIO(file_bytes))
        img_format = pil_image.format
        if img_format and img_format.upper() not in SUPPORTED_FORMATS:
            raise PreprocessingError(
                f"Unsupported image format: {img_format}. "
                f"Supported formats: {', '.join(sorted(SUPPORTED_FORMATS))}."
            )
    except PreprocessingError:
        raise
    except Exception:
        raise PreprocessingError("Failed to read image metadata.")

    # Decode with OpenCV for processing
    img_array = np.frombuffer(file_bytes, dtype=np.uint8)
    img = cv2.imdecode(img_array, cv2.IMREAD_COLOR)

    if img is None:
        raise PreprocessingError(
            "Failed to decode image. The file may be corrupted or in an unsupported format."
        )

    h, w = img.shape[:2]
    if h < MIN_IMAGE_DIM or w < MIN_IMAGE_DIM:
        raise PreprocessingError(
            f"Image too small ({w}×{h}). "
            f"Minimum dimensions: {MIN_IMAGE_DIM}×{MIN_IMAGE_DIM} pixels."
        )

    return img


def _apply_gaussian_filter(img: np.ndarray) -> np.ndarray:
    """
    Apply the Gaussian filter used during training data preparation.

    This enhances blood vessel visibility in retinal images:
        cv2.addWeighted(img, 4, cv2.GaussianBlur(img, (0,0), 30), -4, 128)

    Args:
        img: BGR image as NumPy array.

    Returns:
        Gaussian-filtered image as NumPy array.
    """
    gaussian_blur = cv2.GaussianBlur(img, (0, 0), 30)
    filtered = cv2.addWeighted(img, 4, gaussian_blur, -4, 128)
    return filtered


def preprocess_image(file_bytes: bytes) -> np.ndarray:
    """
    Full preprocessing pipeline for model inference.

    Replicates the exact preprocessing used during training:
      1. Decode image bytes (supports JPEG, PNG, TIFF, BMP, WEBP)
      2. Convert BGR → RGB
      3. Apply Gaussian filter for blood vessel enhancement
      4. Resize to 224×224
      5. Convert to float32 and divide by 255.0
      6. Add batch dimension → shape (1, 224, 224, 3)

    Args:
        file_bytes: Raw image file bytes.

    Returns:
        Preprocessed image tensor of shape (1, 224, 224, 3), float32, values in [0, 1].

    Raises:
        PreprocessingError: If the image is invalid or preprocessing fails.
    """
    try:
        # Step 1: Decode & validate
        img = _validate_image_bytes(file_bytes)

        # Step 2: BGR → RGB
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        # Step 3: Apply Gaussian filter (blood vessel enhancement)
        img = _apply_gaussian_filter(img)

        # Step 4: Resize to target size
        img = cv2.resize(img, TARGET_SIZE, interpolation=cv2.INTER_LINEAR)

        # Step 5: Convert to float32, rescale to [0, 1]
        img = img.astype(np.float32) / 255.0

        # Step 6: Add batch dimension
        img = np.expand_dims(img, axis=0)

        return img

    except PreprocessingError:
        raise
    except Exception as e:
        raise PreprocessingError(f"Unexpected error during preprocessing: {str(e)}")


def preprocess_for_display(file_bytes: bytes) -> np.ndarray:
    """
    Preprocess image for display (Gaussian-filtered visualization).

    Same as preprocess_image but returns a displayable RGB array:
      - No /255.0 rescaling (uint8 values in [0, 255])
      - No batch dimension
      - Resized to 224×224

    Args:
        file_bytes: Raw image file bytes.

    Returns:
        Gaussian-filtered RGB image as NumPy array, shape (224, 224, 3), dtype uint8.

    Raises:
        PreprocessingError: If the image is invalid or preprocessing fails.
    """
    try:
        # Decode & validate
        img = _validate_image_bytes(file_bytes)

        # BGR → RGB
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        # Apply Gaussian filter
        img = _apply_gaussian_filter(img)

        # Resize to target size
        img = cv2.resize(img, TARGET_SIZE, interpolation=cv2.INTER_LINEAR)

        return img

    except PreprocessingError:
        raise
    except Exception as e:
        raise PreprocessingError(f"Unexpected error during preprocessing: {str(e)}")
