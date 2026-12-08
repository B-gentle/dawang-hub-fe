import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF9F6] px-4 py-8">
      <div className="mb-5">
        <Link href="/" className="flex flex-col items-center">
          <div className="relative w-44 h-24">
            <Image
              src="/og-image-christmas-no-bg.png"
              alt="GlobexMall"
              fill
              priority
              className="object-contain"
            />
          </div>
        </Link>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
