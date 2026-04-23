import { Brain, Database, FileText, CheckCircle, AlertTriangle, ShieldAlert } from 'lucide-react';

export default function About() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-surface">
      {/* ─── Header ─── */}
      <div className="bg-surface-alt border-b border-border py-12 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold text-text mb-6">
            About DR Detect
          </h1>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            An academic project exploring the application of deep learning for the early 
            detection of diabetic retinopathy using retinal fundus photography.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        
        {/* ─── Project Overview ─── */}
        <section aria-labelledby="project-overview-heading">
          <h2 id="project-overview-heading" className="text-2xl font-bold text-text mb-6 flex items-center gap-3">
            <FileText className="w-6 h-6 text-primary" />
            Project Overview
          </h2>
          <div className="prose prose-blue max-w-none text-text-secondary">
            <p>
              This application was developed as a Master's Dissertation project to demonstrate 
              how Convolutional Neural Networks (CNNs) can be utilized in medical image analysis. 
              The primary goal is to provide a fast, accessible, and explainable screening tool 
              for diabetic retinopathy, a leading cause of preventable blindness worldwide.
            </p>
            <p>
              By providing immediate probabilistic assessments and visual explanations (Grad-CAM), 
              the system aims to assist in the triage process, especially in regions with 
              limited access to specialist ophthalmologists.
            </p>
          </div>
        </section>

        {/* ─── How the AI Works ─── */}
        <section aria-labelledby="ai-model-heading">
          <h2 id="ai-model-heading" className="text-2xl font-bold text-text mb-6 flex items-center gap-3">
            <Brain className="w-6 h-6 text-primary" />
            How the AI Model Works
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-surface-alt rounded-2xl p-6 border border-border">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center mb-4">
                <Database className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-text mb-2">Training Data</h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                The model was trained on the APTOS 2019 Blindness Detection dataset, 
                consisting of 3,662 high-resolution retinal fundus images. The original 
                5-tier severity grading was collapsed into a binary classification (DR vs. No DR) 
                to optimize for initial screening accuracy.
              </p>
            </div>
            
            <div className="bg-surface-alt rounded-2xl p-6 border border-border">
              <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center mb-4">
                <Brain className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-text mb-2">Architecture</h3>
              <p className="text-sm text-text-secondary leading-relaxed">
                We utilize a custom 3-layer Convolutional Neural Network (CNN) architecture. 
                Images undergo Gaussian-filtered preprocessing to enhance blood vessel 
                visibility before being fed into the network, achieving a test accuracy of 92.18%.
              </p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-primary-900 mb-3">Grad-CAM Explainability</h3>
            <p className="text-primary-800 text-sm leading-relaxed mb-4">
              A common criticism of AI in healthcare is the "black box" problem. DR Detect 
              implements Gradient-weighted Class Activation Mapping (Grad-CAM) to provide 
              visual explanations for every prediction.
            </p>
            <ul className="space-y-2">
              {[
                'Generates a heatmap over the original retinal image',
                'Highlights specific regions (exudates, microaneurysms) the AI focused on',
                'Helps clinicians verify the model is looking at clinically relevant features',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-primary-800">
                  <CheckCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ─── Limitations & Medical Disclaimer ─── */}
        <section aria-labelledby="limitations-heading">
          <h2 id="limitations-heading" className="text-2xl font-bold text-text mb-6 flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-600" />
            Limitations & Disclaimer
          </h2>
          
          <div className="bg-white border-2 border-amber-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-amber-50 px-6 py-4 border-b border-amber-200 flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
              <h3 className="text-lg font-bold text-amber-900">Important Considerations</h3>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <h4 className="font-semibold text-text mb-2">Binary Classification Only</h4>
                <p className="text-sm text-text-secondary leading-relaxed">
                  The current model can only detect the presence or absence of diabetic retinopathy. 
                  It does not grade the severity of the condition (e.g., Mild, Moderate, Severe, Proliferative).
                </p>
              </div>
              
              <div>
                <h4 className="font-semibold text-text mb-2">Image Quality Dependency</h4>
                <p className="text-sm text-text-secondary leading-relaxed">
                  The accuracy of the AI heavily depends on the quality of the uploaded fundus photograph. 
                  Blurry, poorly lit, or off-center images may result in incorrect predictions.
                </p>
              </div>

              <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                <h4 className="font-bold text-red-900 mb-2">Not for Clinical Diagnosis</h4>
                <p className="text-sm text-red-800 leading-relaxed">
                  DR Detect is a research prototype. The results generated by this tool 
                  <strong> must never be used as a substitute for professional medical advice, 
                  diagnosis, or treatment.</strong> Always seek the advice of your physician or 
                  other qualified health provider with any questions you may have regarding a 
                  medical condition.
                </p>
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
