import React, { useEffect, useRef } from 'react';
import {
  CandyCloseButton,
  CandyCornerGems,
  FrostingDripTop,
} from './CandyFrameDecorations';

export type ModalSurface = 'wood' | 'wafer' | 'parchment' | 'dark';
export type ModalFrosting = 'strawberry' | 'cream' | 'plum' | 'caramel' | 'chocolate';
export type ModalGemTone = 'gold' | 'berry' | 'frosted';

const SURFACE_CLASSES: Record<ModalSurface, string> = {
  wood: 'bakery-wood-bg text-[#3b1912] candy-modal-frame',
  wafer: 'bakery-wafer-bg text-[#3b1912] candy-modal-frame',
  parchment: 'bakery-parchment-sheet text-[#3b1912] candy-modal-frame',
  dark: 'bg-gradient-to-b from-[#33132c] to-[#1e0a1a] text-[#fff5f8] candy-modal-dark',
};

export interface CandyModalShellProps {
  ariaLabel: string;
  testId?: string;
  maxWidthClass?: string;
  maxHeightClass?: string;
  roundedClass?: string;
  zIndexClass?: string;
  paddingClass?: string;
  backdropClassName?: string;
  surface?: ModalSurface;
  frosting?: ModalFrosting;
  frostingHeightClass?: string;
  gemTone?: ModalGemTone | null;
  gemInsetClass?: string;
  panelClassName?: string;
  onClose?: () => void;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  children: React.ReactNode;
}

export const CandyModalShell: React.FC<CandyModalShellProps> = ({
  ariaLabel,
  testId,
  maxWidthClass = 'max-w-3xl',
  maxHeightClass = 'max-h-[calc(100dvh-16px)] sm:max-h-[92dvh]',
  roundedClass = 'rounded-3xl',
  zIndexClass = 'z-30',
  paddingClass = 'p-2.5 sm:p-4',
  backdropClassName = 'bg-[#180705]/85',
  surface = 'wood',
  frosting = 'strawberry',
  frostingHeightClass = 'h-5 sm:h-6',
  gemTone = 'frosted',
  gemInsetClass = 'inset-2.5',
  panelClassName = '',
  onClose,
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!closeOnEscape || !onCloseRef.current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      onCloseRef.current?.();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [closeOnEscape]);

  const handleBackdropMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!closeOnBackdrop || !onCloseRef.current) return;
    if (e.target === e.currentTarget) {
      onCloseRef.current();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      onMouseDown={handleBackdropMouseDown}
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center ${backdropClassName} ${paddingClass} platform-safe-bottom`}
    >
      <div
        data-testid={testId}
        className={`w-full ${maxWidthClass} ${maxHeightClass} platform-safe-modal flex flex-col ${SURFACE_CLASSES[surface]} ${roundedClass} overflow-hidden relative ${panelClassName}`}
      >
        <FrostingDripTop variant={frosting} heightClass={frostingHeightClass} />
        {gemTone && <CandyCornerGems tone={gemTone} insetClass={gemInsetClass} />}
        {children}
      </div>
    </div>
  );
};

interface CandyModalHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  closeAriaLabel: string;
  closeTestId?: string;
  onClose: () => void;
  className?: string;
}

export const CandyModalHeader: React.FC<CandyModalHeaderProps> = ({
  title,
  subtitle,
  rightSlot,
  closeAriaLabel,
  closeTestId,
  onClose,
  className = 'px-4 pt-7 pb-3 sm:px-7',
}) => (
  <div
    className={`relative z-20 flex items-start sm:items-center justify-between gap-3 shrink-0 ${className}`}
  >
    <div className="bakery-biscuit-plaque px-4 py-2 rounded-2xl min-w-0">
      <h2 className="font-candy text-xl sm:text-3xl text-[#3b1912] leading-tight">{title}</h2>
      {subtitle && (
        <p className="text-xs sm:text-sm font-display font-bold text-[#5c2c1d] tabular-nums">
          {subtitle}
        </p>
      )}
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {rightSlot}
      <CandyCloseButton testId={closeTestId} onClick={onClose} ariaLabel={closeAriaLabel} />
    </div>
  </div>
);
