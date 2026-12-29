import React from 'react';
import { Eye, EyeOff, Route, Sparkles } from 'lucide-react';
import { OrderSuggestion } from '../types/trip';

interface OrderSuggestionBannerProps {
  suggestion: OrderSuggestion;
  previewActive: boolean;
  onTogglePreview: () => void;
  onApply: () => void;
  onDismiss: () => void;
}

export const OrderSuggestionBanner: React.FC<OrderSuggestionBannerProps> = ({
  suggestion,
  previewActive,
  onTogglePreview,
  onApply,
  onDismiss,
}) => {
  const originalStr = suggestion.originalOrderLabels.join(' → ');
  const suggestedStr = suggestion.suggestedOrderLabels.join(' → ');

  return (
    <aside
      role="status"
      aria-live="polite"
      className="rounded-2xl border-2 border-[#111111] bg-[#111111] p-3.5 text-[#FFF4DE] shadow-[4px_4px_0px_#FF4D00]"
    >
      <div className="flex items-start gap-2.5">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D7FF00]" />
        <div className="min-w-0 flex-1 text-xs leading-relaxed">
          <div className="font-extrabold text-[#D7FF00]">
            Strict Queue Active ({originalStr})
          </div>
          <p className="mt-0.5 text-[#FFF4DE]/90">
            We are following your exact stop order. FYI: visiting{' '}
            <strong className="font-extrabold text-[#D7FF00]">{suggestedStr}</strong> is ~
            <strong className="text-white">{suggestion.savedKm} km</strong> and ~
            <strong className="text-white">{suggestion.savedMinEstimate} min</strong> shorter.
            {suggestion.mode === 'flexible_end' && (
              <span className="text-[#FFF4DE]/70"> (Changes final stop order.)</span>
            )}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onApply}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#FF4D00] px-3 py-1.5 text-xs font-extrabold text-[#111111] transition hover:bg-[#ff6624]"
            >
              <Route className="h-3.5 w-3.5" />
              Switch to {suggestedStr}
            </button>

            <button
              type="button"
              onClick={onTogglePreview}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                previewActive
                  ? 'border-[#D7FF00] bg-[#D7FF00] text-[#111111]'
                  : 'border-[#D7FF00]/60 bg-[#1F1F1F] text-[#D7FF00] hover:bg-[#2A2A2A]'
              }`}
            >
              {previewActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {previewActive ? 'Hide Preview' : 'Preview on Map'}
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex min-h-9 items-center rounded-lg border border-[#5A5A5A] bg-[#1F1F1F] px-3 py-1.5 text-xs font-bold text-[#FFF4DE] transition hover:border-[#FFF4DE]"
            >
              Keep My Order
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
