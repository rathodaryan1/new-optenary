import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, BookOpen } from 'lucide-react';
import SEO from '../components/SEO';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import FinalCtaSection from '../components/optenary/FinalCtaSection';
import { Reveal, SectionHeader } from '../components/optenary/SectionPrimitives';

interface Article {
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  excerpt: string;
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
}

const ARTICLES: Article[] = [
  {
    slug: 'microservices-nextjs-postgresql',
    title: 'Architecting High-Throughput Applications with Next.js and PostgreSQL',
    category: 'Architecture',
    date: 'October 2026',
    readTime: '7 min read',
    excerpt:
      'Practical backend engineering patterns for connection pooling, edge caching, and predictable API latency.',
    sections: [
      {
        heading: 'Connection Pooling & Query Discipline',
        paragraphs: [
          'PostgreSQL connection exhaustion is a common bottleneck under traffic spikes. Using transaction-level pooling alongside clean indexed queries reduces connection overhead significantly.',
        ],
        bullets: [
          'Pool connections properly across serverless workers',
          'Segregate heavy analytical queries from transactional reads',
          'Enforce optimistic concurrency control on critical writes',
        ],
      },
      {
        heading: 'Edge Caching Strategies',
        paragraphs: [
          'Pairing typed API routes with structured cache headers keeps server compute predictable even during seasonal spikes.',
        ],
      },
    ],
  },
  {
    slug: 'ai-agents-production',
    title: 'Autonomous AI Agents in Production: Structured Tooling & Reliability',
    category: 'AI & Automation',
    date: 'September 2026',
    readTime: '6 min read',
    excerpt:
      'Moving AI assistants beyond basic chat boxes with schema validation, deterministic tool boundaries, and audit trails.',
    sections: [
      {
        heading: 'Guardrails for Reliable Workflows',
        paragraphs: [
          'Production AI agents require predictable structured outputs, deterministic API boundaries, and human escalation paths.',
        ],
        bullets: [
          'Validate every model response against strict schemas before execution',
          'Enforce explicit timeout and retry limits on external tool calls',
          'Log execution traces so teams can inspect and refine prompts systematically',
        ],
      },
    ],
  },
  {
    slug: 'sub-second-ttfb',
    title: 'Modern Web Performance: Asset Optimization & Core Web Vitals',
    category: 'Performance',
    date: 'September 2026',
    readTime: '5 min read',
    excerpt:
      'Eliminating render-blocking assets, sizing responsive imagery, and tuning hydration for snappy mobile experiences.',
    sections: [
      {
        heading: 'Practical Core Web Vitals Checklist',
        paragraphs: [
          'Responsive typography and crisp animations should never come at the expense of mobile load speed.',
        ],
        bullets: [
          'Serve compressed WebP assets matched cleanly to display dimensions',
          'Avoid blocking external scripts in the document head',
          'Respect user prefers-reduced-motion accessibility settings',
        ],
      },
    ],
  },
  {
    slug: 'flutter-vs-react-native',
    title: 'Cross-Platform Mobile Engineering: Flutter vs. React Native',
    category: 'Mobile',
    date: 'August 2026',
    readTime: '8 min read',
    excerpt:
      'Comparing rendering architecture, hardware integration workflows, and long-term codebase maintainability for mobile apps.',
    sections: [
      {
        heading: 'Selecting the Right Stack',
        paragraphs: [
          'Both Flutter and React Native ship smooth cross-platform mobile apps when backed by clean state architecture and native bridge hygiene.',
        ],
        bullets: [
          'Flutter provides highly uniform pixel control across iOS and Android',
          'React Native integrates naturally with TypeScript web engineering teams',
          'Keep heavy processing off the UI thread for responsive gestures',
        ],
      },
    ],
  },
  {
    slug: 'zero-downtime-deployments',
    title: 'Zero-Downtime Releases: Schema Safety & Automated Checks',
    category: 'Infrastructure',
    date: 'August 2026',
    readTime: '6 min read',
    excerpt:
      'Shipping frequent web and SaaS updates safely using backward-compatible migrations and immutable builds.',
    sections: [
      {
        heading: 'Calm Production Deployments',
        paragraphs: [
          'Reliable releases depend on staged previews, expand-contract database migrations, and clean automated type/lint verification before merge.',
        ],
      },
    ],
  },
  {
    slug: 'custom-saas-architecture',
    title: 'Designing Multi-Tenant SaaS Systems: Data Isolation & Scale',
    category: 'SaaS & ERP',
    date: 'July 2026',
    readTime: '9 min read',
    excerpt:
      'Row-level security, organization workspaces, billing webhooks, and clean relational data modeling from day one.',
    sections: [
      {
        heading: 'Multi-Tenancy Foundations',
        paragraphs: [
          'Refactoring tenant isolation after launch is costly. Modeling organization IDs, role permissions, and PostgreSQL row-level security from sprint one builds enterprise trust.',
        ],
        bullets: [
          'Enforce tenant boundaries at the PostgreSQL Row-Level Security layer',
          'Use idempotency keys on payment and webhook handlers',
          'Separate reporting exports into clean asynchronous workers',
        ],
      },
    ],
  },
];

const CATEGORIES = ['All', 'Architecture', 'AI & Automation', 'Performance', 'Mobile', 'Infrastructure', 'SaaS & ERP'];

