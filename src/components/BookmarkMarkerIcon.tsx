import React from 'react';
import type { BookmarkColorId, BookmarkShapeId } from '../types/quran';
import { getBookmarkColorHex } from '../data/quranConfig';

interface BookmarkMarkerIconProps {
  shape?: BookmarkShapeId;
  colorId?: BookmarkColorId;
  hex?: string;
  size?: number;
  className?: string;
}

export const BookmarkMarkerIcon: React.FC<BookmarkMarkerIconProps> = ({
  shape = 'ribbon',
  colorId = 'red',
  hex,
  size = 20,
  className = '',
}) => {
  const fill = hex || getBookmarkColorHex(colorId);

  if (shape === 'star') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={fill}
        className={className}
      >
        <path d="M12 2.4l2.92 6.08 6.7.92-4.88 4.68 1.2 6.66L12 17.54l-5.94 3.2 1.2-6.66-4.88-4.68 6.7-.92L12 2.4z" />
      </svg>
    );
  }

  if (shape === 'heart') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={fill}
        className={className}
      >
        <path d="M12 21.1l-1.35-1.23C5.4 15.12 2 12.04 2 8.26 2 5.18 4.42 2.8 7.5 2.8c1.74 0 3.41.81 4.5 2.09A6 6 0 0 1 16.5 2.8C19.58 2.8 22 5.18 22 8.26c0 3.78-3.4 6.86-8.65 11.62L12 21.1z" />
      </svg>
    );
  }

  if (shape === 'flag') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={className}
      >
        <path
          d="M6 3v18"
          stroke={fill}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M7 4h11.5l-2.4 4.5 2.4 4.5H7V4z"
          fill={fill}
        />
      </svg>
    );
  }

  if (shape === 'badge') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={className}
      >
        <circle cx="12" cy="12" r="9.2" fill={fill} />
        <circle
          cx="12"
          cy="12"
          r="5.2"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeOpacity="0.9"
        />
      </svg>
    );
  }

  // Default: Classic notched fasilah ribbon matching Image 2
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      className={className}
    >
      <path d="M6.5 3.2A1.7 1.7 0 0 1 8.2 1.5h7.6a1.7 1.7 0 0 1 1.7 1.7v18.45a.65.65 0 0 1-1.08.49L12 18.18l-4.42 3.96a.65.65 0 0 1-1.08-.49V3.2z" />
    </svg>
  );
};

export const OrnateAyahBadge: React.FC<{ label: string; size?: number }> = ({
  label,
  size = 34,
}) => (
  <span
    className="relative inline-flex items-center justify-center shrink-0 select-none"
    style={{ width: size, height: size }}
  >
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className="absolute inset-0 w-full h-full"
      fill="none"
    >
      <circle
        cx="20"
        cy="20"
        r="15.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.85"
      />
      <circle
        cx="20"
        cy="20"
        r="12"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      <path
        d="M20 2.2L22 5.2L20 6.8L18 5.2ZM20 37.8L22 34.8L20 33.2L18 34.8ZM2.2 20L5.2 18L6.8 20L5.2 22ZM37.8 20L34.8 18L33.2 20L34.8 22Z"
        fill="currentColor"
        fillOpacity="0.8"
      />
    </svg>
    <span className="relative z-10 font-quran text-xs font-bold leading-none pt-0.5">
      {label}
    </span>
  </span>
);
