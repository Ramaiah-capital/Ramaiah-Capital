import { getCompanyInfo, getWhyChoose, getHowItWorks } from '../services/contentService';

// Export functions that get live data from the Supabase-backed cache
export const companyInfo = getCompanyInfo();
export const whyChoose = getWhyChoose();
export const howItWorks = getHowItWorks();
