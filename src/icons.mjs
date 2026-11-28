// Small inline icon set (24×24 strokes).
const P = {
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
  plane: '<path d="M10.5 21 13 13.5l5.5 5 1.5-1.5-4-7L21 6.5c1-1 1-2.5 0-3.5s-2.5-1-3.5 0L13 7.5 6 3.5 4.5 5l5 5.5L2 13l1.5 1.5L8 14l2 2-.5 4.5z"/>',
};
export const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
