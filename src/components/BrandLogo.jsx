export default function BrandLogo({ size = 28, showWordmark = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <img
        src="/retrace-logo.svg"
        alt="ReTrace logo"
        width={size}
        height={size}
        className="shrink-0 block rounded-[7px]"
        style={{ width: size, height: size }}
      />
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap">
          ReTrace
        </span>
      )}
    </span>
  );
}
