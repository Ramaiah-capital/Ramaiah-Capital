/**
 * Shared permission/role definitions for the admin panel.
 * Kept in its own module so both the data layer and the auth service can use
 * them without creating a circular import.
 */

export const PERMISSIONS = {
  DASHBOARD: 'dashboard',
  COMPANY_INFO: 'company_info',
  HERO_SECTION: 'hero_section',
  QUICK_ACTIONS: 'quick_actions',
  ABOUT_SECTION: 'about_section',
  ABOUT_PAGE: 'about_page',
  WHY_CHOOSE: 'why_choose',
  HOW_IT_WORKS: 'how_it_works',
  CTA_BANNER: 'cta_banner',
  LOAN_PRODUCTS: 'loan_products',
  POLICIES: 'policies',
  TESTIMONIALS: 'testimonials',
  LOAN_APPLICATIONS: 'loan_applications',
  CONTACTS: 'contacts',
  COMPLAINTS: 'complaints',
  FAQ: 'faq',
  CAREERS: 'careers',
  NAVBAR: 'navbar',
  BRANCHES: 'branches',
  FOOTER: 'footer',
  IMAGES: 'images',
  EMAIL_NOTIFICATIONS: 'email_notifications',
  ACCOUNT_MANAGEMENT: 'account_management',
};

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  HR: 'hr',
  CONTENT_MANAGER: 'content_manager',
  LOAN_OFFICER: 'loan_officer',
};

export const DEFAULT_ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
  [ROLES.HR]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.CAREERS,
    PERMISSIONS.LOAN_APPLICATIONS,
  ],
  [ROLES.CONTENT_MANAGER]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.COMPANY_INFO,
    PERMISSIONS.HERO_SECTION,
    PERMISSIONS.QUICK_ACTIONS,
    PERMISSIONS.ABOUT_SECTION,
    PERMISSIONS.ABOUT_PAGE,
    PERMISSIONS.WHY_CHOOSE,
    PERMISSIONS.HOW_IT_WORKS,
    PERMISSIONS.CTA_BANNER,
    PERMISSIONS.FAQ,
    PERMISSIONS.NAVBAR,
    PERMISSIONS.BRANCHES,
    PERMISSIONS.FOOTER,
    PERMISSIONS.IMAGES,
  ],
  [ROLES.LOAN_OFFICER]: [
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.LOAN_PRODUCTS,
    PERMISSIONS.LOAN_APPLICATIONS,
    PERMISSIONS.TESTIMONIALS,
  ],
};
