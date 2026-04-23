import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Upload,
  Brain,
  BarChart3,
  Eye,
  Shield,
  Activity,
  Users,
  TrendingUp,
  ArrowRight,
  CheckCircle,
  Microscope,
  ImageIcon,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

export default function Landing() {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      {/* ─── Hero Section ─── */}
      <section className="hero-gradient relative overflow-hidden" aria-label="Hero">
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute top-1/2 -left-20 w-72 h-72 rounded-full bg-white/3 blur-2xl" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
          {/* Grid pattern */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-36">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-1.5 mb-6 animate-fade-in">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span className="text-sm font-medium text-white/90">
                AI-Powered Clinical Screening
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6 animate-fade-in-up">
              AI-Powered Diabetic{' '}
              <span className="bg-gradient-to-r from-blue-200 to-cyan-200 bg-clip-text text-transparent">
                Retinopathy
              </span>{' '}
              Screening
            </h1>

            <p className="text-lg sm:text-xl text-blue-100/80 max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-in-up delay-200">
              Upload a retinal fundus image and get instant AI analysis powered by deep
              learning — trained on 3,600+ clinical images with 92% accuracy
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up delay-300">
              <Link
                to={isAuthenticated ? '/scan' : '/login'}
                className="group inline-flex items-center gap-2.5 bg-white text-primary font-semibold px-8 py-4 rounded-xl hover:bg-blue-50 transition-all shadow-xl shadow-black/20 hover:shadow-2xl hover:scale-[1.02]"
                id="cta-start-screening"
              >
                Start Screening
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-white/90 font-medium px-6 py-4 rounded-xl border border-white/20 hover:bg-white/10 transition-all"
              >
                Learn More
              </Link>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap items-center justify-center gap-6 mt-12 animate-fade-in delay-500">
              {[
                { icon: Shield, text: '92% Accuracy' },
                { icon: ImageIcon, text: '3,600+ Training Images' },
                { icon: Eye, text: 'Grad-CAM Explainable' },
              ].map((badge) => (
                <div
                  key={badge.text}
                  className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2"
                >
                  <badge.icon className="w-4 h-4 text-blue-200" />
                  <span className="text-sm font-medium text-white/90">{badge.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none" className="w-full">
            <path
              d="M0,60 C480,0 960,80 1440,30 L1440,80 L0,80 Z"
              fill="white"
            />
          </svg>
        </div>
      </section>

      {/* ─── How It Works ─── */}
      <section className="py-20 sm:py-28 bg-white" aria-labelledby="how-it-works-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-sm font-semibold text-primary uppercase tracking-wider">
              Simple Process
            </span>
            <h2
              id="how-it-works-heading"
              className="text-3xl sm:text-4xl font-bold text-text mt-3 mb-4"
            >
              How It Works
            </h2>
            <p className="text-text-secondary max-w-xl mx-auto">
              Get your retinal screening results in three simple steps — no appointment needed
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              {
                step: 1,
                icon: Upload,
                title: 'Upload Image',
                description:
                  'Upload a retinal fundus photograph taken by a fundus camera. We accept JPEG, PNG, and TIFF formats.',
                color: 'bg-primary',
              },
              {
                step: 2,
                icon: Brain,
                title: 'AI Analysis',
                description:
                  'Our CNN model analyses the image for diabetic retinopathy indicators using Gaussian-filtered preprocessing.',
                color: 'bg-indigo-600',
              },
              {
                step: 3,
                icon: BarChart3,
                title: 'Instant Results',
                description:
                  'Get instant results with AI-highlighted regions of concern through Grad-CAM heatmap visualization.',
                color: 'bg-violet-600',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative group text-center p-8 rounded-2xl border border-border hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300"
              >
                {/* Step number */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-white text-sm font-bold shadow-md">
                    {item.step}
                  </span>
                </div>

                <div
                  className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl ${item.color} text-white mb-6 mt-2 group-hover:scale-110 transition-transform shadow-lg`}
                >
                  <item.icon className="w-8 h-8" />
                </div>

                <h3 className="text-xl font-bold text-text mb-3">{item.title}</h3>
                <p className="text-text-secondary leading-relaxed">
                  {item.description}
                </p>

                {/* Connector line */}
                {item.step < 3 && (
                  <div className="hidden md:block absolute top-1/2 -right-6 lg:-right-8 w-8 lg:w-12">
                    <ArrowRight className="w-6 h-6 text-border" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── About DR Section ─── */}
      <section
        className="py-20 sm:py-28 bg-surface-alt"
        aria-labelledby="about-dr-heading"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <span className="text-sm font-semibold text-primary uppercase tracking-wider">
                Understanding the Condition
              </span>
              <h2
                id="about-dr-heading"
                className="text-3xl sm:text-4xl font-bold text-text mt-3 mb-6"
              >
                About Diabetic Retinopathy
              </h2>
              <p className="text-text-secondary leading-relaxed mb-6">
                Diabetic retinopathy (DR) is a diabetes complication that affects the
                eyes. It&apos;s caused by damage to the blood vessels of the
                light-sensitive tissue at the back of the eye (retina). Left untreated,
                it can lead to blindness.
              </p>
              <p className="text-text-secondary leading-relaxed mb-8">
                Early detection and treatment can reduce the risk of blindness by over
                95%. Regular retinal screening is crucial for all diabetic patients, yet
                many lack access to specialist ophthalmologists — this is where AI
                screening can help bridge the gap.
              </p>

              <div className="space-y-4">
                {[
                  'Affects approximately 1 in 3 people with diabetes',
                  'Leading cause of blindness in working-age adults',
                  'Often has no symptoms in early stages',
                  'Early detection can prevent 95% of vision loss cases',
                ].map((fact) => (
                  <div key={fact} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                    <span className="text-text-secondary">{fact}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats cards */}
            <div className="grid grid-cols-2 gap-4">
              {[
                {
                  icon: Users,
                  value: '1 in 3',
                  label: 'Diabetics Affected',
                  color: 'text-primary',
                  bg: 'bg-primary-50',
                },
                {
                  icon: TrendingUp,
                  value: '#1',
                  label: 'Cause of Blindness (working age)',
                  color: 'text-danger',
                  bg: 'bg-danger-50',
                },
                {
                  icon: Activity,
                  value: '95%',
                  label: 'Vision Loss Preventable',
                  color: 'text-success',
                  bg: 'bg-success-50',
                },
                {
                  icon: Microscope,
                  value: '0',
                  label: 'Symptoms (early stage)',
                  color: 'text-amber-600',
                  bg: 'bg-amber-50',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded-2xl p-6 border border-border hover:shadow-lg transition-shadow"
                >
                  <div
                    className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center mb-4`}
                  >
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div className={`text-2xl font-bold ${stat.color} mb-1`}>
                    {stat.value}
                  </div>
                  <div className="text-sm text-text-muted">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Trust Indicators ─── */}
      <section className="py-20 sm:py-28 bg-white" aria-labelledby="trust-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-sm font-semibold text-primary uppercase tracking-wider">
              Trust & Transparency
            </span>
            <h2
              id="trust-heading"
              className="text-3xl sm:text-4xl font-bold text-text mt-3 mb-4"
            >
              Built on Science, Designed for Clarity
            </h2>
            <p className="text-text-secondary max-w-xl mx-auto">
              Our AI model is transparent, explainable, and backed by peer-reviewed methodology
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Shield,
                title: '92.18% Test Accuracy',
                description:
                  'Validated on 550 held-out test images from the APTOS 2019 Blindness Detection dataset. The model demonstrates strong generalisation capabilities.',
                highlight: '92.18%',
              },
              {
                icon: ImageIcon,
                title: '3,662 Training Images',
                description:
                  'Trained on a curated dataset of retinal fundus photographs with Gaussian-filtered preprocessing to enhance blood vessel visibility.',
                highlight: '3,662',
              },
              {
                icon: Eye,
                title: 'Grad-CAM Explainability',
                description:
                  'Every prediction comes with a visual heatmap showing exactly which regions of the retinal image the AI focused on — no black box.',
                highlight: 'Grad-CAM',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="relative bg-gradient-to-b from-primary-50/50 to-white rounded-2xl p-8 border border-primary-100/50 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 group"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/15 transition-colors">
                  <item.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-xl font-bold text-text mb-3">{item.title}</h3>
                <p className="text-text-secondary leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Section ─── */}
      <section className="py-20 hero-gradient relative overflow-hidden" aria-label="Call to action">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-white/5 blur-2xl" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-white/5 blur-2xl" />
        </div>
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Ready to Screen Your Retinal Image?
          </h2>
          <p className="text-lg text-blue-100/80 mb-8 max-w-xl mx-auto">
            Upload a retinal fundus photograph and receive an AI-powered analysis in seconds.
            Free to use for educational and screening purposes.
          </p>
          <Link
            to={isAuthenticated ? '/scan' : '/register'}
            className="group inline-flex items-center gap-2.5 bg-white text-primary font-semibold px-8 py-4 rounded-xl hover:bg-blue-50 transition-all shadow-xl hover:shadow-2xl hover:scale-[1.02]"
          >
            {isAuthenticated ? 'Start Scanning' : 'Create Free Account'}
            <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </section>
    </div>
  );
}
