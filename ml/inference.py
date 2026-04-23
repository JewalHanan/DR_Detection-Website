"""
Inference module for Diabetic Retinopathy (DR) detection.

Provides a thread-safe singleton DRModel class that:
  - Loads the TensorFlow SavedModel from `64x3-CNN.model/`
  - Falls back to loading `export.pkl` if the SavedModel is unavailable
  - Determines the class ordering (index 0 = DR, index 1 = No_DR based on
    alphabetical flow_from_directory behavior)
  - Returns structured prediction results with confidence and probabilities

Class Ordering (CRITICAL):
  flow_from_directory assigns class indices alphabetically:
    {"DR": 0, "No_DR": 1}
  Therefore output[0] = P(DR), output[1] = P(No_DR)
"""

import os
import threading
import logging
import numpy as np
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────────────────────────────────────
# Class mapping — derived from flow_from_directory alphabetical ordering
# ──────────────────────────────────────────────────────────────────────────────
# The training used:
#   ImageDataGenerator(rescale=1./255).flow_from_directory(train_path, ...)
# with directory structure: train/DR/ and train/No_DR/
# flow_from_directory assigns indices alphabetically → {"DR": 0, "No_DR": 1}
CLASS_INDICES = {"DR": 0, "No_DR": 1}
INDEX_TO_CLASS = {v: k for k, v in CLASS_INDICES.items()}

# Severity notes for each prediction
SEVERITY_NOTES = {
    "No_DR": (
        "No signs of diabetic retinopathy detected in this retinal image. "
        "However, regular eye check-ups are still recommended for diabetic patients."
    ),
    "DR": (
        "Signs of diabetic retinopathy detected. Please consult an ophthalmologist "
        "for a comprehensive examination. Early detection and treatment can prevent "
        "vision loss."
    ),
}

# Path to the model directory (relative to project root)
_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(_PROJECT_ROOT, "64x3-CNN.model")
EXPORT_PKL_PATH = os.path.join(MODEL_DIR, "export.pkl")


class ModelLoadError(Exception):
    """Raised when the model fails to load."""
    pass


class PredictionError(Exception):
    """Raised when prediction fails."""
    pass


