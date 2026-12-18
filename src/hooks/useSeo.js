import { useEffect, useState } from "react";
import { getSeoMetaTags } from "../services/contentService";

const DEFAULT_IMAGE = "/images/hero-image-1.jpg";
const SITE_NAME = "Ramaiah Capital";

function setMetaTag(attrName, attrValue, content) {
  if (!content) return;
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function toAbsoluteUrl(urlOrPath) {
  if (!urlOrPath || typeof window === "undefined") return "";
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  if (urlOrPath.startsWith("data:") || urlOrPath.startsWith("blob:")) return "";
  return `${window.location.origin}${urlOrPath.startsWith("/") ? "" : "/"}${urlOrPath}`;
}

function getCurrentRoutePath() {
  if (typeof window === "undefined") return "/";
  const hash = window.location.hash || "";
  if (hash.startsWith("#/")) {
    return hash.slice(1).split("?")[0] || "/";
  }
  return window.location.pathname || "/";
}

export default function useSeo(title, description, options = {}) {
  const { image, type = "website", keywords, noIndex = false, jsonLd } = options || {};
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : "";
  const [seoConfig, setSeoConfig] = useState(getSeoMetaTags);

  useEffect(() => {
    const refresh = () => setSeoConfig(getSeoMetaTags());
    window.addEventListener("contentUpdated", refresh);
    return () => window.removeEventListener("contentUpdated", refresh);
  }, []);

  useEffect(() => {
    const currentPath = getCurrentRoutePath().toLowerCase();
    const matchedEntries = (seoConfig.entries || []).filter((entry) => {
      const target = String(entry?.targetPath || "").trim().toLowerCase();
      return target && (target === currentPath || target === "*");
    });

    const entryWithTitle = matchedEntries.find((e) => e.title && e.title.trim());
    const entryWithDesc = matchedEntries.find((e) => e.description && e.description.trim());

    const resolvedTitle =
      entryWithTitle?.title?.trim() || title || `${SITE_NAME} | Financial Solutions & Loans`;
    const resolvedDesc =
      entryWithDesc?.description?.trim() ||
      description ||
      "Ramaiah Capital is an NBFC providing accessible and transparent loan products for individuals, salaried employees, non-salaried customers and businesses.";
    const resolvedUrl = typeof window !== "undefined" ? window.location.href : "";
    const resolvedImage = toAbsoluteUrl(image || DEFAULT_IMAGE);

    document.title = resolvedTitle;
    setMetaTag("name", "description", resolvedDesc);
    setMetaTag("name", "robots", noIndex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");

    // Merge page keywords, admin global keywords, and matching entry keywords
    const kwList = [];
    const pushKw = (val) => {
      if (!val) return;
      const items = Array.isArray(val) ? val : String(val).split(",");
      items.forEach((item) => {
        const trimmed = String(item || "").trim();
        if (trimmed && !kwList.some((k) => k.toLowerCase() === trimmed.toLowerCase())) {
          kwList.push(trimmed);
        }
      });
    };
    pushKw(keywords);
    pushKw(seoConfig.globalKeywords);
    matchedEntries.forEach((e) => pushKw(e.keywords));
    if (kwList.length > 0) {
      setMetaTag("name", "keywords", kwList.join(", "));
    }

    if (resolvedUrl) {
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.setAttribute("rel", "canonical");
        document.head.appendChild(canonical);
      }
      canonical.setAttribute("href", resolvedUrl);
    }

    setMetaTag("property", "og:site_name", SITE_NAME);
    setMetaTag("property", "og:type", type);
    setMetaTag("property", "og:title", resolvedTitle);
    setMetaTag("property", "og:description", resolvedDesc);
    if (resolvedUrl) setMetaTag("property", "og:url", resolvedUrl);
    if (resolvedImage) setMetaTag("property", "og:image", resolvedImage);

    setMetaTag("name", "twitter:card", "summary_large_image");
    setMetaTag("name", "twitter:title", resolvedTitle);
    setMetaTag("name", "twitter:description", resolvedDesc);
    if (resolvedImage) setMetaTag("name", "twitter:image", resolvedImage);

    // Apply admin-defined custom <meta name="..." content="..."> tags
    document.querySelectorAll('meta[data-rc-custom-meta="true"]').forEach((el) => el.remove());
    const customTags = [
      ...(seoConfig.globalMetaTags || []),
      ...matchedEntries.flatMap((e) => (Array.isArray(e.metaTags) ? e.metaTags : [])),
    ];
    customTags.forEach((t) => {
      const name = String(t?.name || "").trim();
      const content = String(t?.content || "").trim();
      if (!name || !content) return;
      const meta = document.createElement("meta");
      meta.setAttribute("name", name);
      meta.setAttribute("content", content);
      meta.setAttribute("data-rc-custom-meta", "true");
      document.head.appendChild(meta);
    });

    const existingScript = document.getElementById("rc-seo-jsonld");
    if (jsonLdString) {
      const script = existingScript || document.createElement("script");
      script.id = "rc-seo-jsonld";
      script.type = "application/ld+json";
      script.textContent = jsonLdString;
      if (!existingScript) document.head.appendChild(script);
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, image, type, keywords, noIndex, jsonLdString, seoConfig]);
}
