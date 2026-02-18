/**
 * Navigation Model — Clarity Layer
 *
 * Groups existing navigation items under 3 journey pillars.
 * No route changes. Pure data and helper functions.
 */

/**
 * The three journey pillars that organize all navigation items.
 * @type {Array<{
 *   id: string,
 *   label: string,
 *   description: string,
 *   items: Array<{label: string, route: string, app: string, icon: string}>
 * }>}
 */
export const JOURNEY_PILLARS = [
  {
    id: 'discover',
    label: 'Discover',
    description: 'Understand where you stand',
    items: [
      { label: 'Resume Check', route: '/evaluate', app: 'resume', icon: 'FileText' },
      { label: 'Skill Assessment', route: '/skills', app: 'skill', icon: 'Zap' },
      { label: 'Gap Analysis', route: '/results', app: 'skill', icon: 'Search' },
    ],
  },
  {
    id: 'build',
    label: 'Build',
    description: 'Close your gaps',
    items: [
      { label: 'Career Profile', route: '/profile', app: 'career', icon: 'UserCircle' },
      { label: 'Learning Roadmap', route: '/roadmap', app: 'career', icon: 'Map' },
      { label: 'Progress', route: '/progress', app: 'career', icon: 'TrendingUp' },
    ],
  },
  {
    id: 'launch',
    label: 'Launch',
    description: 'Get job ready',
    items: [
      { label: 'Readiness Score', route: '/readiness', app: 'career', icon: 'ShieldCheck' },
      { label: 'Evaluation History', route: '/history', app: 'resume', icon: 'History' },
    ],
  },
];

/**
 * Get the journey pillar that contains a given route.
 *
 * @param {string} pathname - The current route pathname (e.g., "/roadmap")
 * @returns {{id: string, label: string, description: string, items: Array} | null}
 */
export function getPillarForRoute(pathname) {
  if (!pathname) return null;

  for (const pillar of JOURNEY_PILLARS) {
    if (pillar.items.some((item) => pathname.startsWith(item.route))) {
      return pillar;
    }
  }
  return null;
}

/**
 * Get navigation items split into internal (same app) and external (cross-app) groups.
 *
 * @param {string} appName - The current app identifier ('career' | 'skill' | 'resume')
 * @returns {{
 *   internal: Array<{label: string, route: string, app: string, icon: string, pillar: string}>,
 *   external: Array<{label: string, route: string, app: string, icon: string, pillar: string}>
 * }}
 */
export function getAppNavItems(appName) {
  const internal = [];
  const external = [];

  if (!appName) return { internal, external };

  for (const pillar of JOURNEY_PILLARS) {
    for (const item of pillar.items) {
      if (item.app === appName) {
        internal.push({ ...item, pillar: pillar.label });
      } else {
        external.push({ ...item, pillar: pillar.label });
      }
    }
  }

  return { internal, external };
}
