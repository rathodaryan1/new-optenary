export type ServiceCategory =
  | 'All'
  | 'Web & Design'
  | 'Mobile & Desktop'
  | 'Software & AI'
  | 'E-Commerce';

export interface ServiceItem {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  category: Exclude<ServiceCategory, 'All'>;
  description: string;
  capabilities: string[];
  technologies: string[];
  route: string;
  iconName:
    | 'globe'
    | 'smartphone'
    | 'layout'
    | 'code'
    | 'layers'
    | 'bot'
    | 'shoppingBag'
    | 'fileCode'
    | 'store'
    | 'monitor';
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  industry: string;
  category: string;
  summary: string;
  description: string;
  technologies: string[];
  highlights: string[];
  image: string;
  secondaryImage: string;
  route: string;
  liveUrl?: string;
}

export interface TechItem {
  name: string;
  role: string;
  category: 'Frontend' | 'Backend & Data' | 'Mobile' | 'Intelligence';
}

export interface ProcessStep {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const OPTENARY_BRAND = {
  name: 'OPTENARY',
  legalName: 'Optenary Tech Private Limited',
  tagline: 'WHERE TECHNOLOGY EVOLVES',
  philosophy: ['OPTIMIZE', 'BUILD', 'AUTOMATE', 'EVOLVE'],
  positioning: 'Technology & Software Development Company',
  description:
    'Optenary is a technology and software development company helping ambitious businesses design, engineer, automate, and scale modern digital products.',
  email: 'info@optenary.in',
  altEmail: 'hello@optenary.in',
  phone: '+91 93166 88014',
  secondaryPhone: '+91 63515 61018',
  whatsappUrl: 'https://wa.me/919316688014',
  calUrl: 'https://cal.com/optenary',
  instagramUrl: 'https://www.instagram.com/optenary/',
  linkedinUrl: 'https://www.linkedin.com/company/optenary/',
  location: 'Bhavnagar & Surat, Gujarat, India · Serving Clients Worldwide',
};

export const OPTENARY_SERVICES: ServiceItem[] = [
  {
    id: 'web-dev',
    slug: 'web-development',
    title: 'Web Development',
    shortTitle: 'Web Development',
    category: 'Web & Design',
    description:
      'Fast, accessible websites and progressive web applications engineered for clarity, SEO authority, and conversion.',
    capabilities: ['React & Next.js Apps', 'Marketing Platforms', 'API Integrations', 'Core Web Vitals'],
    technologies: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS'],
    route: '/services/web-development',
    iconName: 'globe',
  },
  {
    id: 'mobile-dev',
    slug: 'mobile-development',
    title: 'Mobile App Development',
    shortTitle: 'Mobile Apps',
    category: 'Mobile & Desktop',
    description:
      'Native-feel iOS and Android mobile applications built with reliable offline sync, push workflows, and crisp UI.',
    capabilities: ['Cross-Platform iOS & Android', 'Realtime Data Sync', 'Secure Auth & Payments', 'Store Deployment'],
    technologies: ['Flutter', 'React Native', 'TypeScript', 'Supabase'],
    route: '/services/mobile-development',
    iconName: 'smartphone',
  },
  {
    id: 'ui-ux-design',
    slug: 'web-design',
    title: 'UI/UX Design',
    shortTitle: 'UI/UX Design',
    category: 'Web & Design',
    description:
      'Structured product interfaces, reusable component systems, and intuitive workflows tailored for modern digital products.',
    capabilities: ['Product Interface Design', 'Design Systems', 'Interactive Prototypes', 'UX Audits'],
    technologies: ['Figma', 'Design Tokens', 'Accessibility', 'Prototyping'],
    route: '/services/web-design',
    iconName: 'layout',
  },
  {
    id: 'custom-software',
    slug: 'custom-software',
    title: 'Custom Software Development',
    shortTitle: 'Custom Software',
    category: 'Software & AI',
    description:
      'Purpose-built software systems, internal operational portals, and resilient backend APIs matched to exact business logic.',
    capabilities: ['Bespoke Architecture', 'REST & GraphQL APIs', 'Legacy Modernization', 'Database Modeling'],
    technologies: ['TypeScript', 'Node.js', 'Python', 'PostgreSQL'],
    route: '/services/custom-software',
    iconName: 'code',
  },
  {
    id: 'saas-erp',
    slug: 'saas-erp-solutions',
    title: 'SaaS & ERP Solutions',
    shortTitle: 'SaaS & ERP',
    category: 'Software & AI',
    description:
      'Multi-tenant cloud platforms, role-based dashboards, inventory automation, and enterprise resource workflows built to scale.',
    capabilities: ['Multi-Tenant Systems', 'Role-Based Portals', 'Billing & Subscriptions', 'Operational ERP'],
    technologies: ['React', 'Supabase', 'PostgreSQL', 'Node.js'],
    route: '/services/custom-software',
    iconName: 'layers',
  },
  {
    id: 'ai-agents',
    slug: 'ai-agents-automation',
    title: 'AI Agents & Automation',
    shortTitle: 'AI & Automation',
    category: 'Software & AI',
    description:
      'Practical AI assistants, knowledge retrieval pipelines, and automated business workflows that reduce manual overhead.',
    capabilities: ['Custom AI Agents', 'RAG Knowledge Bases', 'CRM & Ops Automation', 'API Orchestration'],
    technologies: ['Python', 'AI APIs', 'Node.js', 'PostgreSQL'],
    route: '/services/ai-agents-automation',
    iconName: 'bot',
  },
  {
    id: 'shopify-dev',
    slug: 'shopify-development',
    title: 'Shopify Development',
    shortTitle: 'Shopify',
    category: 'E-Commerce',
    description:
      'High-converting Shopify storefronts, custom themes, private apps, and streamlined checkout flows for retail brands.',
    capabilities: ['Custom Shopify Themes', 'Storefront APIs', 'Payment & Logistics Sync', 'Speed Tuning'],
    technologies: ['Shopify', 'Liquid', 'JavaScript', 'Storefront API'],
    route: '/services/shopify-development',
    iconName: 'shoppingBag',
  },
  {
    id: 'wordpress-dev',
    slug: 'wordpress-development',
    title: 'WordPress Development',
    shortTitle: 'WordPress',
    category: 'Web & Design',
    description:
      'Clean, maintainable WordPress builds and custom blocks engineered for editorial publishing, security, and fast load times.',
    capabilities: ['Custom Themes & Blocks', 'Headless WordPress', 'Technical SEO Setup', 'Hardened Security'],
    technologies: ['WordPress', 'PHP', 'REST API', 'Tailwind CSS'],
    route: '/services/wordpress-development',
    iconName: 'fileCode',
  },
  {
    id: 'custom-ecommerce',
    slug: 'custom-ecommerce',
    title: 'Custom E-Commerce Development',
    shortTitle: 'Custom E-Commerce',
    category: 'E-Commerce',
    description:
      'Bespoke B2B and D2C commerce architectures with flexible pricing tiers, dealer portals, and automated order routing.',
    capabilities: ['B2B & D2C Storefronts', 'Distributor Portals', 'Inventory Sync', 'Checkout Engineering'],
    technologies: ['React', 'Next.js', 'Node.js', 'PostgreSQL'],
    route: '/services/custom-ecommerce',
    iconName: 'store',
  },
  {
    id: 'desktop-apps',
    slug: 'desktop-development',
    title: 'Desktop Applications',
    shortTitle: 'Desktop Apps',
    category: 'Mobile & Desktop',
    description:
      'Dependable cross-platform desktop applications for Windows and macOS tailored for billing, operations, and offline reliability.',
    capabilities: ['Windows & macOS Builds', 'Offline-First Sync', 'Hardware & Print APIs', 'Auto-Updates'],
    technologies: ['Electron', 'TypeScript', 'React', 'PostgreSQL'],
    route: '/services/desktop-development',
    iconName: 'monitor',
  },
];

export const OPTENARY_PROJECTS: ProjectItem[] = [
  {
    id: 'mehta-dairy',
    slug: 'mehta-dairy',
    title: 'Mehta Dairy',
    industry: 'Dairy & B2B / B2C Commerce',
    category: 'E-Commerce & Order Automation',
    summary:
      'Digital ordering platform and product catalog built for retail customers and bulk distributors.',
    description:
      'Designed and developed a unified commerce web application enabling streamlined product discovery, fresh-stock presentation, and automated customer & wholesale order routing.',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js'],
    highlights: [
      'Structured B2C and bulk distributor product flows',
      'Mobile-responsive catalog and quick checkout UX',
      'Automated order notification pipeline',
    ],
    image: '/images/work/mehta_dairy_studio.webp',
    secondaryImage: '/images/work/mehta_dairy_grid.webp',
    route: '/work/mehta-dairy',
    liveUrl: 'https://mehtadairy.com',
  },
  {
    id: 'urban-nest',
    slug: 'urban-nest',
    title: 'Urban Nest',
    industry: 'Property & PG Management SaaS',
    category: 'SaaS Platform',
    summary:
      'Multi-property PG and hostel management platform centralizing room occupancy, tenant records, and billing.',
    description:
      'Engineered an operational SaaS dashboard and resident portal replacing manual spreadsheets with structured bed inventory, digital onboarding, and automated rent tracking.',
    technologies: ['React', 'TypeScript', 'Supabase', 'PostgreSQL', 'Tailwind CSS'],
    highlights: [
      'Room, bed, and tenant allocation management',
      'Role-based admin dashboard with real-time database sync',
      'Streamlined rent status and inquiry tracking',
    ],
    image: '/images/work/urban_nest_studio.webp',
    secondaryImage: '/images/work/urban_nest_grid.webp',
    route: '/work/urban-nest',
    liveUrl: 'https://urbannest1.vercel.app',
  },
  {
    id: 'vishal-masala',
    slug: 'vishal-masala',
    title: 'Vishal Masala',
    industry: 'FMCG & Spices Brand',
    category: 'D2C Storefront',
    summary:
      'Direct-to-consumer digital storefront designed for spice packaging discovery and effortless mobile ordering.',
    description:
      'Built a fast, mobile-first commerce platform highlighting regional spice blends, pack sizes, and frictionless direct inquiry and cart ordering.',
    technologies: ['React', 'TypeScript', 'Tailwind CSS'],
    highlights: [
      'Clean product merchandising across pack variants',
      'Fast mobile browsing and instant order initiation',
      'Structured SEO metadata and responsive imagery',
    ],
    image: '/images/work/vishal_masala_studio.webp',
    secondaryImage: '/images/work/vishal_masala_grid.webp',
    route: '/work/vishal-masala',
    liveUrl: 'https://vishalmasala.vercel.app',
  },
  {
    id: 'shree-enterprise',
    slug: 'shree-enterprise',
    title: 'Shree Enterprise',
    industry: 'Industrial Machinery & Manufacturing',
    category: 'B2B Industrial Web Platform',
    summary:
      'Corporate web platform and technical equipment catalog for industrial machinery manufacturing.',
    description:
      'Created a clear B2B digital presence organizing heavy machinery specifications, product categories, and direct quote capture for industrial buyers.',
    technologies: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
    highlights: [
      'Organized technical specification catalog',
      'Fast B2B inquiry and quote request routing',
      'Responsive architecture accessible across factory floor and desktop',
    ],
    image: '/images/work/shree_enterprise_studio.webp',
    secondaryImage: '/images/work/shree_enterprise_grid.webp',
    route: '/work/shree-enterprise',
    liveUrl: 'https://shreeenterprisebhavnagar.com',
  },
  {
    id: 'laalo',
    slug: 'laalo',
    title: 'Laalo',
    industry: 'Entertainment & Digital Platform',
    category: 'Custom Web Platform',
    summary:
      'High-responsiveness digital showcase website engineered for cast directories, release updates, and high-traffic visitors.',
    description:
      'Developed an interactive, fast-loading web platform handling cast profiles, promotional galleries, and event announcements cleanly across desktop and mobile devices.',
    technologies: ['React', 'TypeScript', 'Tailwind CSS'],
    highlights: [
      'Responsive showcase architecture built for traffic spikes',
      'Structured cast, release schedule, and update sections',
      'Lightweight interface transitions respecting user motion preferences',
    ],
    image: '/images/work/laalo_studio.webp',
    secondaryImage: '/images/work/laalo_grid.webp',
    route: '/work/laalo',
    liveUrl: 'https://laalo-movie.vercel.app',
  },
];

export const OPTENARY_TECH_STACK: TechItem[] = [
  { name: 'React', role: 'Component Architecture & Web UI', category: 'Frontend' },
  { name: 'Next.js', role: 'SSR, App Router & Edge Web Apps', category: 'Frontend' },
  { name: 'TypeScript', role: 'End-to-End Type Safety', category: 'Frontend' },
  { name: 'Tailwind CSS', role: 'Precision Design Systems', category: 'Frontend' },
  { name: 'Node.js', role: 'Scalable APIs & Services', category: 'Backend & Data' },
  { name: 'Python', role: 'Backend Automation & AI Pipelines', category: 'Intelligence' },
  { name: 'Supabase', role: 'Auth, Realtime & Cloud Postgres', category: 'Backend & Data' },
  { name: 'PostgreSQL', role: 'Relational Data & Transactions', category: 'Backend & Data' },
  { name: 'Flutter', role: 'Cross-Platform iOS & Android', category: 'Mobile' },
  { name: 'AI APIs', role: 'LLM Workflows, RAG & Agents', category: 'Intelligence' },
];

export const OPTENARY_PROCESS: ProcessStep[] = [
  {
    number: '01',
    title: 'DISCOVER',
    subtitle: 'Business & System Clarity',
    description:
      'We analyze your business model, operational bottlenecks, user journeys, and technical constraints before writing code.',
    deliverables: ['Scope & Goals', 'System Requirements', 'Technical Roadmap'],
  },
  {
    number: '02',
    title: 'DESIGN',
    subtitle: 'Architecture & Experience',
    description:
      'We craft the interface system, data schema, and software architecture so visual clarity and engineering scale align.',
    deliverables: ['UI/UX Wireframes', 'Database Schema', 'Component System'],
  },
  {
    number: '03',
    title: 'DEVELOP',
    subtitle: 'Engineering & Integration',
    description:
      'Our team builds clean, modular frontend, backend, mobile, and AI workflows with regular transparent milestones.',
    deliverables: ['Clean Codebase', 'API & AI Integration', 'Staging Previews'],
  },
  {
    number: '04',
    title: 'TEST & DEPLOY',
    subtitle: 'Launch, Monitor & Evolve',
    description:
      'We validate responsiveness, security, and performance, launch to production, and support ongoing product evolution.',
    deliverables: ['QA & Cross-Device Audit', 'Production Launch', 'Ongoing Support'],
  },
];

export const WHY_OPTENARY_PILLARS = [
  {
    title: 'Business-Focused Solutions',
    description:
      'Every technical decision is tied directly to measurable operational value, usability, and long-term business goals.',
  },
  {
    title: 'Modern Technology Stack',
    description:
      'We build on proven, actively maintained stacks — React, Next.js, TypeScript, Node.js, Python, Flutter, Supabase, and PostgreSQL.',
  },
  {
    title: 'Scalable Architecture',
    description:
      'Clean database modeling and modular codebases ensure your platform handles growth without costly rewrites.',
  },
  {
    title: 'Responsive Digital Experiences',
    description:
      'Interfaces crafted thoughtfully for 320px smartphones up to 4K monitors with smooth performance and accessible interactions.',
  },
  {
    title: 'Reliable Engineering',
    description:
      'Structured delivery cycles, predictable version control, and disciplined QA across frontend and backend layers.',
  },
  {
    title: 'Transparent Communication & Support',
    description:
      'Direct collaboration with engineers from discovery through deployment, followed by dependable ongoing technical support.',
  },
];

export const OPTENARY_FAQS: FaqItem[] = [
  {
    question: 'What services does Optenary provide?',
    answer:
      'Optenary is a technology and software development company specializing in website development, mobile app development, UI/UX design for digital products, custom software, SaaS & ERP systems, AI agents & workflow automation, Shopify, WordPress, custom e-commerce, and desktop applications.',
  },
  {
    question: 'Do we receive full ownership of source code and intellectual property?',
    answer:
      'Yes. Upon project completion and final handover, you receive 100% ownership of your custom source code, repository, database schemas, and digital assets with zero proprietary lock-in.',
  },
  {
    question: 'How does Optenary handle communication during a build?',
    answer:
      'You work directly with our engineering leads through structured milestones, regular staging previews you can test live, and transparent communication over WhatsApp, email, or scheduled calls.',
  },
  {
    question: 'Can Optenary integrate AI automation into our existing website or CRM?',
    answer:
      'Yes. We build custom AI agents, document and knowledge retrieval (RAG) workflows, and automated lead or operational integrations connected cleanly to your existing APIs, CRM, or database.',
  },
  {
    question: 'What happens after our product is deployed?',
    answer:
      'We support production launches with monitoring, bug resolution, security updates, performance tuning, and ongoing feature evolution through flexible maintenance or dedicated support retainers.',
  },
  {
    question: 'How do we start a project with Optenary?',
    answer:
      'Share your goals using our project inquiry form, message us directly on WhatsApp, or email info@optenary.in. We review your requirements and follow up promptly with an initial discovery conversation.',
  },
];

export const OPTENARY_TEAM = [
  {
    name: 'Aryan Rathod',
    role: 'Founder & CEO',
    focus: 'Software Architecture, AI Systems & Product Strategy',
    image: '/images/aryan.webp',
  },
  {
    name: 'Arjun',
    role: 'Co-Founder & Tech Lead',
    focus: 'Full-Stack Engineering, Mobile Systems & Cloud Infrastructure',
    image: '/images/arjun.webp',
  },
];
