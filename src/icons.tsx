/*
 * Small line drawings. They're decoration next to a text label, so screen readers
 * skip them.
 */
function Icon({ path }: { path: string }) {
  return (
    <svg
      className="icon"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

export function BeakerIcon() {
  return (
    <Icon path="M9 3h6M10 3v6L4.6 18.2A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9V3M7.5 14.5h9" />
  );
}

export function DownloadIcon() {
  return <Icon path="M12 3v12M7 10.5l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />;
}
