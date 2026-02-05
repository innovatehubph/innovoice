import { useEffect } from 'react';
import { ArrowLeft, ExternalLink, FileJson } from 'lucide-react';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

interface SwaggerPageProps {
  onBack: () => void;
}

export default function SwaggerPage({ onBack }: SwaggerPageProps) {
  useEffect(() => {
    // Custom styles for dark theme Swagger UI + Mobile optimization
    const style = document.createElement('style');
    style.textContent = `
      .swagger-ui {
        background: transparent !important;
      }
      .swagger-ui .topbar {
        display: none !important;
      }
      .swagger-ui .info {
        margin: 16px 0 !important;
      }
      .swagger-ui .info .title {
        color: #fff !important;
        font-size: 1.5rem !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .info .title {
          font-size: 2rem !important;
        }
      }
      .swagger-ui .info .description p {
        color: #9ca3af !important;
        font-size: 0.875rem !important;
      }
      .swagger-ui .scheme-container {
        background: #1f2937 !important;
        box-shadow: none !important;
        border-radius: 12px !important;
        padding: 12px !important;
        flex-wrap: wrap !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .scheme-container {
          padding: 16px !important;
        }
      }
      .swagger-ui .opblock-tag {
        color: #fff !important;
        border-bottom: 1px solid #374151 !important;
        font-size: 1rem !important;
        padding: 12px 8px !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .opblock-tag {
          font-size: 1.125rem !important;
          padding: 16px 12px !important;
        }
      }
      .swagger-ui .opblock-tag:hover {
        background: #1f2937 !important;
      }
      .swagger-ui .opblock {
        background: #1f2937 !important;
        border: 1px solid #374151 !important;
        border-radius: 8px !important;
        margin-bottom: 8px !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .opblock {
          border-radius: 12px !important;
          margin-bottom: 12px !important;
        }
      }
      .swagger-ui .opblock .opblock-summary {
        border-bottom: 1px solid #374151 !important;
        padding: 8px !important;
        flex-wrap: wrap !important;
        gap: 8px !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .opblock .opblock-summary {
          padding: 12px !important;
        }
      }
      .swagger-ui .opblock .opblock-summary-method {
        border-radius: 6px !important;
        font-weight: 600 !important;
        font-size: 0.7rem !important;
        padding: 4px 8px !important;
        min-width: 50px !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .opblock .opblock-summary-method {
          font-size: 0.75rem !important;
          padding: 6px 12px !important;
          min-width: 60px !important;
        }
      }
      .swagger-ui .opblock.opblock-get .opblock-summary-method {
        background: #3b82f6 !important;
      }
      .swagger-ui .opblock.opblock-post .opblock-summary-method {
        background: #22c55e !important;
      }
      .swagger-ui .opblock.opblock-delete .opblock-summary-method {
        background: #ef4444 !important;
      }
      .swagger-ui .opblock .opblock-summary-path,
      .swagger-ui .opblock .opblock-summary-path__deprecated {
        color: #e5e7eb !important;
        font-size: 0.75rem !important;
        word-break: break-all !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .opblock .opblock-summary-path {
          font-size: 0.875rem !important;
        }
      }
      .swagger-ui .opblock .opblock-summary-description {
        color: #9ca3af !important;
        font-size: 0.75rem !important;
      }
      .swagger-ui .opblock-description-wrapper p,
      .swagger-ui .opblock-external-docs-wrapper p {
        color: #d1d5db !important;
        font-size: 0.875rem !important;
      }
      .swagger-ui .opblock-body {
        padding: 12px !important;
      }
      .swagger-ui .opblock-body pre {
        background: #111827 !important;
        border-radius: 8px !important;
        font-size: 0.7rem !important;
      }
      @media (min-width: 640px) {
        .swagger-ui .opblock-body pre {
          font-size: 0.75rem !important;
        }
      }
      .swagger-ui .opblock-body pre span {
        color: #a5b4fc !important;
      }
      .swagger-ui table thead tr td,
      .swagger-ui table thead tr th {
        color: #9ca3af !important;
        border-bottom: 1px solid #374151 !important;
        font-size: 0.75rem !important;
        padding: 8px 4px !important;
      }
      .swagger-ui table tbody tr td {
        padding: 8px 4px !important;
      }
      .swagger-ui .parameter__name,
      .swagger-ui .parameter__type,
      .swagger-ui .parameter__in {
        color: #e5e7eb !important;
        font-size: 0.75rem !important;
      }
      .swagger-ui .parameter__name.required span {
        color: #f87171 !important;
      }
      .swagger-ui .parameter__name.required:after {
        color: #f87171 !important;
      }
      .swagger-ui input[type=text],
      .swagger-ui textarea {
        background: #111827 !important;
        border: 1px solid #374151 !important;
        border-radius: 8px !important;
        color: #fff !important;
        font-size: 0.875rem !important;
        padding: 8px !important;
      }
      .swagger-ui select {
        background: #111827 !important;
        border: 1px solid #374151 !important;
        border-radius: 8px !important;
        color: #fff !important;
        font-size: 0.875rem !important;
      }
      .swagger-ui .btn {
        border-radius: 8px !important;
        font-size: 0.75rem !important;
        padding: 8px 12px !important;
      }
      .swagger-ui .btn.execute {
        background: #8b5cf6 !important;
        border: none !important;
      }
      .swagger-ui .btn.execute:hover {
        background: #7c3aed !important;
      }
      .swagger-ui .responses-inner h4,
      .swagger-ui .responses-inner h5 {
        color: #fff !important;
        font-size: 0.875rem !important;
      }
      .swagger-ui .response-col_status {
        color: #22c55e !important;
      }
      .swagger-ui .response-col_description__inner span {
        color: #9ca3af !important;
      }
      .swagger-ui .model-title {
        color: #fff !important;
      }
      .swagger-ui .model {
        color: #d1d5db !important;
      }
      .swagger-ui .prop-type {
        color: #a5b4fc !important;
      }
      .swagger-ui section.models {
        border: 1px solid #374151 !important;
        border-radius: 12px !important;
      }
      .swagger-ui section.models.is-open h4 {
        border-bottom: 1px solid #374151 !important;
      }
      .swagger-ui .model-container {
        background: #1f2937 !important;
      }
      .swagger-ui .servers > label select {
        background: #111827 !important;
        color: #fff !important;
        width: 100% !important;
        max-width: 100% !important;
      }
      .swagger-ui .servers > label span {
        color: #9ca3af !important;
      }
      .swagger-ui .servers > label {
        display: flex !important;
        flex-direction: column !important;
        gap: 4px !important;
      }
      .swagger-ui .opblock-section-header {
        background: #111827 !important;
      }
      .swagger-ui .opblock-section-header h4 {
        color: #fff !important;
        font-size: 0.875rem !important;
      }
      .swagger-ui .tab li {
        color: #9ca3af !important;
        font-size: 0.75rem !important;
      }
      .swagger-ui .tab li.active {
        color: #fff !important;
      }
      .swagger-ui .loading-container .loading {
        filter: invert(1);
      }
      .swagger-ui .wrapper {
        padding: 0 !important;
      }
      .swagger-ui .information-container {
        padding: 16px 0 !important;
      }
      .swagger-ui .filter-container {
        padding: 8px 0 !important;
      }
      .swagger-ui input.operation-filter-input {
        width: 100% !important;
        max-width: 100% !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-900/95 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                onClick={onBack}
                className="flex items-center gap-1.5 sm:gap-2 text-gray-400 hover:text-white transition"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm hidden sm:inline">Back</span>
              </button>
              <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-gray-700">
                <img src="/innovatehub-logo.png" alt="InnovateHub" className="h-8 w-8 rounded-lg" />
                <div>
                  <span className="text-sm font-semibold text-white">InnoVoice API</span>
                  <p className="text-xs text-gray-500">by InnovateHub</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <span className="text-xs sm:text-sm text-gray-400 hidden sm:inline">
                OpenAPI 3.0
              </span>
              <a
                href="/openapi.json"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs sm:text-sm text-violet-400 hover:text-violet-300 transition px-2 sm:px-3 py-1.5 bg-violet-500/10 rounded-lg"
              >
                <FileJson className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Download</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Swagger UI */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <SwaggerUI 
          url="/openapi.json"
          docExpansion="list"
          defaultModelsExpandDepth={-1}
          displayRequestDuration={true}
          filter={true}
          showExtensions={true}
          showCommonExtensions={true}
          tryItOutEnabled={true}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-4 text-center text-xs sm:text-sm text-gray-500">
        <div className="flex items-center justify-center gap-2">
          <img src="/innovatehub-logo.png" alt="InnovateHub" className="h-5 w-5 rounded" />
          <span>InnoVoice API by InnovateHub • Powered by Inworld AI</span>
        </div>
      </footer>
    </div>
  );
}
