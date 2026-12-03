"use client";

import { LuRefreshCw, LuTrash2, LuUpload } from "react-icons/lu";
import { toast } from "sonner";

interface ImageDropzoneUploaderProps {
  images: string[];
  maxFiles?: number;
  uploading?: boolean;
  uploadLabel?: string;
  helperText?: string;
  layout?: "single" | "grid";
  objectFit?: "contain" | "cover";
  onUpload: (file: File) => Promise<void> | void;
  onUploadMultiple?: (files: File[]) => Promise<void> | void;
  onRemove: (url: string) => Promise<void> | void;
}

export default function ImageDropzoneUploader({
  images,
  maxFiles = 4,
  uploading = false,
  uploadLabel = "Upload Image",
  helperText,
  layout = "grid",
  objectFit = "cover",
  onUpload,
  onUploadMultiple,
  onRemove,
}: ImageDropzoneUploaderProps) {
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = "";
    if (selectedFiles.length === 0) return;

    if (layout === "single") {
      await onUpload(selectedFiles[0]);
      return;
    }

    const remainingSlots = maxFiles - images.length;
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${maxFiles} images allowed`);
      return;
    }

    if (selectedFiles.length > remainingSlots) {
      toast.info(
        `Only ${remainingSlots} more image${remainingSlots === 1 ? "" : "s"} can be added (max ${maxFiles}).`,
      );
    }

    const acceptedFiles = selectedFiles.slice(0, remainingSlots);

    if (onUploadMultiple) {
      await onUploadMultiple(acceptedFiles);
    } else {
      for (const file of acceptedFiles) {
        await onUpload(file);
      }
    }
  };

  if (layout === "single") {
    const currentUrl = images[0];
    return (
      <div className="flex items-center gap-3.5 sm:gap-4">
        {currentUrl ? (
          <div className="relative w-24 h-20 sm:w-24 sm:h-24 rounded-lg border border-[#EAE8E4] p-2 bg-[#FAF9F6] overflow-hidden group flex items-center justify-center shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentUrl}
              alt="Uploaded preview"
              className={`w-full h-full ${
                objectFit === "contain" ? "object-contain" : "object-cover"
              }`}
            />
            <button
              type="button"
              onClick={() => onRemove(currentUrl)}
              className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-md cursor-pointer opacity-90 hover:opacity-100 transition-opacity"
              title="Remove image"
            >
              <LuTrash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center w-24 h-20 sm:w-36 sm:h-24 px-2 border-2 border-dashed border-[#EAE8E4] hover:border-[#C4956A] rounded-lg cursor-pointer bg-[#FAF9F6] hover:bg-[#FAF5EF] transition-colors shrink-0 text-center">
            {uploading ? (
              <LuRefreshCw className="w-5 h-5 animate-spin text-[#C4956A]" />
            ) : (
              <>
                <div className="w-7 h-7 rounded-full bg-white border border-[#EAE8E4] flex items-center justify-center mb-1">
                  <LuUpload className="w-3.5 h-3.5 text-[#C4956A]" />
                </div>
                <span className="text-[10px] font-bold leading-tight text-[#151413]">
                  {uploadLabel}
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
        {helperText && (
          <p className="text-[11px] text-[#76726E] leading-relaxed max-w-xs">
            {helperText}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {images.map((imgUrl, idx) => (
          <div
            key={`${imgUrl}-${idx}`}
            className="relative aspect-video rounded-md border border-[#EAE8E4] overflow-hidden group bg-[#FAF9F6]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgUrl}
              alt={`Uploaded ${idx + 1}`}
              className={`w-full h-full ${
                objectFit === "contain" ? "object-contain" : "object-cover"
              }`}
            />
            <button
              type="button"
              onClick={() => onRemove(imgUrl)}
              className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-md cursor-pointer opacity-90 hover:opacity-100 transition-opacity"
              title="Remove image"
            >
              <LuTrash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {images.length < maxFiles && (
          <label className="flex flex-col items-center justify-center aspect-video px-2 border-2 border-dashed border-[#EAE8E4] hover:border-[#C4956A] rounded-md cursor-pointer bg-[#FAF9F6] hover:bg-[#FAF5EF] transition-colors text-center">
            {uploading ? (
              <LuRefreshCw className="w-5 h-5 animate-spin text-[#C4956A]" />
            ) : (
              <>
                <LuUpload className="w-4 h-4 text-[#C4956A] mb-1" />
                <span className="text-[10px] font-bold leading-tight text-[#151413]">
                  {uploadLabel}
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>
      {helperText && <p className="text-[10px] text-[#76726E]">{helperText}</p>}
    </div>
  );
}
