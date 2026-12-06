import { useId } from "react";

const GEAR =
  "M10.27 4.80L10.68 2.69A9.40 9.40 0 0 1 13.32 2.69L13.73 4.80A7.40 7.40 0 0 1 15.87 5.69L17.64 4.48A9.40 9.40 0 0 1 19.52 6.36L18.31 8.13A7.40 7.40 0 0 1 19.20 10.27L21.31 10.68A9.40 9.40 0 0 1 21.31 13.32L19.20 13.73A7.40 7.40 0 0 1 18.31 15.87L19.52 17.64A9.40 9.40 0 0 1 17.64 19.52L15.87 18.31A7.40 7.40 0 0 1 13.73 19.20L13.32 21.31A9.40 9.40 0 0 1 10.68 21.31L10.27 19.20A7.40 7.40 0 0 1 8.13 18.31L6.36 19.52A9.40 9.40 0 0 1 4.48 17.64L5.69 15.87A7.40 7.40 0 0 1 4.80 13.73L2.69 13.32A9.40 9.40 0 0 1 2.69 10.68L4.80 10.27A7.40 7.40 0 0 1 5.69 8.13L4.48 6.36A9.40 9.40 0 0 1 6.36 4.48L8.13 5.69A7.40 7.40 0 0 1 10.27 4.80Z";

const WRENCH =
  "M7.75 10.8H16.25A3 3 0 0 1 21.75 10.8H19.5V13.2H21.75A3 3 0 0 1 16.25 13.2H7.75A3 3 0 0 1 2.25 13.2H4.5V10.8H2.25A3 3 0 0 1 7.75 10.8Z";

export default function ServiceIcon() {
  const maskId = useId();

  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <mask
        id={maskId}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="24"
        height="24"
      >
        <rect width="24" height="24" fill="white" />
        <path
          transform="rotate(-45 12 12)"
          d={WRENCH}
          fill="black"
          stroke="black"
          strokeWidth="3.4"
        />
      </mask>

      <g mask={`url(#${maskId})`}>
        <path d={GEAR} />
        <circle cx="12" cy="12" r="4.2" />
      </g>

      <path transform="rotate(-45 12 12)" d={WRENCH} />
    </svg>
  );
}
