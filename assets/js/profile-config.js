/**
 * Centralized public identity, live showcase URLs, and configurable social links.
 * Fill in xUrl, linkedinUrl, or email to automatically surface those links in
 * the header and footer with zero code changes. Empty fields are omitted cleanly.
 */
export const PROFILE_CONFIG = Object.freeze({
  name: 'Imari',
  handle: '@HappyCool121',
  tagline: 'Computer graphics & real-time shaders, spatial AI canvases, mobile products, and agentic systems engineering.',
  siteUrl: 'https://happycool121.github.io/',

  liveLinks: Object.freeze({
    github: 'https://github.com/HappyCool121',
    slarp: 'https://slarp.adrouter.co',
    canvas: 'https://canvas.adrouter.co',
    flutedGlass: 'https://happycool121.github.io/Fluted-Glass-Shader-Showcase/',
    mh1201: 'https://happycool121.github.io/mh1201-textbook/',
  }),

  // Populate any non-empty string below to auto-render social pills in header & footer.
  social: Object.freeze({
    xUrl: '',
    linkedinUrl: '',
    email: '',
  }),
});

/**
 * Return only configured, non-empty social link descriptors.
 * Guarantees zero dead "#" links anywhere in the rendered page.
 */
export function getActiveSocialLinks(config = PROFILE_CONFIG) {
  const links = [];
  const { social } = config;
  if (social?.xUrl && social.xUrl.trim()) {
    links.push({
      id: 'x',
      label: 'X',
      href: social.xUrl.trim(),
      external: true,
    });
  }
  if (social?.linkedinUrl && social.linkedinUrl.trim()) {
    links.push({
      id: 'linkedin',
      label: 'LinkedIn',
      href: social.linkedinUrl.trim(),
      external: true,
    });
  }
  if (social?.email && social.email.trim()) {
    const raw = social.email.trim();
    const href = raw.startsWith('mailto:') ? raw : `mailto:${raw}`;
    links.push({
      id: 'email',
      label: 'Email',
      href,
      external: false,
    });
  }
  return links;
}
