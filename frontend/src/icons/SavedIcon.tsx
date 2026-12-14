type SavedIconProps = {
  filled?: boolean;
};

export default function SavedIcon({ filled = false }: SavedIconProps) {
  let bookmarkFill = "none";
  if (filled) {
    bookmarkFill = "currentColor";
  }

  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      display="flex"
    >
      <path
        d="M7 3h10a2 2 0 0 1 2 2v16l-7-4.5L5 21V5a2 2 0 0 1 2-2z"
        fill={bookmarkFill}
      />
      {!filled && (
        <path d="M12 7.2l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z" />
      )}
    </svg>
  );
}
