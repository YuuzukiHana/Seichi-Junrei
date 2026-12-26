import * as React from 'react';

type OrnamentProps = React.SVGProps<SVGSVGElement> & {
  size?: number;
};

const BELLS = [
  [153, 26, -19, 0.67],
  [138, 44, -13, 0.76],
  [124, 65, -8, 0.86],
  [115, 88, -4, 0.94],
  [109, 113, 4, 1],
  [107, 139, 8, 1.06],
  [109, 168, 13, 1.12],
] as const;

export function SuzuranSprigSvg({
  size,
  width,
  height,
  ...props
}: OrnamentProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 184 272"
      width={width ?? size ?? 184}
      height={height ?? (size === undefined ? 272 : size * 272 / 184)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <g strokeWidth="1.15">
        <path
          d="M94 252C60 225 27 176 18 122C14 100 16 81 10 62C38 84 66 123 75 164C83 198 81 224 94 252Z"
          fill="currentColor"
          fillOpacity=".075"
        />
        <path
          d="M96 250C102 220 120 195 140 169C156 148 167 128 173 105C180 137 169 185 143 217C128 234 111 244 96 250Z"
          fill="currentColor"
          fillOpacity=".105"
        />
        <path d="M12 66C34 119 40 179 91 246M172 109C161 161 132 216 96 250" />
        <g strokeWidth=".64" opacity=".7">
          <path d="M23 91Q35 118 45 151M27 98C44 120 53 153 59 177M24 122Q29 160 54 198M37 126C49 159 64 198 78 221M42 111C62 144 72 184 78 215" />
          <path d="M169 129Q150 173 139 191M165 151Q155 188 127 222M152 166Q129 197 112 226M165 171Q155 205 126 230M159 189Q147 215 119 235" />
        </g>
        <path d="M91 262C90 225 70 164 77 112C83 63 103 30 139 15" strokeWidth="1.85" />
        <path d="M95 264C92 230 73 166 80 114C86 71 104 33 140 16" strokeWidth=".65" opacity=".67" />
        <path d="M137 16C147 9 154 14 153 26M116 30C129 23 138 29 138 44M101 48C114 38 125 48 124 65M89 69C104 58 117 70 115 88M82 91C96 80 111 94 109 113M77 117C93 104 107 120 107 139M77 143C95 132 106 148 109 168" />
        <path d="M137 16Q144 8 150 10M116 30Q124 25 128 25M101 48Q106 43 111 43M89 69Q94 64 100 64M82 91Q89 86 95 87M77 117Q84 111 90 112M77 143Q85 138 90 139" strokeWidth=".58" />
      </g>
      {BELLS.map(([x, y, rotation, scale], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}>
          <path
            d="M0 0C-6.7-.2-10.1 4.6-10.5 10.4C-10.9 15-12.4 17.5-14 19.2C-11.8 21.8-8.4 21.8-6.6 19.3C-6 23-2.3 24.1.1 20.7C2.5 24 6 22.9 6.8 19.3C9 21.8 12.2 21.6 14 19.2C11.5 16.8 10.7 14.5 10.4 10.5C10 4.5 6.5.2 0 0Z"
            fill="var(--suzuran-petal, #fffef5)"
            strokeWidth="1.18"
          />
          <path
            d="M-6.5 2.1C-10.5 8.5-5.8 14.4-10.1 18.7C-7 18-5.5 15.9-5.4 11.2C-5.4 7.5-4.7 4-2.1 1Z"
            fill="currentColor"
            fillOpacity=".11"
            stroke="none"
          />
          <path d="M-13.6 19.1Q-10.1 15.4-6.5 19.1Q-3.8 16.5.1 20.4Q3.5 16.7 6.8 19.1Q10.4 15.6 13.8 19.1" strokeWidth=".75" />
          <path d="M1.7 2.9C6.4 4.4 7 10.3 7.2 13.4M-1.3 3.5Q-4 7-3.6 13.1M-3.3 20.2L-3.1 23.3M3 20.5L3.3 23.8" strokeWidth=".62" opacity=".82" />
          <path d="M-3.7 1.1Q-2.5-1.5 0-.1Q2.3-1.8 4.1 1.2" strokeWidth="1" />
          <g fill="currentColor" stroke="none">
            <ellipse cx="-3" cy="23.5" rx=".7" ry="1.2" />
            <ellipse cx="3.4" cy="24" rx=".7" ry="1.2" />
          </g>
        </g>
      ))}
      <g strokeWidth=".75" opacity=".75">
        <path d="M87 243Q94 240 101 242M88 248Q94 245 99 247M90 253Q94 250 98 252" />
        <path d="M98 245Q114 243 118 250Q110 250 98 245ZM89 247Q72 239 68 245Q76 249 89 247Z" />
        <path d="M96 248Q111 252 117 262M91 248Q82 253 76 260" />
      </g>
    </svg>
  );
}

export function WaveSeigaihaDivider({
  size,
  width = '100%',
  height,
  ...props
}: OrnamentProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const patternId = `seigaiha-${uid}`;
  const waveId = `${patternId}-wave`;
  const clipId = `${patternId}-clip`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height ?? size ?? 32}
      fill="none"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M0 0H40V10A20 20 0 0 0 20 30A20 20 0 0 0 0 10Z" />
        </clipPath>
        <g id={waveId} clipPath={`url(#${clipId})`}>
          {[19.5, 15.6, 11.7, 7.8, 3.9].map((radius) => (
            <path
              key={radius}
              d={`M${20 - radius} 20a${radius} ${radius} 0 0 1 ${2 * radius} 0`}
              stroke="currentColor"
              strokeWidth=".72"
            />
          ))}
        </g>
        <pattern id={patternId} width="40" height="20" patternUnits="userSpaceOnUse">
          <use href={`#${waveId}`} />
          <use href={`#${waveId}`} x="-20" y="-10" />
          <use href={`#${waveId}`} x="20" y="-10" />
          <use href={`#${waveId}`} x="-20" y="10" />
          <use href={`#${waveId}`} x="20" y="10" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

type CornerProps = OrnamentProps & {
  corner?: 'tl' | 'tr' | 'br' | 'bl';
};

export function EditorialFrameCorner({
  corner = 'tl',
  size = 62,
  width,
  height,
  ...props
}: CornerProps) {
  const rotations = { tl: 0, tr: 90, br: 180, bl: 270 };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={width ?? size}
      height={height ?? size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <g transform={`rotate(${rotations[corner]} 32 32)`}>
        <path d="M4 49V4H49L4 49Z" fill="currentColor" fillOpacity=".055" stroke="none" />
        <path d="M4 60V4H60" strokeWidth=".9" />
        <path d="M9 43V9H43M15 32V15H32" strokeWidth=".55" opacity=".69" />
        <path d="M4 42L42 4M4 47L47 4" strokeWidth=".55" opacity=".5" />
        <path d="M4 52H10M52 4V10M1 15H7M15 1V7" strokeWidth=".7" />
        <path d="M17 17Q25 22 29 14Q28 23 35 26Q26 25 23 33Q24 24 17 17Z" fill="currentColor" fillOpacity=".2" strokeWidth=".8" />
        <circle cx="26" cy="23" r="1.15" fill="currentColor" stroke="none" />
        <circle cx="4" cy="4" r="1.7" fill="currentColor" stroke="none" />
        <path d="M9 56H17M13 52V60M56 9V17M52 13H60" strokeWidth=".65" />
      </g>
    </svg>
  );
}
