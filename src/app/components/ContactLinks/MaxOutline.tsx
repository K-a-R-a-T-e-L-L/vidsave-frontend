export default function MaxOutline({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3a9 9 0 1 1-4.4 16.85C6.7 20.6 5.5 21 4.25 21c.3-1.85.16-3.32-.5-5.43A9 9 0 0 1 12 3Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M12 8a4 4 0 1 1-2.15 7.37L8.5 16c-.7-2.2-1.27-8 3.5-8Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
