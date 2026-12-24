import { useEffect } from 'react';

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  author?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  schema?: object;
  canonicalPath?: string;
  noindex?: boolean;
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let tag = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function SEO({
  title,
  description,
  keywords,
  author,
  ogImage,
  ogType = 'website',
  schema,
  canonicalPath,
  noindex,
}: SEOProps) {
  useEffect(() => {
    const brandName = 'Optenary';
    const formattedTitle = title.includes(brandName) ? title : `${title} | ${brandName}`;
    document.title = formattedTitle;

    const normalizedPath =
      !canonicalPath || canonicalPath === '/'
        ? '/'
        : canonicalPath.startsWith('/')
        ? canonicalPath.replace(/\/+$/, '')
        : `/${canonicalPath.replace(/\/+$/, '')}`;
    const fullCanonicalUrl = `https://optenary.in${normalizedPath}`;
    const imageUrl = ogImage || 'https://optenary.in/images/og-image.webp';

    // Standard Meta Tags
    upsertMeta('name', 'title', formattedTitle);
    upsertMeta('name', 'description', description);
    if (keywords) {
      upsertMeta('name', 'keywords', keywords);
    }
    upsertMeta('name', 'author', author || 'Optenary Tech Private Limited');
    upsertMeta(
      'name',
      'robots',
      noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', fullCanonicalUrl);

    // Open Graph Tags
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:site_name', 'Optenary');
    upsertMeta('property', 'og:locale', 'en_IN');
    upsertMeta('property', 'og:url', fullCanonicalUrl);
    upsertMeta('property', 'og:title', formattedTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:image:alt', formattedTitle);

    // Twitter Tags (standard `name` attributes)
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:url', fullCanonicalUrl);
    upsertMeta('name', 'twitter:title', formattedTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);

    // JSON-LD Structured Data
    let schemaScript = document.querySelector('script[id="json-ld-schema"]');
    if (schema) {
      if (!schemaScript) {
        schemaScript = document.createElement('script');
        schemaScript.setAttribute('id', 'json-ld-schema');
        schemaScript.setAttribute('type', 'application/ld+json');
        document.head.appendChild(schemaScript);
      }
      schemaScript.textContent = JSON.stringify(schema);
    } else if (schemaScript) {
      schemaScript.remove();
    }
  }, [title, description, keywords, author, ogImage, ogType, schema, canonicalPath, noindex]);

  return null;
}
