import React, { useId } from 'react';

interface MushafOrnateFrameProps {
  isDarkTheme?: boolean;
  showTop?: boolean;
  showBottom?: boolean;
  compact?: boolean;
}

/**
 * Vector-tiled Ottoman/Madinah Islamic geometric Mushaf frame:
 * Royal navy arabesque cartouches alternating with warm ivory-gold beveled blocks
 * and crimson four-petal rosettes, anchored by corner rosette medallions
 * and top/bottom center rectangular cartouches.
 */
export const MushafOrnateFrame: React.FC<MushafOrnateFrameProps> = ({
  isDarkTheme = false,
  showTop = true,
  showBottom = true,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const horizPatternId = `mushaf-h-${uid}`;
  const vertPatternId = `mushaf-v-${uid}`;

  const band = compact ? 14 : 22;
  const corner = compact ? 16 : 24;

  const navy = isDarkTheme ? '#133a7c' : '#0c2a63';
  const crimson = isDarkTheme ? '#c93832' : '#b92b27';
  const ivory = isDarkTheme ? '#e8d7ae' : '#f5e6c0';
  const gold = '#c89d42';
  const scrollStroke = '#fbf5e6';
  const centerFill = isDarkTheme ? '#162235' : '#fdf9ee';

  const renderCorner = (posClass: string) => (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={corner}
      height={corner}
      className={`pointer-events-none absolute z-20 ${posClass}`}
      style={{ width: `${corner}px`, height: `${corner}px` }}
    >
      <rect x="0.75" y="0.75" width="22.5" height="22.5" fill={ivory} stroke={navy} strokeWidth="1.5" />
      <rect x="3.25" y="3.25" width="17.5" height="17.5" fill="none" stroke={gold} strokeWidth="0.9" />
      <rect x="4.75" y="4.75" width="14.5" height="14.5" fill="none" stroke={navy} strokeWidth="0.9" />
      {/* Diagonal bevels */}
      <path d="M5 5 L8.5 8.5 M19 5 L15.5 8.5 M5 19 L8.5 15.5 M19 19 L15.5 15.5" stroke={gold} strokeWidth="0.8" />
      {/* Crimson 4-petal rosette */}
      <g transform="translate(12, 12)">
        <path
          d="M0,-6.2 C1.7,-4.2 1.7,-1.5 0,0 C-1.7,-1.5 -1.7,-4.2 0,-6.2 Z
             M6.2,0 C4.2,1.7 1.5,1.7 0,0 C1.5,-1.7 4.2,-1.7 6.2,0 Z
             M0,6.2 C-1.7,4.2 -1.7,1.5 0,0 C1.7,1.5 1.7,4.2 0,6.2 Z
             M-6.2,0 C-4.2,-1.7 -1.5,-1.7 0,0 C-1.5,1.7 -4.2,1.7 -6.2,0 Z"
          fill={crimson}
          stroke={navy}
          strokeWidth="0.45"
        />
        <circle cx="0" cy="0" r="1.5" fill={gold} stroke={scrollStroke} strokeWidth="0.45" />
      </g>
    </svg>
  );

  const renderCenterCartouche = (posClass: string) => (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 flex items-center justify-center ${posClass}`}
      style={{
        height: `${band}px`,
        width: compact ? '56px' : '116px',
      }}
    >
      <svg viewBox="0 0 116 22" className="w-full h-full" preserveAspectRatio="none">
        <rect x="0" y="0.75" width="116" height="20.5" fill={navy} />
        <rect x="1.5" y="2.5" width="113" height="17" fill={gold} />
        {/* Side chevron caps */}
        <path d="M2,11 L10,3 L14,3 L6,11 L14,19 L10,19 Z" fill={navy} />
        <path d="M114,11 L106,3 L102,3 L110,11 L102,19 L106,19 Z" fill={navy} />
        {/* Open ivory center panel matching pin reference */}
        <path
          d="M12,11 L17,4.2 L99,4.2 L104,11 L99,17.8 L17,17.8 Z"
          fill={centerFill}
          stroke={navy}
          strokeWidth="1.1"
        />
        <path
          d="M15,11 L19,6 L97,6 L101,11 L97,16 L19,16 Z"
          fill="none"
          stroke={gold}
          strokeWidth="0.7"
        />
      </svg>
    </div>
  );

  return (
    <>
      {/* Top horizontal tiled border */}
      {showTop && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 z-10 overflow-hidden"
          style={{
            height: `${band}px`,
            left: `${corner - 1}px`,
            right: `${corner - 1}px`,
          }}
        >
          <svg width="100%" height={band} className="block">
            <defs>
              <pattern
                id={horizPatternId}
                patternUnits="userSpaceOnUse"
                width="88"
                height={band}
              >
                <g transform={`scale(1, ${band / 22})`}>
                  {/* Base ivory field & outer/inner navy + gold trim */}
                  <rect x="0" y="0" width="88" height="22" fill={ivory} />
                  <rect x="0" y="0" width="88" height="2" fill={navy} />
                  <rect x="0" y="2" width="88" height="1" fill={gold} />
                  <rect x="0" y="19" width="88" height="1" fill={gold} />
                  <rect x="0" y="20" width="88" height="2" fill={navy} />

                  {/* Pointed Royal Navy Cartouche (0..54) */}
                  <path
                    d="M3,11 L8.5,4 L45.5,4 L51,11 L45.5,18 L8.5,18 Z"
                    fill={navy}
                    stroke={gold}
                    strokeWidth="0.9"
                  />
                  {/* Fine arabesque S-scrollwork inside navy cartouche */}
                  <path
                    d="M11,11 C14,6.5 19,6.5 21.5,11 C24,15.5 29,15.5 31.5,11 C34,6.5 39,6.5 43,11"
                    fill="none"
                    stroke={scrollStroke}
                    strokeWidth="1.05"
                    strokeLinecap="round"
                  />
                  <path
                    d="M11,11 C14,15.5 19,15.5 21.5,11 C24,6.5 29,6.5 31.5,11 C34,15.5 39,15.5 43,11"
                    fill="none"
                    stroke={gold}
                    strokeWidth="0.7"
                    strokeOpacity="0.85"
                    strokeLinecap="round"
                  />
                  <circle cx="27" cy="11" r="1.35" fill={scrollStroke} />
                  <circle cx="15.5" cy="11" r="0.95" fill={gold} />
                  <circle cx="38.5" cy="11" r="0.95" fill={gold} />

                  {/* Twin navy chevrons flanking the crimson rosette block (54..88) */}
                  <path d="M51.5,11 L56.5,4.2 L59,4.2 L54,11 L59,17.8 L56.5,17.8 Z" fill={navy} />
                  <path d="M87.5,11 L82.5,4.2 L80,4.2 L85,11 L80,17.8 L82.5,17.8 Z" fill={navy} />
                  <rect x="59.5" y="4.2" width="20" height="13.6" fill="none" stroke={gold} strokeWidth="0.75" />

                  {/* Crimson 4-petal rosette in ivory segment */}
                  <g transform="translate(69.5, 11)">
                    <path
                      d="M0,-5.2 C1.5,-3.4 1.5,-1.2 0,0 C-1.5,-1.2 -1.5,-3.4 0,-5.2 Z
                         M5.2,0 C3.4,1.5 1.2,1.5 0,0 C1.2,-1.5 3.4,-1.5 5.2,0 Z
                         M0,5.2 C-1.5,3.4 -1.5,1.2 0,0 C1.5,1.2 1.5,3.4 0,5.2 Z
                         M-5.2,0 C-3.4,-1.5 -1.2,-1.5 0,0 C-1.2,1.5 -3.4,1.5 -5.2,0 Z"
                      fill={crimson}
                      stroke={navy}
                      strokeWidth="0.4"
                    />
                    <circle cx="0" cy="0" r="1.3" fill={gold} stroke={scrollStroke} strokeWidth="0.4" />
                  </g>
                </g>
              </pattern>
            </defs>
            <rect width="100%" height={band} fill={`url(#${horizPatternId})`} />
          </svg>
        </div>
      )}

      {/* Bottom horizontal tiled border */}
      {showBottom && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 z-10 overflow-hidden"
          style={{
            height: `${band}px`,
            left: `${corner - 1}px`,
            right: `${corner - 1}px`,
          }}
        >
          <svg width="100%" height={band} className="block">
            <rect width="100%" height={band} fill={`url(#${horizPatternId})`} />
          </svg>
        </div>
      )}

      {/* Right vertical tiled border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 z-10 overflow-hidden"
        style={{
          width: `${band}px`,
          top: showTop ? `${corner - 1}px` : '0px',
          bottom: showBottom ? `${corner - 1}px` : '0px',
        }}
      >
        <svg width={band} height="100%" className="block">
          <defs>
            <pattern
              id={vertPatternId}
              patternUnits="userSpaceOnUse"
              width={band}
              height="88"
            >
              <g transform={`scale(${band / 22}, 1)`}>
                <rect x="0" y="0" width="22" height="88" fill={ivory} />
                <rect x="0" y="0" width="2" height="88" fill={navy} />
                <rect x="2" y="0" width="1" height="88" fill={gold} />
                <rect x="19" y="0" width="1" height="88" fill={gold} />
                <rect x="20" y="0" width="2" height="88" fill={navy} />

                {/* Vertical Royal Navy Cartouche (0..54) */}
                <path
                  d="M11,3 L18,8.5 L18,45.5 L11,51 L4,45.5 L4,8.5 Z"
                  fill={navy}
                  stroke={gold}
                  strokeWidth="0.9"
                />
                <path
                  d="M11,11 C15.5,14 15.5,19 11,21.5 C6.5,24 6.5,29 11,31.5 C15.5,34 15.5,39 11,43"
                  fill="none"
                  stroke={scrollStroke}
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
                <path
                  d="M11,11 C6.5,14 6.5,19 11,21.5 C15.5,24 15.5,29 11,31.5 C6.5,34 6.5,39 11,43"
                  fill="none"
                  stroke={gold}
                  strokeWidth="0.7"
                  strokeOpacity="0.85"
                  strokeLinecap="round"
                />
                <circle cx="11" cy="27" r="1.35" fill={scrollStroke} />
                <circle cx="11" cy="15.5" r="0.95" fill={gold} />
                <circle cx="11" cy="38.5" r="0.95" fill={gold} />

                {/* Twin navy chevrons flanking crimson rosette block */}
                <path d="M11,51.5 L17.8,56.5 L17.8,59 L11,54 L4.2,59 L4.2,56.5 Z" fill={navy} />
                <path d="M11,87.5 L17.8,82.5 L17.8,80 L11,85 L4.2,80 L4.2,82.5 Z" fill={navy} />
                <rect x="4.2" y="59.5" width="13.6" height="20" fill="none" stroke={gold} strokeWidth="0.75" />

                <g transform="translate(11, 69.5)">
                  <path
                    d="M0,-5.2 C1.5,-3.4 1.5,-1.2 0,0 C-1.5,-1.2 -1.5,-3.4 0,-5.2 Z
                       M5.2,0 C3.4,1.5 1.2,1.5 0,0 C1.2,-1.5 3.4,-1.5 5.2,0 Z
                       M0,5.2 C-1.5,3.4 -1.5,1.2 0,0 C1.5,1.2 1.5,3.4 0,5.2 Z
                       M-5.2,0 C-3.4,-1.5 -1.2,-1.5 0,0 C-1.2,1.5 -3.4,1.5 -5.2,0 Z"
                    fill={crimson}
                    stroke={navy}
                    strokeWidth="0.4"
                  />
                  <circle cx="0" cy="0" r="1.3" fill={gold} stroke={scrollStroke} strokeWidth="0.4" />
                </g>
              </g>
            </pattern>
          </defs>
          <rect width={band} height="100%" fill={`url(#${vertPatternId})`} />
        </svg>
      </div>

      {/* Left vertical tiled border */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 z-10 overflow-hidden"
        style={{
          width: `${band}px`,
          top: showTop ? `${corner - 1}px` : '0px',
          bottom: showBottom ? `${corner - 1}px` : '0px',
        }}
      >
        <svg width={band} height="100%" className="block">
          <rect width={band} height="100%" fill={`url(#${vertPatternId})`} />
        </svg>
      </div>

      {/* Four Corner Rosette Blocks + Top/Bottom Center Cartouches */}
      {showTop && (
        <>
          {renderCorner('top-0 right-0')}
          {renderCorner('top-0 left-0')}
          {renderCenterCartouche('top-0')}
        </>
      )}
      {showBottom && (
        <>
          {renderCorner('bottom-0 right-0')}
          {renderCorner('bottom-0 left-0')}
          {renderCenterCartouche('bottom-0')}
        </>
      )}
    </>
  );
};

