export default function Logo({
  className = "",
  markClassName = "",
  textClassName = "",
  inverted = false,
  showWordmark = true,
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span
        className={`relative grid h-9 w-9 place-items-center rounded-xl ${
          inverted ? "bg-lime text-ink" : "bg-ink text-lime"
        } ${markClassName}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M6 6l12 12M18 6L6 18"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="18.2" cy="5.8" r="2" fill="currentColor" />
        </svg>
      </span>
      {showWordmark ? (
        <span
          className={`text-xl font-semibold tracking-[-0.03em] ${
            inverted ? "text-white" : "text-ink"
          } ${textClassName}`}
        >
          Xhop
        </span>
      ) : null}
    </span>
  );
}
