import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Image as ImageIcon, X, AlertCircle } from 'lucide-react';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/tiff': ['.tiff', '.tif'],
};

export default function ImageDropzone({ onFileSelect, selectedFile, onClear }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState(null);

  const onDrop = useCallback(
    (acceptedFiles, rejectedFiles) => {
      setError(null);

      if (rejectedFiles.length > 0) {
        const rejection = rejectedFiles[0];
        if (rejection.errors[0]?.code === 'file-too-large') {
          setError('File is too large. Maximum size is 10MB.');
        } else if (rejection.errors[0]?.code === 'file-invalid-type') {
          setError('Invalid file type. Please upload a JPEG, PNG, or TIFF image.');
        } else {
          setError('Invalid file. Please try again.');
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  const handleClear = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setError(null);
    onClear?.();
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: MAX_FILE_SIZE,
    multiple: false,
    disabled: !!selectedFile,
  });

  if (selectedFile && previewUrl) {
    return (
      <div className="animate-fade-in">
        <div className="relative rounded-2xl overflow-hidden border-2 border-border bg-gray-900">
          <img
            src={previewUrl}
            alt="Selected retinal image preview"
            className="w-full max-h-[400px] object-contain"
          />
          <button
            onClick={handleClear}
            className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-text hover:bg-white rounded-xl p-2 shadow-lg transition-all hover:scale-105"
            aria-label="Remove selected image"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <ImageIcon className="w-4 h-4" />
            <span className="truncate max-w-[200px]">{selectedFile.name}</span>
            <span className="text-text-muted">
              ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
            </span>
          </div>
          <button
            onClick={handleClear}
            className="text-sm text-primary hover:text-primary-dark font-medium transition-colors"
          >
            Change Image
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
          transition-all duration-300 group
          ${
            isDragActive
              ? 'border-primary bg-primary-50 scale-[1.01]'
              : 'border-border hover:border-primary/50 hover:bg-primary-50/30'
          }
          ${error ? 'border-danger/50' : ''}
        `}
        role="button"
        aria-label="Upload retinal image"
        tabIndex={0}
      >
        <input {...getInputProps()} id="image-upload-input" />

        <div className="flex flex-col items-center gap-4">
          <div
            className={`
              w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-300
              ${
                isDragActive
                  ? 'bg-primary/15 scale-110'
                  : 'bg-primary-50 group-hover:bg-primary/10 group-hover:scale-105'
              }
            `}
          >
            <Upload
              className={`w-10 h-10 transition-colors ${
                isDragActive ? 'text-primary' : 'text-primary/60 group-hover:text-primary'
              }`}
            />
          </div>

          <div>
            <p className="text-lg font-semibold text-text mb-1">
              {isDragActive
                ? 'Drop your retinal image here'
                : 'Drop a retinal fundus image here, or click to browse'}
            </p>
            <p className="text-sm text-text-muted">
              Accepted formats: JPEG, PNG, TIFF — Maximum 10MB
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-sm text-danger bg-danger-50 px-4 py-2.5 rounded-lg animate-fade-in">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