class DRModel:
    """
    Singleton, thread-safe Diabetic Retinopathy detection model.

    Usage:
        model = DRModel()
        result = model.predict(image_bytes)
        # result = {
        #     "prediction": "DR" or "No_DR",
        #     "confidence": 0.95,
        #     "probabilities": {"DR": 0.95, "No_DR": 0.05},
        #     "severity_note": "..."
        # }
    """

    _instance: Optional["DRModel"] = None
    _lock = threading.Lock()

    def __new__(cls, model_dir: Optional[str] = None):
        """Singleton pattern — only one model instance is loaded."""
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    instance = super().__new__(cls)
                    instance._initialized = False
                    cls._instance = instance
        return cls._instance

    def __init__(self, model_dir: Optional[str] = None):
        """
        Initialize the model (only runs once due to singleton).

        Args:
            model_dir: Path to the 64x3-CNN.model directory. Defaults to
                       the model directory in the project root.
        """
        if self._initialized:
            return

        with self._lock:
            if self._initialized:
                return

            self._model_dir = model_dir or MODEL_DIR
            self._model = None
            self._predict_lock = threading.Lock()

            self._load_model()
            self._initialized = True

    def _load_model(self):
        """
        Load the TensorFlow SavedModel. Falls back to export.pkl if needed.
        """
        # Try TensorFlow SavedModel first (preferred)
        try:
            import tensorflow as tf

            logger.info(f"Loading TensorFlow SavedModel from: {self._model_dir}")
            self._model = tf.keras.models.load_model(self._model_dir)

            # Verify model architecture
            input_shape = self._model.input_shape
            output_shape = self._model.output_shape
            logger.info(f"Model loaded successfully.")
            logger.info(f"  Input shape:  {input_shape}")
            logger.info(f"  Output shape: {output_shape}")
            logger.info(f"  Layers: {[l.name for l in self._model.layers]}")

            # Sanity checks
            if input_shape[-3:] != (224, 224, 3):
                logger.warning(
                    f"Unexpected input shape {input_shape}. Expected (..., 224, 224, 3)."
                )
            if output_shape[-1] != 2:
                logger.warning(
                    f"Unexpected output shape {output_shape}. Expected (..., 2)."
                )

            logger.info(f"Class mapping: {CLASS_INDICES}")
            return

        except Exception as e:
            logger.warning(f"Failed to load SavedModel: {e}")

        # Fallback: try export.pkl
        pkl_path = os.path.join(self._model_dir, "export.pkl")
        if os.path.exists(pkl_path):
            try:
                self._load_from_pickle(pkl_path)
                return
            except Exception as e:
                logger.warning(f"Failed to load export.pkl: {e}")

        raise ModelLoadError(
            f"Could not load model from '{self._model_dir}'. "
            "Ensure the SavedModel directory or export.pkl exists and is valid."
        )

    def _load_from_pickle(self, pkl_path: str):
        """
        Attempt to load a model from a pickle file.

        Handles both:
          - fastai exported learner (Learner.export())
          - Raw pickled Keras model
        """
        import pickle

        logger.info(f"Attempting to load model from pickle: {pkl_path}")

        # Try fastai first
        try:
            from fastai.vision.all import load_learner
            self._model = load_learner(pkl_path)
            logger.info("Loaded model as fastai learner.")
            return
        except ImportError:
            logger.debug("fastai not available, skipping fastai loader.")
        except Exception as e:
            logger.debug(f"fastai load failed: {e}")

        # Try standard pickle
        try:
            with open(pkl_path, "rb") as f:
                self._model = pickle.load(f)
            logger.info("Loaded model from pickle.")
            return
        except Exception as e:
            raise ModelLoadError(f"Failed to load export.pkl: {e}")

    def predict(self, image_bytes: bytes) -> Dict[str, Any]:
        """
        Run DR prediction on a retinal image.

        Args:
            image_bytes: Raw image file bytes (JPEG, PNG, TIFF, etc.)

        Returns:
            Dictionary with:
              - prediction: "DR" or "No_DR"
              - confidence: float in [0, 1] — confidence of the predicted class
              - probabilities: {"DR": float, "No_DR": float}
              - severity_note: Human-readable explanation

        Raises:
            PredictionError: If prediction fails.
        """
        # Import here to avoid circular imports and allow flexible deployment
        from ml.preprocessing import preprocess_image, PreprocessingError

        try:
            # Preprocess the image
            preprocessed = preprocess_image(image_bytes)
        except PreprocessingError as e:
            raise PredictionError(f"Image preprocessing failed: {str(e)}")
        except Exception as e:
            raise PredictionError(f"Unexpected preprocessing error: {str(e)}")

        try:
            # Thread-safe prediction
            with self._predict_lock:
                raw_output = self._model.predict(preprocessed, verbose=0)
        except Exception as e:
            raise PredictionError(f"Model inference failed: {str(e)}")

        try:
            # Parse output probabilities
            # Output shape: (1, 2) → [P(DR), P(No_DR)]
            probabilities = raw_output[0]

            prob_dr = float(probabilities[CLASS_INDICES["DR"]])
            prob_no_dr = float(probabilities[CLASS_INDICES["No_DR"]])

            # Determine predicted class
            predicted_index = int(np.argmax(probabilities))
            predicted_class = INDEX_TO_CLASS[predicted_index]
            confidence = float(probabilities[predicted_index])

            return {
                "prediction": predicted_class,
                "confidence": round(confidence, 6),
                "probabilities": {
                    "DR": round(prob_dr, 6),
                    "No_DR": round(prob_no_dr, 6),
                },
                "severity_note": SEVERITY_NOTES[predicted_class],
            }

        except Exception as e:
            raise PredictionError(f"Failed to parse model output: {str(e)}")

    @property
    def model(self):
        """Access the underlying model (for Grad-CAM, inspection, etc.)."""
        return self._model

    @property
    def class_indices(self) -> Dict[str, int]:
        """Return the class-to-index mapping."""
        return CLASS_INDICES.copy()

    def summary(self) -> str:
        """Return the model summary as a string."""
        import io as _io
        stream = _io.StringIO()
        self._model.summary(print_fn=lambda x: stream.write(x + "\n"))
        return stream.getvalue()

    @classmethod
    def reset(cls):
        """Reset the singleton (for testing purposes)."""
        with cls._lock:
            cls._instance = None
