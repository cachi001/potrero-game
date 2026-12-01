import { TeamId } from '../game/types';
import { TEAMS } from '../game/teams';

interface TeamCrestProps {
  teamId: TeamId;
  size?: number;
  className?: string;
}

export function TeamCrest({ teamId, size = 40, className = '' }: TeamCrestProps) {
  const team = TEAMS[teamId];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Shield outline */}
      <path
        d="M8 7C8 5.89543 8.89543 5 10 5H38C39.1046 5 40 5.89543 40 7V22C40 32.5 29.5 40.2 24 43C18.5 40.2 8 32.5 8 22V7Z"
        fill={team.primaryColor}
        stroke="#141B29"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* Center vertical stripe */}
      <path
        d="M19 6.5H29V39.2C27.2 40.6 25.4 41.6 24 42.3C22.6 41.6 20.8 40.6 19 39.2V6.5Z"
        fill={team.secondaryColor}
      />
      {/* Inner emblem by team */}
      {teamId === 'tigres' && (
        <path
          d="M16 16L24 12L32 16L29 27L24 31L19 27L16 16Z"
          fill="#FACC15"
          stroke="#141B29"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {teamId === 'celeste' && (
        <path
          d="M26 11L17 24H24L22 34L31 20H24L26 11Z"
          fill="#FACC15"
          stroke="#141B29"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {teamId === 'furia' && (
        <path
          d="M24 11C28 16 32 19 30 26C29 29.5 26.5 32 24 32C21.5 32 19 29.5 18 26C16 19 20 16 24 11Z"
          fill="#FDE047"
          stroke="#141B29"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}
      {teamId === 'dragones' && (
        <path
          d="M24 12L27.2 18.8L34.6 19.8L29.2 25L30.5 32.3L24 28.8L17.5 32.3L18.8 25L13.4 19.8L20.8 18.8L24 12Z"
          fill="#FACC15"
          stroke="#141B29"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {/* Shield rim re-stroke for crispness */}
      <path
        d="M8 7C8 5.89543 8.89543 5 10 5H38C39.1046 5 40 5.89543 40 7V22C40 32.5 29.5 40.2 24 43C18.5 40.2 8 32.5 8 22V7Z"
        stroke="#141B29"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
