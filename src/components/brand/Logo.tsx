/* eslint-disable @next/next/no-img-element -- the logo may be an admin-uploaded file served from /media */
const DEFAULT_LOGO = "/brand/jerry-bites-logo.png";
const DEFAULT_PLATE = "/brand/jerry-bites-logo-plate.png";

/**
 * The official Jerry Bites logo, never redrawn or distorted.
 * On dark surfaces it sits on a white plate because the original artwork
 * includes a black fork that would otherwise disappear.
 */
export function Logo({
  src = DEFAULT_LOGO,
  surface = "light",
  height = 44,
  className = "",
  priority = false,
}: {
  src?: string;
  surface?: "light" | "dark";
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const isDefault = src === DEFAULT_LOGO;
  // Keep natural aspect ratio — never stretch or crop the official mark.
  const img = (
    <img
      src={surface === "dark" && isDefault ? DEFAULT_PLATE : src}
      alt="Jerry Bites - Taste the world in every bite"
      style={{ height, width: "auto", maxHeight: height }}
      className="block h-auto max-h-full w-auto max-w-[min(220px,52vw)] object-contain object-left select-none"
      draggable={false}
      fetchPriority={priority ? "high" : undefined}
    />
  );
  if (surface === "dark") {
    return (
      <span className={`inline-flex h-fit w-fit shrink-0 items-center overflow-hidden rounded-xl bg-white px-2.5 py-1.5 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)] ${className}`}>
        {img}
      </span>
    );
  }
  return <span className={`inline-flex h-fit w-fit shrink-0 items-center ${className}`}>{img}</span>;
}
