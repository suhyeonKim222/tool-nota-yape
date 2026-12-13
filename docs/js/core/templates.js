export const TEMPLATES = Object.freeze({
  clasico: Object.freeze({
    id: 'clasico',
    name: 'Clásico Bodega',
    tier: 'free',
    palette: Object.freeze({
      background: '#FFFFFF', text: '#171717', muted: '#525252',
      accent: '#262626', accentText: '#FFFFFF', border: '#404040',
      paymentBackground: '#F3F4F6', yape: '#742284', plin: '#00B8B0',
    }),
    headerStyle: 'thermal',
    badgeText: 'Yape / Plin',
    borderStyle: 'square',
  }),
  moderno: Object.freeze({
    id: 'moderno',
    name: 'Moderno WhatsApp',
    tier: 'free',
    palette: Object.freeze({
      background: '#FFFFFF', text: '#21182B', muted: '#574A62',
      accent: '#742284', accentText: '#FFFFFF', border: '#DDD3E3',
      paymentBackground: '#FAF4FC', yape: '#742284', plin: '#00B8B0',
    }),
    headerStyle: 'accent-band',
    badgeText: 'Yape / Plin',
    borderStyle: 'rounded',
  }),
  'boutique-rosa': Object.freeze({
    id: 'boutique-rosa',
    name: 'Boutique Rosa',
    tier: 'pro',
    previewOnly: true,
    palette: Object.freeze({
      background: '#FFF8FA', text: '#391F2C', muted: '#694655',
      accent: '#9E305F', accentText: '#FFFFFF', border: '#E5BECF',
      paymentBackground: '#FBEAF1', yape: '#742284', plin: '#00B8B0',
    }),
    headerStyle: 'accent-band',
    badgeText: 'Vista previa Pro',
    borderStyle: 'rounded',
  }),
  'gourmet-oscuro': Object.freeze({
    id: 'gourmet-oscuro',
    name: 'Gourmet Oscuro',
    tier: 'pro',
    previewOnly: true,
    palette: Object.freeze({
      background: '#211D1A', text: '#FAF3E9', muted: '#CFC0AF',
      accent: '#E7BE7A', accentText: '#211D1A', border: '#756452',
      paymentBackground: '#F7EFE3', yape: '#742284', plin: '#00B8B0',
    }),
    headerStyle: 'accent-band',
    badgeText: 'Vista previa Pro',
    borderStyle: 'square',
  }),
});

/** Check the provisional offline key format and checksum. Purchase verification requires issuer authentication. */
export function validateLocalLicenseKey(key) {
  if (typeof key !== 'string') return false;

  const match = /^(NY-PRO-V1-[A-F0-9]{8})-([A-F0-9]{8})$/.exec(key.trim().toUpperCase());
  if (!match) return false;

  const [, payload, checksum] = match;
  // FNV-1a over the ASCII prefix, version, and serial detects entry errors.
  let hash = 0x811c9dc5;
  for (const character of payload) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0').toUpperCase() === checksum;
}
