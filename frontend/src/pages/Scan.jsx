import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useScans } from '../hooks/useScans';
import { getImageUrl } from '../services/api';
import ImageDropzone from '../components/ImageDropzone';
import ResultBanner from '../components/ResultBanner';
import ConfidenceBar from '../components/ConfidenceBar';
import HeatmapViewer from '../components/HeatmapViewer';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ScanLine,
  RefreshCcw,
  History,
  AlertTriangle,
  Brain,
  Layers,
  Eye,
  Shield,
  AlertCircle,
} from 'lucide-react';

export default function Scan() {
  const { predict, loading, error } = useScans();
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [step, setStep] = useState('upload'); // 'upload' | 'processing' | 'results'

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setStep('upload');
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setStep('upload');
  };

  const handleAnalyse = async () => {
    if (!selectedFile) return;
    setStep('processing');
    try {
      const data = await predict(selectedFile);
      setResult(data);
      setStep('results');
    } catch {
      setStep('upload');
    }
  };

  const handleScanAnother = () => {
    handleClear();
  };

  const isDR = result?.prediction === 'DR';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface-alt">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-primary-50 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-4">
            <ScanLine className="w-4 h-4" />
            AI Retinal Screening
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-text">
            Analyse Retinal Image
          </h1>
          <p className="text-text-secondary mt-2 max-w-lg mx-auto">
            Upload a retinal fundus photograph for instant AI-powered diabetic retinopathy screening
          </p>
        </div>

        {/* ─── Step 1: Upload ─── */}
        {step === 'upload' && (
          <div className="animate-fade-in">
            <div className="bg-white rounded-2xl border border-border p-6 sm:p-8 shadow-sm">
              <ImageDropzone
                onFileSelect={handleFileSelect}
                selectedFile={selectedFile}
                onClear={handleClear}
              />

              {error && (
                <div className="mt-4 flex items-start gap-3 bg-danger-50 border border-danger/20 text-danger-dark px-4 py-3 rounded-xl text-sm animate-fade-in">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {selectedFile && (
                <button
                  onClick={handleAnalyse}
                  disabled={loading}
                  className="mt-6 w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3.5 rounded-xl transition-all shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 disabled:opacity-60 flex items-center justify-center gap-2.5 text-lg"
                  id="analyse-button"
                >
                  <Brain className="w-5 h-5" />
                  Analyse Image
                </button>
              )}
            </div>

            {/* Info cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              {[
                {
                  icon: Eye,
                  title: 'Fundus Images',
                  text: 'Upload photographs taken by a fundus camera showing the back of the eye',
                },
                {
                  icon: Layers,
                  title: 'Supported Formats',
                  text: 'JPEG, PNG, and TIFF formats accepted. Maximum file size: 10MB',
                },
                {
                  icon: Shield,
                  title: 'Privacy First',
                  text: 'Your images are processed securely and stored only in your account',
                },
              ].map((info) => (
                <div
                  key={info.title}
                  className="bg-white rounded-xl border border-border p-4 flex gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <info.icon className="w-4.5 h-4.5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-text">{info.title}</h3>
                    <p className="text-xs text-text-muted mt-0.5 leading-relaxed">
                      {info.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── Step 2: Processing ─── */}
        {step === 'processing' && (
          <div className="animate-fade-in-up">
            <div className="bg-white rounded-2xl border border-border p-8 sm:p-12 shadow-sm">
              <div className="flex flex-col items-center text-center">
                {/* Animated scanner */}
                <div className="relative w-40 h-40 mb-8">
                  <div className="absolute inset-0 rounded-2xl overflow-hidden bg-gray-900">
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Scanning"
                        className="w-full h-full object-cover opacity-50"
                      />
                    )}
                    {/* Scan line */}
                    <div className="absolute left-0 right-0 h-0.5 bg-primary shadow-lg shadow-primary/50 scan-line-animation" />
                  </div>
                  {/* Pulsing ring */}
                  <div className="absolute -inset-3 rounded-2xl border-2 border-primary/30 animate-pulse-ring" />
                </div>

                <h2 className="text-2xl font-bold text-text mb-3">
                  Analysing Retinal Image...
                </h2>
                <p className="text-text-secondary max-w-md leading-relaxed">
                  Our AI model is processing your image through Gaussian-filtered
                  preprocessing and running it through a 3-layer convolutional neural
                  network to detect signs of diabetic retinopathy.
                </p>

                <div className="mt-8 flex items-center gap-8 text-sm text-text-muted">
                  {['Preprocessing', 'CNN Analysis', 'Grad-CAM Generation'].map(
                    (stage, i) => (
                      <div key={stage} className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            i === 0
                              ? 'bg-success'
                              : i === 1
                              ? 'bg-primary animate-pulse'
                              : 'bg-border'
                          }`}
                        />
                        <span>{stage}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── Step 3: Results ─── */}
        {step === 'results' && result && (
          <div className="space-y-6 animate-fade-in">
            {/* Result Banner */}
            <ResultBanner result={result.prediction} />

            {/* Confidence & Probabilities */}
            <div className="bg-white rounded-2xl border border-border p-6 sm:p-8 shadow-sm">
              <h3 className="text-lg font-bold text-text mb-6">Confidence Analysis</h3>
              <ConfidenceBar
                confidence={result.confidence}
                result={result.prediction}
              />
            </div>

            {/* Heatmap Viewer */}
            {(result.heatmap_url || result.heatmap_image) && (
              <div className="bg-white rounded-2xl border border-border p-6 sm:p-8 shadow-sm">
                <h3 className="text-lg font-bold text-text mb-2">
                  AI Visual Explanation
                </h3>
                <p className="text-sm text-text-secondary mb-6">
                  Grad-CAM heatmap showing which regions of the retinal image the AI model focused on
                </p>
                <HeatmapViewer
                  originalUrl={
                    previewUrl ||
                    getImageUrl(result.original_image)
                  }
                  heatmapUrl={getImageUrl(
                    result.heatmap_url || result.heatmap_image
                  )}
                />
              </div>
            )}

            {/* Severity Explanation */}
            <div
              className={`rounded-2xl border p-6 sm:p-8 ${
                isDR
                  ? 'bg-danger-50 border-danger/20'
                  : 'bg-success-50 border-success/20'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    isDR ? 'bg-danger/10' : 'bg-success/10'
                  }`}
                >
                  {isDR ? (
                    <AlertTriangle className="w-5 h-5 text-danger" />
                  ) : (
                    <Shield className="w-5 h-5 text-success" />
                  )}
                </div>
                <div>
                  <h3
                    className={`text-lg font-bold mb-2 ${
                      isDR ? 'text-danger-dark' : 'text-success-dark'
                    }`}
                  >
                    {isDR ? 'Medical Attention Recommended' : 'Screening Result'}
                  </h3>
                  <p
                    className={`leading-relaxed ${
                      isDR ? 'text-danger-dark/80' : 'text-success-dark/80'
                    }`}
                  >
                    {isDR
                      ? 'Signs consistent with diabetic retinopathy were detected. This could range from mild to severe. Please consult an ophthalmologist for a detailed examination and proper diagnosis.'
                      : 'No signs of diabetic retinopathy were detected in this image. Regular screening is still recommended for diabetic patients.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleScanAnother}
                className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white font-semibold py-3.5 rounded-xl transition-colors shadow-sm"
                id="scan-another-button"
              >
                <RefreshCcw className="w-5 h-5" />
                Scan Another Image
              </button>
              <Link
                to="/history"
                className="flex-1 flex items-center justify-center gap-2 bg-white border border-border hover:border-primary/30 text-text font-semibold py-3.5 rounded-xl transition-colors"
              >
                <History className="w-5 h-5" />
                View in History
              </Link>
            </div>

            {/* Disclaimer */}
            <div className="disclaimer-banner rounded-xl px-5 py-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 leading-relaxed">
                  <span className="font-semibold">Important:</span> This AI screening
                  tool is for educational purposes only and is not a substitute for
                  professional medical diagnosis. Always consult a qualified
                  ophthalmologist for clinical decisions.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
