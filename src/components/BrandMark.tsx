export function CamelliaGlyph({ size = 24 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      role="presentation"
      aria-hidden="true"
    >
      <g>
        <ellipse cx="24" cy="10.5" rx="7.4" ry="8.8" fill="#dff3e6" />
        <ellipse cx="36.84" cy="19.83" rx="7.4" ry="8.8" transform="rotate(72 36.84 19.83)" fill="#c4e6d1" />
        <ellipse cx="31.94" cy="34.92" rx="7.4" ry="8.8" transform="rotate(144 31.94 34.92)" fill="#dff3e6" />
        <ellipse cx="16.06" cy="34.92" rx="7.4" ry="8.8" transform="rotate(216 16.06 34.92)" fill="#c4e6d1" />
        <ellipse cx="11.16" cy="19.83" rx="7.4" ry="8.8" transform="rotate(288 11.16 19.83)" fill="#dff3e6" />

        <ellipse cx="27.88" cy="18.66" rx="4.8" ry="5.8" transform="rotate(36 27.88 18.66)" fill="#f4fcf7" />
        <ellipse cx="30.28" cy="26.04" rx="4.8" ry="5.8" transform="rotate(108 30.28 26.04)" fill="#cdebd8" />
        <ellipse cx="24" cy="30.6" rx="4.8" ry="5.8" transform="rotate(180 24 30.6)" fill="#f4fcf7" />
        <ellipse cx="17.72" cy="26.04" rx="4.8" ry="5.8" transform="rotate(252 17.72 26.04)" fill="#cdebd8" />
        <ellipse cx="20.12" cy="18.66" rx="4.8" ry="5.8" transform="rotate(324 20.12 18.66)" fill="#f4fcf7" />

        <circle cx="24" cy="24" r="3.6" fill="#f4c542" />
        <circle cx="24" cy="21.8" r=".55" fill="#a8730d" />
        <circle cx="26.09" cy="23.32" r=".55" fill="#a8730d" />
        <circle cx="25.29" cy="25.78" r=".55" fill="#a8730d" />
        <circle cx="22.71" cy="25.78" r=".55" fill="#a8730d" />
        <circle cx="21.91" cy="23.32" r=".55" fill="#a8730d" />
      </g>
      <path
        d="M24 44c-4.8 0-8.2-2.6-9.4-6.6 4.6-1.2 8.2.8 9.4 4.4 1.2-3.6 4.8-5.6 9.4-4.4C32.2 41.4 28.8 44 24 44Z"
        fill="#7cb98c"
        opacity=".55"
      />
    </svg>
  );
}

export function BrandMark({
  size = 40,
  iconDataUrl,
  className = "",
}: {
  size?: number;
  iconDataUrl?: string;
  className?: string;
}) {
  return (
    <span
      className={`brand-mark ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {iconDataUrl ? (
        <img className="brand-mark-image" src={iconDataUrl} alt="" />
      ) : (
        <CamelliaGlyph size={Math.round(size * 0.72)} />
      )}
    </span>
  );
}
