"""
Grad-CAM (Gradient-weighted Class Activation Mapping) for the DR detection model.

Generates a heatmap highlighting the regions of a retinal image that most
influenced the model's prediction. This uses the LAST Conv2D layer
(Conv2D(32, (4,4))) as the target layer.

References:
  Selvaraju et al., "Grad-CAM: Visual Explanations from Deep Networks via
  Gradient-based Localization", ICCV 2017.
"""

import cv2
import numpy as np
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class GradCAMError(Exception):
    """Raised when Grad-CAM computation fails."""
    pass


def _find_last_conv_layer(model) -> str:
    """
    Find the name of the last Conv2D layer in the model.

    For the 64x3-CNN architecture, this is the Conv2D(32, (4,4)) layer.

    Args:
        model: A tf.keras model.

    Returns:
        Name of the last Conv2D layer.

    Raises:
        GradCAMError: If no Conv2D layer is found.
    """
    import tensorflow as tf

    last_conv_name = None
    for layer in model.layers:
        if isinstance(layer, tf.keras.layers.Conv2D):
            last_conv_name = layer.name
    if last_conv_name is None:
        raise GradCAMError("No Conv2D layer found in the model.")
    return last_conv_name


def _compute_gradcam_heatmap(
    model,
    image_tensor: np.ndarray,
    class_index: Optional[int] = None,
) -> np.ndarray:
    """
    Compute the Grad-CAM heatmap for a given image and class.

    Args:
        model: A tf.keras model.
        image_tensor: Preprocessed image tensor of shape (1, 224, 224, 3).
        class_index: Target class index. If None, uses the predicted class.

    Returns:
        Heatmap as a 2D NumPy array (values in [0, 1]), same spatial size as
        the conv layer output.
    """
    import tensorflow as tf

    # Find the last conv layer
    last_conv_layer_name = _find_last_conv_layer(model)
    logger.info(f"Using conv layer for Grad-CAM: {last_conv_layer_name}")

    # Build a sub-model that outputs both the conv layer output and the final predictions
    last_conv_layer = model.get_layer(last_conv_layer_name)
    grad_model = tf.keras.Model(
        inputs=model.input,
        outputs=[last_conv_layer.output, model.output],
    )

    # Compute gradients
    image_tensor_tf = tf.cast(image_tensor, tf.float32)
    with tf.GradientTape() as tape:
        tape.watch(image_tensor_tf)
        conv_outputs, predictions = grad_model(image_tensor_tf)

        # Use predicted class if not specified
        if class_index is None:
            class_index = tf.argmax(predictions[0]).numpy()

        class_output = predictions[:, class_index]

    # Gradients of the class output w.r.t. the conv layer output
    grads = tape.gradient(class_output, conv_outputs)

    if grads is None:
        raise GradCAMError(
            "Gradient computation returned None. The model architecture may not "
            "support Grad-CAM (e.g., no differentiable path from conv to output)."
        )

    # Global average pooling of the gradients → channel importance weights
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

    # Weighted combination of conv output feature maps
    conv_outputs = conv_outputs[0]
    heatmap = conv_outputs @ pooled_grads[..., tf.newaxis]
    heatmap = tf.squeeze(heatmap)

    # ReLU — only keep features with positive influence
    heatmap = tf.maximum(heatmap, 0)

    # Normalize to [0, 1]
    max_val = tf.reduce_max(heatmap)
    if max_val > 0:
        heatmap = heatmap / max_val

    return heatmap.numpy()


def generate_heatmap(
    image_bytes: bytes,
    alpha: float = 0.4,
    colormap: int = cv2.COLORMAP_JET,
) -> bytes:
    """
    Generate a Grad-CAM heatmap overlaid on the preprocessed retinal image.

    Args:
        image_bytes: Raw image file bytes (JPEG, PNG, TIFF, etc.)
        alpha: Opacity of the heatmap overlay (0.0–1.0). Default: 0.4
        colormap: OpenCV colormap for the heatmap. Default: COLORMAP_JET

    Returns:
        PNG image bytes of the Grad-CAM visualization.

    Raises:
        GradCAMError: If heatmap generation fails.
    """
    from ml.inference import DRModel, PredictionError
    from ml.preprocessing import preprocess_image, preprocess_for_display, PreprocessingError

    try:
        # Load model (singleton — no overhead if already loaded)
        dr_model = DRModel()
        model = dr_model.model
    except Exception as e:
        raise GradCAMError(f"Failed to load model: {str(e)}")

    try:
        # Preprocess for model inference
        preprocessed = preprocess_image(image_bytes)
    except PreprocessingError as e:
        raise GradCAMError(f"Image preprocessing failed: {str(e)}")

    try:
        # Compute heatmap
        heatmap = _compute_gradcam_heatmap(model, preprocessed)
    except Exception as e:
        raise GradCAMError(f"Grad-CAM computation failed: {str(e)}")

    try:
        # Get the display-ready image (RGB, uint8, 224×224)
        display_img = preprocess_for_display(image_bytes)

        # Resize heatmap to match image dimensions
        heatmap_resized = cv2.resize(heatmap, (display_img.shape[1], display_img.shape[0]))

        # Convert heatmap to uint8 for colormap application
        heatmap_uint8 = np.uint8(255 * heatmap_resized)

        # Apply colormap (returns BGR)
        heatmap_colored = cv2.applyColorMap(heatmap_uint8, colormap)

        # Convert display image RGB → BGR for OpenCV blending
        display_bgr = cv2.cvtColor(display_img, cv2.COLOR_RGB2BGR)

        # Overlay heatmap on the original image
        overlay = cv2.addWeighted(display_bgr, 1 - alpha, heatmap_colored, alpha, 0)

        # Encode as PNG
        success, png_bytes = cv2.imencode(".png", overlay)
        if not success:
            raise GradCAMError("Failed to encode Grad-CAM visualization as PNG.")

        return png_bytes.tobytes()

    except GradCAMError:
        raise
    except Exception as e:
        raise GradCAMError(f"Failed to generate heatmap overlay: {str(e)}")
