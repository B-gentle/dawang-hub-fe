"use client";

import { useEffect } from "react";
import { FiX } from "react-icons/fi";

interface ImagePreviewModalProps {
  imageUrl: string | null;
  title?: string;
  onClose: () => void;
}

export default function ImagePreviewModal({
  imageUrl,
  title,
  onClose,
}: ImagePreviewModalProps) {
  useEffect(() => {
    if (!imageUrl) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || "Image preview"}
    >
      <div
        className="relative max-w-2xl w-full bg-white rounded-lg overflow-hidden shadow-2xl border border-[#EAE8E4]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#EAE8E4] bg-[#FAF9F6]">
          <span className="text-xs font-bold text-[#151413] truncate pr-4">
            {title || "Image Preview"}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#76726E] hover:text-[#151413] cursor-pointer"
            aria-label="Close image preview"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 flex items-center justify-center bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={title || "Preview"}
            className="max-h-[75vh] w-auto object-contain rounded-md"
          />
        </div>
      </div>
    </div>
  );
}
