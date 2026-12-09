import privacyPolicyText from "./privacy-policy.txt?raw";
import fairPracticesText from "./fair-practices-code.txt?raw";
import interestRateText from "./interest-rate-policy.txt?raw";
import whistleBlowerText from "./whistle-blower-policy.txt?raw";
import antiHarassmentText from "./anti-harassment-policy.txt?raw";
import { getPolicies } from '../services/contentService';

const defaultPolicies = [
  {
    slug: "privacy-policy",
    label: "Privacy Policies",
    title: "Privacy Policy",
    summary: "How customer information is collected, used and protected.",
    content: privacyPolicyText,
  },
  {
    slug: "fair-practices-code",
    label: "Fair Practices Code",
    title: "Fair Practices Code",
    summary: "Our commitment to fair, transparent and responsible lending practices.",
    content: fairPracticesText,
  },
  {
    slug: "interest-rate-policy",
    label: "Interest Rate Policy",
    title: "Interest Rate Policy",
    summary: "The approach used to determine interest rates and applicable charges.",
    content: interestRateText,
  },
  {
    slug: "whistle-blower-policy",
    label: "Whistle-Blower Policy",
    title: "Whistle-Blower Policy",
    summary: "A channel for reporting unethical conduct and irregularities in confidence.",
    content: whistleBlowerText,
    noBoldHeadings: true,
  },
  {
    slug: "anti-harassment-policy",
    label: "Anti-Harassment Policy",
    title: "Anti-Harassment Policy",
    summary: "Our zero-tolerance approach to harassment at the workplace.",
    content: antiHarassmentText,
    noBoldHeadings: true,
  },
];

// Get policies - merge custom policies with defaults
const getStoredPolicies = () => {
  const customPolicies = getPolicies();
  
  // If there are custom policies, return them PLUS the defaults
  // This way, admin-added policies appear alongside the hardcoded ones
  if (customPolicies && customPolicies.length > 0) {
    // Merge: remove duplicates based on slug
    const allPolicies = [...customPolicies];
    const customSlugs = new Set(customPolicies.map(p => p.slug));
    
    // Add default policies that aren't overridden
    defaultPolicies.forEach(defaultPolicy => {
      if (!customSlugs.has(defaultPolicy.slug)) {
        allPolicies.push(defaultPolicy);
      }
    });
    
    return allPolicies;
  }
  
  return defaultPolicies;
};

// Export as a function so it can be called dynamically
export const getPolicyDetails = getStoredPolicies;

// For backwards compatibility, also export the initial value
export const policyDetails = getStoredPolicies();
