"use client";

import { useEffect } from "react";
import {
  FiAlertTriangle,
  FiCheckCircle,
  FiHelpCircle,
  FiX,
} from "react-icons/fi";

export type ConfirmModalVariant = "danger" | "success" | "default";

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "default",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  const iconWrapperStyles: Record<ConfirmModalVariant, string> = {
    danger: "bg-rose-50 text-rose-600 border-rose-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    default: "bg-[#FAF9F6] text-[#C4956A] border-[#EAE8E4]",
  };

  const confirmButtonStyles: Record<ConfirmModalVariant, string> = {
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    success: "bg-emerald-700 text-white hover:bg-emerald-800",
    default: "bg-[#151413] text-white hover:bg-[#2A2725]",
  };

  const renderIcon = () => {
    switch (variant) {
      case "danger":
        return <FiAlertTriangle className="w-5 h-5" />;
      case "success":
        return <FiCheckCircle className="w-5 h-5" />;
      default:
        return <FiHelpCircle className="w-5 h-5" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px] font-sans text-[#151413]"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-white border border-[#EAE8E4] rounded-xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${iconWrapperStyles[variant]}`}
              >
                {renderIcon()}
              </div>
              <h3
                id="confirm-modal-title"
                className="font-heading text-base font-bold uppercase tracking-tight text-[#151413]"
              >
                {title}
              </h3>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={onCancel}
              aria-label="Close confirmation dialog"
              className="text-[#76726E] hover:text-[#151413] p-1 rounded-md transition-colors cursor-pointer disabled:opacity-50"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs text-[#57534E] leading-relaxed">
            {description}
          </div>
        </div>

        <div className="px-6 py-4 bg-[#FAF9F6] border-t border-[#EAE8E4] flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 border border-[#EAE8E4] bg-white text-[#151413] text-[11px] font-bold uppercase tracking-wider rounded-md hover:border-[#151413] transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`w-full sm:w-auto px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer disabled:opacity-50 ${confirmButtonStyles[variant]}`}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
