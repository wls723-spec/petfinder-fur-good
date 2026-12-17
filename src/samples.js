/**
 * Safe, offline-ready demo pet presets (inline SVG illustrations, zero copyright issues).
 */

function makeSvgAvatar(bg, emoji, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224" viewBox="0 0 224 224">
    <rect width="224" height="224" rx="24" fill="${bg}"/>
    <circle cx="112" cy="96" r="56" fill="#ffffff" fill-opacity="0.55"/>
    <text x="112" y="114" font-size="64" text-anchor="middle">${emoji}</text>
    <text x="112" y="186" font-family="sans-serif" font-size="18" font-weight="700" fill="#1f2421" text-anchor="middle">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const DEMO_PETS = [
  {
    id: 'koko-dog',
    name: 'Koko',
    species: 'Dog',
    ageMonths: 36,
    vaccinated: true,
    dewormed: true,
    sterilized: true,
    feeRM: 0,
    story: 'Gentle 3-year-old Malaysian kampung dog rescued near Klang. Loves morning walks and calmly sits for treats.',
    avatarUrl: makeSvgAvatar('#f4d8b8', '🐕', 'Koko (3y)'),
    // Synthetic visual stats used when SVG preset is selected without file upload
    presetStats: { brightness: 0.62, contrast: 0.24, sharpness: 0.58, centerRatio: 1.15 }
  },
  {
    id: 'milo-cat',
    name: 'Milo',
    species: 'Cat',
    ageMonths: 5,
    vaccinated: true,
    dewormed: true,
    sterilized: false,
    feeRM: 50,
    story: 'Playful tabby kitten found behind a Penang cafe. Curious, litter-trained, and ready for a quiet indoor home.',
    avatarUrl: makeSvgAvatar('#d7ebe6', '🐈', 'Milo (5m)'),
    presetStats: { brightness: 0.71, contrast: 0.28, sharpness: 0.67, centerRatio: 1.22 }
  },
  {
    id: 'bobby-senior',
    name: 'Uncle Bobby',
    species: 'Dog',
    ageMonths: 96,
    vaccinated: true,
    dewormed: true,
    sterilized: true,
    feeRM: 0,
    story: '8-year-old senior boy with mild arthritis. Needs soft food and a warm mat while waiting for a forever family.',
    avatarUrl: makeSvgAvatar('#e4dff5', '🐶', 'Bobby (8y)'),
    presetStats: { brightness: 0.41, contrast: 0.14, sharpness: 0.35, centerRatio: 0.94 }
  }
];
