'use client';

/**
 * ActionModal — Confirmation dialog for executing remediation actions.
 * Shows action details, expected impact, and confirm / cancel buttons.
 */

interface ActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  impact?: string;
  actionLabel?: string;
  variant?: 'primary' | 'danger';
}

export default function ActionModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  impact,
  actionLabel = 'Execute',
  variant = 'primary',
}: ActionModalProps) {
  if (!isOpen) return null;

  const btnClass =
    variant === 'danger'
      ? 'bg-error text-on-error hover:bg-error/90'
      : 'bg-primary text-on-primary hover:bg-on-primary-fixed-variant';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-on-background/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant max-w-md w-full overflow-hidden animate-[scaleIn_0.2s_ease-out]">
        {/* Header */}
        <div className="px-lg py-md border-b border-outline-variant bg-surface-bright flex items-center gap-sm">
          <span className={`material-symbols-outlined ${variant === 'danger' ? 'text-error' : 'text-primary'}`}>
            {variant === 'danger' ? 'warning' : 'build'}
          </span>
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
            {title}
          </h3>
        </div>

        {/* Body */}
        <div className="px-lg py-md">
          <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
            {description}
          </p>
          {impact && (
            <div className="mt-md bg-secondary-fixed/30 border border-secondary-fixed-dim rounded-lg p-sm">
              <div className="flex items-start gap-xs">
                <span className="material-symbols-outlined text-secondary text-sm mt-0.5">
                  trending_up
                </span>
                <div>
                  <p className="font-label-md text-label-md text-on-surface font-semibold mb-1">
                    Expected Impact
                  </p>
                  <p className="font-body-md text-body-md text-on-surface-variant text-[13px]">
                    {impact}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-lg py-md border-t border-outline-variant flex justify-end gap-sm bg-surface-container-low">
          <button
            onClick={onClose}
            className="px-md py-xs border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-md py-xs rounded-lg font-label-md text-label-md transition-colors shadow-sm cursor-pointer ${btnClass}`}
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
