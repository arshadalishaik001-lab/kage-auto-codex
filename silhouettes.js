/**
 * KAGE // AUTO — Architectural Blueprint SVG Silhouettes
 * Renders crisp, bespoke side-profile silhouettes for every vehicle body style
 * so zero cards ever appear blank or broken — even completely offline.
 */

(function () {
  const PATHS = {
    hypercar: `
      <path d="M22 108 L40 100 C58 90 88 82 128 78 L168 62 C196 52 246 50 282 58 L338 78 C362 84 374 92 380 102 L380 112 L348 112 A24 24 0 0 0 300 112 L124 112 A24 24 0 0 0 76 112 L22 112 Z" />
      <path d="M142 75 L178 60 C206 53 242 54 270 62 L292 75 Z" opacity="0.35" />
      <path d="M352 80 L372 68 L382 68 L374 82" />
    `,
    supercar: `
      <path d="M24 108 L44 96 C66 86 98 80 134 78 L174 60 C204 51 244 52 276 62 L322 79 C352 83 370 91 378 103 L378 112 L346 112 A24 24 0 0 0 298 112 L126 112 A24 24 0 0 0 78 112 L24 112 Z" />
      <path d="M148 76 L182 62 C210 56 240 57 268 66 L284 77 Z" opacity="0.35" />
    `,
    coupe: `
      <path d="M28 108 L42 92 C58 82 94 78 128 77 L170 55 C208 46 254 48 292 64 L328 77 C354 81 368 89 374 102 L374 112 L342 112 A24 24 0 0 0 294 112 L126 112 A24 24 0 0 0 78 112 L28 112 Z" />
      <path d="M144 74 L178 57 C212 50 248 52 280 65 L296 75 Z" opacity="0.35" />
    `,
    sedan: `
      <path d="M24 108 L34 90 C44 80 78 76 114 75 L154 50 C192 43 246 43 288 52 L328 74 C354 78 368 86 374 99 L374 112 L342 112 A23 23 0 0 0 296 112 L124 112 A23 23 0 0 0 78 112 L24 112 Z" />
      <path d="M134 73 L162 53 C196 47 242 47 278 55 L306 73 Z" opacity="0.35" />
      <line x1="216" y1="47" x2="216" y2="73" opacity="0.5" />
    `,
    wagon: `
      <path d="M24 108 L34 90 C44 80 76 76 112 75 L150 50 C198 44 268 44 334 50 L358 76 C368 82 374 91 374 101 L374 112 L342 112 A23 23 0 0 0 296 112 L124 112 A23 23 0 0 0 78 112 L24 112 Z" />
      <path d="M132 73 L158 53 C202 48 266 48 326 53 L342 73 Z" opacity="0.35" />
      <line x1="220" y1="48" x2="220" y2="73" opacity="0.5" />
    `,
    hatch: `
      <path d="M40 108 L50 88 C62 78 96 74 128 74 L166 49 C206 43 262 43 310 52 L338 78 L346 98 L346 112 L316 112 A22 22 0 0 0 272 112 L134 112 A22 22 0 0 0 90 112 L40 112 Z" />
      <path d="M148 72 L174 52 C208 47 256 47 298 55 L322 72 Z" opacity="0.35" />
    `,
    suv: `
      <path d="M28 106 L34 78 C42 66 74 62 112 62 L144 34 C192 29 278 29 336 36 L354 64 L366 80 L366 106 L338 106 A26 26 0 0 0 286 106 L128 106 A26 26 0 0 0 76 106 L28 106 Z" />
      <path d="M128 60 L152 38 C196 34 274 34 328 40 L344 60 Z" opacity="0.35" />
      <line x1="224" y1="34" x2="224" y2="60" opacity="0.5" />
    `,
    pickup: `
      <path d="M16 106 L22 78 C30 66 64 62 104 62 L134 34 C166 30 202 30 232 34 L240 62 L378 62 L382 106 L346 106 A26 26 0 0 0 294 106 L126 106 A26 26 0 0 0 74 106 L16 106 Z" />
      <path d="M118 60 L142 38 C168 35 198 35 224 38 L230 60 Z" opacity="0.35" />
    `
  };

  window.renderCarSilhouette = function (bodyStyle, accent = "#e0231c", className = "silhouette-svg") {
    const key = PATHS[bodyStyle] ? bodyStyle : "coupe";
    const isTall = key === "suv" || key === "pickup";
    const wCx1 = key === "hatch" ? 112 : 102;
    const wCx2 = key === "hatch" ? 294 : key === "supercar" || key === "hypercar" ? 324 : 318;
    const wCy = isTall ? 106 : 112;
    const wR = isTall ? 20 : 18;

    return `
      <svg class="${className}" viewBox="0 0 400 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="bg-${key}-${accent.replace('#','')}" x1="0" y1="0" x2="400" y2="140" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${accent}" stop-opacity="0.35"/>
            <stop offset="55%" stop-color="#f4f1ec" stop-opacity="0.06"/>
            <stop offset="100%" stop-color="#050507" stop-opacity="0.2"/>
          </linearGradient>
        </defs>
        <line x1="12" y1="${wCy + wR + 2}" x2="388" y2="${wCy + wR + 2}" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
        <line x1="12" y1="24" x2="88" y2="24" stroke="${accent}" stroke-opacity="0.4" stroke-width="1"/>
        <g stroke="#f4f1ec" stroke-opacity="0.72" stroke-width="1.6" stroke-linejoin="round" fill="url(#bg-${key}-${accent.replace('#','')})">
          ${PATHS[key]}
        </g>
        <circle cx="${wCx1}" cy="${wCy}" r="${wR}" fill="#0a0a0e" stroke="#f4f1ec" stroke-opacity="0.78" stroke-width="1.5"/>
        <circle cx="${wCx1}" cy="${wCy}" r="${wR * 0.45}" fill="none" stroke="${accent}" stroke-width="1.4"/>
        <circle cx="${wCx2}" cy="${wCy}" r="${wR}" fill="#0a0a0e" stroke="#f4f1ec" stroke-opacity="0.78" stroke-width="1.5"/>
        <circle cx="${wCx2}" cy="${wCy}" r="${wR * 0.45}" fill="none" stroke="${accent}" stroke-width="1.4"/>
      </svg>
    `;
  };
})();