export type ImageFrameVariant = 'mosaic-border' | 'navy-scroll' | 'classic-vector';

interface ImageMushafFrameProps {
  variant: ImageFrameVariant;
  isDarkTheme?: boolean;
  showTop?: boolean;
  showBottom?: boolean;
  compact?: boolean;
}

const IMAGE_FRAME_SPECS: Record<
  ImageFrameVariant,
  {
    path: string;
    slice: string;
    normalWidth: [number, number, number, number];
    normalInset: [number, number, number, number];
    compactWidth: [number, number, number, number];
    compactInset: [number, number, number, number];
    isMonochrome: boolean;
  }
> = {
  'mosaic-border': {
    path: 'assets/aistudio/______8a275ebd.jpeg',
    slice: '71 63 57 56',
    normalWidth: [46, 41, 37, 36],
    normalInset: [-17, -11, -7, -7],
    compactWidth: [28, 25, 22, 22],
    compactInset: [-10, -7, -4, -4],
    isMonochrome: false,
  },
  'navy-scroll': {
    path: 'assets/aistudio/826269862912754256__2__5ea86916.jpeg',
    slice: '86 77 86 77',
    normalWidth: [53, 48, 53, 48],
    normalInset: [-24, -19, -24, -19],
    compactWidth: [32, 29, 32, 29],
    compactInset: [-15, -12, -15, -12],
    isMonochrome: true,
  },
  'classic-vector': {
    path: 'assets/aistudio/Islamic_Border_Vector_for_Elegant_Wedding_Invitations_0e4fd1e7.jpeg',
    slice: '44 44 44 44',
    normalWidth: [37, 37, 37, 37],
    normalInset: [-10, -10, -10, -10],
    compactWidth: [23, 23, 23, 23],
    compactInset: [-6, -6, -6, -6],
    isMonochrome: true,
  },
};

