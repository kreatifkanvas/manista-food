import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  subtitle?: string;
}

export function BrandLogo({
  size = "md",
  showText = true,
  subtitle,
}: BrandLogoProps) {
  const imgSize =
    size === "sm"
      ? "h-9 w-9"
      : size === "lg"
        ? "h-16 w-auto"
        : "h-10 w-10";

  if (size === "lg" && !showText) {
    return (
      <img
        src="/images/logo-manista-food.png"
        alt="Logo Manista Food Bali"
        className="h-20 w-auto object-contain"
      />
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl bg-[#FAF7F2] border border-[#E6DFD5] p-1 shadow-xs ${imgSize}`}
      >
        <img
          src="/images/logo-manista-food.png"
          alt="Logo Manista Food Bali"
          className="h-full w-full object-contain"
        />
      </div>
      {showText && (
        <div className="leading-tight">
          <p className="text-[16px] font-bold tracking-tight text-[#147221]">
            Manista Food Bali
          </p>
          {subtitle && (
            <p className="text-[12px] font-medium text-[#6B5E55]">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  );
}

