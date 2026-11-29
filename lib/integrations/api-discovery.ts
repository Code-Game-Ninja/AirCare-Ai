import { validateSafeExternalUrl } from '@/lib/security/ssrf';
import { DiscoveredAPICandidate } from '@/types';

/**
 * Curated catalog of verified environmental API directories and official government feeds
 * used by the Dynamic API Discovery engine when a specialized capability is requested.
 */
const VERIFIED_API_DIRECTORY_CATALOG: Omit<DiscoveredAPICandidate, 'status' | 'discoveredAt' | 'ssrfVerified'>[] = [
  {
    id: 'nasa-firms-crop-residue',
    name: 'NASA FIRMS Thermal Anomaly & Stubble Burning Feed',
    provider: 'NASA Earthdata (MODIS / VIIRS)',
    endpointDomain: 'firms.modaps.eosdis.nasa.gov',
    docsUrl: 'https://firms.modaps.eosdis.nasa.gov/api/',
    missingRequirementFilled: 'Upwind agricultural fire & winter smog plume trajectory detection across North India',
    authType: 'API Key Header',
    pricingAndLimits: 'Free for research & public-interest environmental tools (5,000 transactions / 10 min)',
    licenseType: 'NASA Open Data Policy (Public Domain)',
    trustEvaluation: 'Tier-1 satellite remote sensing authority; HTTPS enforced; strict JSON/CSV schema.',
  },
  {
    id: 'cpcb-caaqms-rss-bridge',
    name: 'CPCB Sameer National AQI Hourly Bulletin Feed',
    provider: 'Central Pollution Control Board (MoEFCC, Govt. of India)',
    endpointDomain: 'app.cpcbccr.com',
    docsUrl: 'https://cpcb.nic.in/National-Air-Quality-Index/',
    missingRequirementFilled: 'Authoritative Indian 24-hour CPCB station bulletins across 280+ Indian cities',
    authType: 'None',
    pricingAndLimits: 'Public government environmental bulletin; rate-limited to 30 requests/min',
    licenseType: 'Government Open Data License - India (GODL)',
    trustEvaluation: 'Official statutory pollution regulator in India; requires caching to respect government server limits.',
  },
  {
    id: 'openaq-v3-microsensors',
    name: 'OpenAQ v3 Hyperlocal Low-Cost Sensor Network',
    provider: 'OpenAQ Non-Profit Environmental Archive',
    endpointDomain: 'api.openaq.org',
    docsUrl: 'https://docs.openaq.org/',
    missingRequirementFilled: 'Neighborhood-level PM2.5 sensor density where official CAAQMS stations are >15 km away',
    authType: 'API Key Header',
    pricingAndLimits: 'Free open-source environmental tier (60 requests/min, 2,000 requests/hour)',
    licenseType: 'CC BY 4.0 / Open Data Commons',
    trustEvaluation: 'Trusted global non-profit aggregator; requires X-API-Key header configured on server.',
  },
];

/**
 * Evaluates a missing environmental data requirement, searches the trusted API catalog,
 * runs SSRF & domain security validation, and returns candidates for Administrator approval.
 * Never executes arbitrary untrusted URLs or exposes secrets.
 */
export function discoverEnvironmentalAPIsForRequirement(
  missingRequirementQuery: string
): DiscoveredAPICandidate[] {
  const q = missingRequirementQuery.toLowerCase();

  return VERIFIED_API_DIRECTORY_CATALOG.filter((item) => {
    if (!q || q === 'all') return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.missingRequirementFilled.toLowerCase().includes(q) ||
      item.provider.toLowerCase().includes(q)
    );
  }).map((item) => {
    const ssrfCheck = validateSafeExternalUrl(`https://${item.endpointDomain}/`, true);
    return {
      ...item,
      ssrfVerified: ssrfCheck.allowed,
      status: 'pending_admin_approval',
      discoveredAt: new Date().toISOString(),
    };
  });
}