export const ImageMushafFrame: React.FC<ImageMushafFrameProps> = ({
  variant,
  isDarkTheme = false,
  showTop = true,
  showBottom = true,
  compact = false,
}) => {
  const spec = IMAGE_FRAME_SPECS[variant];
  const [wt, wr, wb, wl] = compact ? spec.compactWidth : spec.normalWidth;
  const [it, ir, ib, il] = compact ? spec.compactInset : spec.normalInset;
  const srcUrl = `${import.meta.env.BASE_URL}${spec.path}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-10"
      style={{
        top: showTop ? `${it}px` : '0px',
        right: `${ir}px`,
        bottom: showBottom ? `${ib}px` : '0px',
        left: `${il}px`,
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderTopWidth: showTop ? `${wt}px` : '0px',
        borderRightWidth: `${wr}px`,
        borderBottomWidth: showBottom ? `${wb}px` : '0px',
        borderLeftWidth: `${wl}px`,
        borderImageSource: `url("${srcUrl}")`,
        borderImageSlice: spec.slice,
        borderImageRepeat: 'round',
        mixBlendMode: isDarkTheme
          ? spec.isMonochrome
            ? 'screen'
            : 'normal'
          : 'multiply',
        filter:
          isDarkTheme && spec.isMonochrome
            ? 'invert(0.92) sepia(0.35) hue-rotate(5deg) saturate(1.4) brightness(1.05)'
            : undefined,
      }}
    />
  );
};