export default function BlogPage({ slug: propSlug }: { slug?: string } = {}) {
  const params = useParams<{ slug?: string }>();
  const activeSlug = propSlug || params.slug;
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeSlug]);

  const activeArticle = activeSlug ? ARTICLES.find((a) => a.slug === activeSlug) : undefined;

  if (activeArticle) {
    const articleSchema = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: activeArticle.title,
      description: activeArticle.excerpt,
      articleSection: activeArticle.category,
      url: `https://optenary.in/blog/${activeArticle.slug}`,
      author: {
        '@type': 'Organization',
        name: 'Optenary',
        url: 'https://optenary.in',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Optenary',
        url: 'https://optenary.in',
      },
    };

    return (
      <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
        <SEO
          title={`${activeArticle.title} | Optenary Engineering Insights`}
          description={activeArticle.excerpt}
          keywords={`${activeArticle.category}, Optenary engineering, software architecture`}
          ogType="article"
          canonicalPath={`/blog/${activeArticle.slug}`}
          schema={articleSchema}
        />
        <SiteHeader />
        <main>
          <article className="pt-32 pb-20 sm:pt-40 bg-[#F5F1E9]">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
              <Link
                to="/blog"
                className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#7C3AED] hover:text-[#20211F]"
              >
                <ArrowLeft size={14} />
                <span>Back to Insights</span>
              </Link>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#7C3AED]">
                  <span>{activeArticle.category}</span>
                  <span>·</span>
                  <span className="text-[#66635E]">{activeArticle.date}</span>
                  <span>·</span>
                  <span className="text-[#66635E]">{activeArticle.readTime}</span>
                </div>
                <h1 className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-[#20211F]">
                  {activeArticle.title}
                </h1>
                <p className="text-lg text-[#66635E] leading-relaxed">{activeArticle.excerpt}</p>
              </div>

              <div className="pt-6 border-t border-[#D9D3C8] space-y-8">
                {activeArticle.sections.map((sec) => (
                  <section key={sec.heading} className="space-y-4">
                    <h2 className="font-heading text-2xl font-bold text-[#20211F]">
                      {sec.heading}
                    </h2>
                    {sec.paragraphs.map((p) => (
                      <p key={p} className="text-base text-[#66635E] leading-relaxed">
                        {p}
                      </p>
                    ))}
                    {sec.bullets && (
                      <ul className="space-y-2 pt-2">
                        {sec.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2.5 text-sm sm:text-base text-[#66635E]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED] mt-2 shrink-0" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ))}
              </div>
            </div>
          </article>
          <FinalCtaSection />
        </main>
        <SiteFooter />
      </div>
    );
  }

  const filtered =
    selectedCategory === 'All'
      ? ARTICLES
      : ARTICLES.filter((a) => a.category === selectedCategory);

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Optenary Engineering Insights',
    description:
      'Technical articles from Optenary on web engineering, AI automation workflows, multi-tenant SaaS systems, and mobile development.',
    url: 'https://optenary.in/blog',
    publisher: {
      '@type': 'Organization',
      name: 'Optenary',
      url: 'https://optenary.in',
    },
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white">
      <SEO
        title="Engineering Insights & Articles | Optenary"
        description="Technical articles from Optenary on web engineering, AI automation workflows, multi-tenant SaaS systems, and mobile development."
        keywords="software engineering blog, web architecture, AI automation, React Native vs Flutter, multi-tenant SaaS"
        canonicalPath="/blog"
        schema={blogSchema}
      />

      <SiteHeader />

      <main>
        <section className="pt-32 pb-16 sm:pt-40 bg-[#F5F1E9] relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <Reveal className="max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#7C3AED]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" aria-hidden="true" />
                <span>Insights &amp; Architecture</span>
              </div>
              <h1 className="font-heading font-extrabold tracking-[-0.04em] leading-[0.95] text-4xl sm:text-6xl text-[#20211F]">
                ENGINEERING{' '}
                <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                  INSIGHTS.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-[#66635E] leading-relaxed">
                Practical notes on web architecture, AI agents, SaaS systems, and software craft from Optenary&apos;s engineering team.
              </p>
            </Reveal>
          </div>
        </section>

        <section className="py-16 sm:py-24 bg-[#E9E3D9] border-t border-[#D9D3C8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <SectionHeader eyebrow="Articles" title="LATEST ENGINEERING NOTES." />
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-white text-[#66635E] border-[#D9D3C8] hover:text-[#20211F]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((post, idx) => (
                <Reveal key={post.slug} delay={idx * 0.04}>
                  <Link
                    to={`/blog/${post.slug}`}
                    className="group h-full p-6 sm:p-7 rounded-2xl bg-white border border-[#D9D3C8] hover:border-[#7C3AED]/55 transition-colors flex flex-col justify-between gap-6"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#7C3AED] mb-4">
                        <span>{post.category}</span>
                        <span className="text-[#66635E]">{post.readTime}</span>
                      </div>
                      <h2 className="font-heading text-xl font-bold text-[#20211F] group-hover:text-[#7C3AED] transition-colors leading-snug">
                        {post.title}
                      </h2>
                      <p className="mt-3 text-sm text-[#66635E] leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#D9D3C8] flex items-center justify-between text-xs font-semibold text-[#7C3AED]">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen size={14} />
                        <span>Read Article</span>
                      </span>
                      <ArrowUpRight size={14} />
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <FinalCtaSection />
      </main>

      <SiteFooter />
    </div>
  );
}
