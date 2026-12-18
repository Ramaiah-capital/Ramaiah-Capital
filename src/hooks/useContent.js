import { useState, useEffect, useRef } from 'react';
import {
  getCompanyInfo, getGrievanceRedressal, getHero, getQuickActions, getAboutSection, getAboutPage,
  getWhyChoose, getHowItWorks, getCtaBanner, getActiveLoanProducts, getFaq,
  getCareersPage, getNavbar, getFooter, getImages, getTopManagement, getBoardOfDirectors,
} from '../services/contentService';

const snapshot = () => {
  const activeProducts = getActiveLoanProducts();
  const groupedSlugs = new Set(
    activeProducts
      .filter((p) => p.isMaster)
      .flatMap((p) => p.childSlugs || [])
  );

  return {
    companyInfo: getCompanyInfo(),
    grievanceRedressal: getGrievanceRedressal(),
    hero: getHero(),
    quickActions: getQuickActions(),
    aboutSection: getAboutSection(),
    aboutPage: getAboutPage(),
    whyChoose: getWhyChoose(),
    howItWorks: getHowItWorks(),
    ctaBanner: getCtaBanner(),
    loanProducts: activeProducts,
    // Masters and standalone loans are shown in listings. Loans grouped inside
    // a master only appear on that master's detail page.
    topLevelProducts: activeProducts.filter((p) => !groupedSlugs.has(p.slug)),
    faq: getFaq(),
    careersPage: getCareersPage(),
    navbar: getNavbar(),
    footer: getFooter(),
    images: getImages(),
    topManagement: getTopManagement(),
    boardOfDirectors: getBoardOfDirectors(),
  };
};

export const useContent = () => {
  const [state, setState] = useState(snapshot);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    const refresh = () => setState(snapshot());

    window.addEventListener('contentUpdated', refresh);
    window.addEventListener('storage', refresh);

    const id = setInterval(() => {
      const next = snapshot();
      if (JSON.stringify(next) !== JSON.stringify(ref.current)) {
        setState(next);
      }
    }, 2000);

    return () => {
      window.removeEventListener('contentUpdated', refresh);
      window.removeEventListener('storage', refresh);
      clearInterval(id);
    };
  }, []);

  return state;
};
