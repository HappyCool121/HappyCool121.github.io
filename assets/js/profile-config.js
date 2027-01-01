/**
 * Centralized public identity, live showcase URLs, and configurable social links.
 * Fill in xUrl, linkedinUrl, or email to automatically surface those links in
 * the closing colophon with zero code changes. Empty fields are omitted cleanly.
 */
export const PROFILE_CONFIG = Object.freeze({
  name: 'imari',
  handle: '@happycool121',
  siteUrl: 'https://happycool121.github.io/',

  liveLinks: Object.freeze({
    github: 'https://github.com/HappyCool121',
    huggingface: 'https://huggingface.co/HappyCool121',
    slarp: 'https://slarp.adrouter.co',
    flutedGlass: 'https://happycool121.github.io/Fluted-Glass-Shader-Showcase/',
  }),

  // Populate any non-empty string below to auto-render social links in the colophon.
  social: Object.freeze({
    xUrl: '',
    huggingfaceUrl: 'https://huggingface.co/HappyCool121',
    linkedinUrl: 'https://www.linkedin.com/in/ahmadzuh001/',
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
      label: 'x',
      href: social.xUrl.trim(),
      external: true,
    });
  }
  if (social?.huggingfaceUrl && social.huggingfaceUrl.trim()) {
    links.push({
      id: 'huggingface',
      label: 'huggingface',
      href: social.huggingfaceUrl.trim(),
      external: true,
    });
  }
  if (social?.linkedinUrl && social.linkedinUrl.trim()) {
    links.push({
      id: 'linkedin',
      label: 'linkedin',
      href: social.linkedinUrl.trim(),
      external: true,
    });
  }
  if (social?.email && social.email.trim()) {
    const raw = social.email.trim();
    const href = raw.startsWith('mailto:') ? raw : `mailto:${raw}`;
    links.push({
      id: 'email',
      label: 'email',
      href,
      external: false,
    });
  }
  return links;
}
