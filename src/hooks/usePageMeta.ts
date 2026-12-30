import { useEffect } from 'react';
import { BRAND } from '@/src/app/config/constants';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';

export interface PageMetaOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  jsonLd?: Record<string, unknown> | null;
}

function upsertMetaTag(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonicalLink(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function usePageMeta({
  title,
  description,
  canonicalPath,
  ogType = 'website',
  ogImage,
  jsonLd,
}: PageMetaOptions) {
  useEffect(() => {
    const fullTitle = title.includes(BRAND.name) ? title : `${title} — ${BRAND.name}`;
    const canonicalUrl = canonicalPath
      ? `${window.location.origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
      : `${window.location.origin}${window.location.pathname}`;

    document.title = fullTitle;
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('property', 'og:site_name', BRAND.name);
    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:type', ogType);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('name', 'twitter:title', fullTitle);
    upsertMetaTag('name', 'twitter:description', description);
    upsertCanonicalLink(canonicalUrl);

    const existingOgImage = document.head.querySelector<HTMLMetaElement>('meta[property="og:image"]');
    const existingTwitterImage = document.head.querySelector<HTMLMetaElement>(
      'meta[name="twitter:image"]',
    );
    if (ogImage && isSafeMediaUrl(ogImage)) {
      const resolvedImage = ogImage.startsWith('/')
        ? `${window.location.origin}${ogImage}`
        : ogImage;
      upsertMetaTag('property', 'og:image', resolvedImage);
      upsertMetaTag('name', 'twitter:image', resolvedImage);
    } else {
      existingOgImage?.remove();
      existingTwitterImage?.remove();
    }

    const existingScript = document.head.querySelector<HTMLScriptElement>(
      'script[data-svm-jsonld="true"]',
    );
    if (jsonLd) {
      const script = existingScript ?? document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-svm-jsonld', 'true');
      script.textContent = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else {
      existingScript?.remove();
    }

    return () => {
      const activeScript = document.head.querySelector<HTMLScriptElement>(
        'script[data-svm-jsonld="true"]',
      );
      if (jsonLd && activeScript) {
        activeScript.remove();
      }
    };
  }, [title, description, canonicalPath, ogType, ogImage, jsonLd]);
}
