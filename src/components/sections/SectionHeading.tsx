export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "light",
  className = "",
  id,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
  id?: string;
}) {
  return (
    <div className={`flex flex-col gap-4 ${align === "center" ? "items-center text-center" : ""} ${className}`}>
      {eyebrow && (
        <p className="eyebrow flex items-center gap-3 text-brand-red">
          <span className="h-px w-8 bg-current" />
          {eyebrow}
        </p>
      )}
      <h2 id={id} className="display text-[2.8rem] sm:text-6xl lg:text-7xl">
        {title}
      </h2>
      {description && (
        <p className={`max-w-2xl text-base leading-relaxed sm:text-lg ${tone === "dark" ? "text-cream/65" : "text-ink/65"}`}>
          {description}
        </p>
      )}
    </div>
  );
}
