import { type SVGProps } from "react";

/**
 * The VOVACATION mark: a letter V whose legs form a valley opening toward a
 * horizon line, with a destination dot resting where the journey's vantage
 * point meets that horizon. Reads as "V" for Voyage/Vacation/Vision while
 * evoking horizon + waypoint + journey without copying any airline/hotel
 * pictogram cliches.
 */
export function LogoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="VOVACATION"
      {...props}
    >
      <path
        d="M12 10L24 36"
        stroke="var(--logo-left, #00A1DE)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M36 10L24 36"
        stroke="var(--logo-right, #20603D)"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M15.5 24H32.5"
        stroke="var(--logo-horizon, #FAD201)"
        strokeWidth="3.25"
        strokeLinecap="round"
      />
      <circle cx="24" cy="16.5" r="3" fill="var(--logo-horizon, #FAD201)" />
    </svg>
  );
}
