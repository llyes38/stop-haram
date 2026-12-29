"use client";

import Image from "next/image";

export type StopHaramLogoVariant = "dark" | "light";

type StopHaramLogoProps = {
  size?: number;
  variant?: StopHaramLogoVariant;
  className?: string;
};

/** Logo StopHaram (Stop + HARAM) — le « o » reprend le signe de l'icône de l'app */
export default function StopHaramLogo({
  size = 180,
  variant = "dark",
  className = "",
}: StopHaramLogoProps) {
  const height = Math.round((size * 236) / 862);
  return (
    <Image
      src="/brand/logo-stopharam.png"
      alt="StopHaram"
      width={size}
      height={height}
      className={className}
      priority
      aria-label="StopHaram"
      style={{ width: size, height: "auto", objectFit: "contain" }}
    />
  );
}
