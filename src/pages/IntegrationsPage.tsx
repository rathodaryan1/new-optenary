import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ArrowRight, Zap, CheckCircle } from 'lucide-react';
import SiteHeader from '../components/optenary/SiteHeader';
import SiteFooter from '../components/optenary/SiteFooter';
import { BrandLogo } from '../components/BrandLogos';
import SEO from '../components/SEO';
import Breadcrumbs from '../components/Breadcrumbs';

interface Integration {
  name: string;
  category: string;
  desc: string;
  color: string;
  slug?: string;
}

const categories = [
  'All',
  'Payments & Billing',
  'Communication & Messaging',
  'AI & LLMs',
  'Notifications & Engagement',
  'Analytics & Monitoring',
  'CRM & Customer Support',
  'Cloud & Infrastructure',
  'Maps & Location',
  'Marketing & Social',
  'Logistics & Fulfillment',
  'App Distribution',
  'Automation & Workflows',
  'Scheduling & Meetings',
  'Headless CMS'
];

const integrations: Integration[] = [
    // Payments & Billing
    {
      name: 'Stripe',
      category: 'Payments & Billing',
      desc: 'Subscriptions, one-time payments, payouts, and Connect.',
      color: '#635bff',
      slug: 'stripe'
    },
    {
      name: 'Razorpay',
      category: 'Payments & Billing',
      desc: 'Indian payment gateway with UPI, cards, netbanking, and subscriptions.',
      color: '#0b72e7',
      slug: 'razorpay'
    },
    {
      name: 'PayPal',
      category: 'Payments & Billing',
      desc: 'Global checkout and recurring billing across 200+ markets.',
      color: '#003087',
      slug: 'paypal'
    },
    {
      name: 'Paytm',
      category: 'Payments & Billing',
      desc: 'Payment gateway, wallet, and UPI for Indian customers.',
      color: '#00b9f1',
      slug: 'paytm'
    },
    {
      name: 'PhonePe',
      category: 'Payments & Billing',
      desc: 'UPI-first payments and merchant collections in India.',
      color: '#5f259f'
    },
    // Communication & Messaging
    {
      name: 'WhatsApp API',
      category: 'Communication & Messaging',
      desc: 'Cloud API for templated messages, support, and commerce flows.',
      color: '#25d366',
      slug: 'whatsapp'
    },
    {
      name: 'Twilio',
      category: 'Communication & Messaging',
      desc: 'SMS, voice, OTP verification, and WhatsApp Business messaging.',
      color: '#f22f46',
      slug: 'twilio'
    },
    {
      name: 'AiSensy',
      category: 'Communication & Messaging',
      desc: 'Official WhatsApp BSP for broadcast, chatbots, and CRM.',
      color: '#ff6f06'
    },
    {
      name: 'Brevo',
      category: 'Communication & Messaging',
      desc: 'Transactional + marketing email, SMS, and automation.',
      color: '#008060',
      slug: 'brevo'
    },
    {
      name: 'SendGrid',
      category: 'Communication & Messaging',
      desc: 'High-deliverability transactional email at scale.',
      color: '#0091ff',
      slug: 'sendgrid'
    },
    {
      name: 'Mailgun',
      category: 'Communication & Messaging',
      desc: 'Email APIs for sending, receiving, and tracking.',
      color: '#e12d30',
      slug: 'mailgun'
    },
    // AI & LLMs
    {
      name: 'OpenAI',
      category: 'AI & LLMs',
      desc: 'GPT models for chat, agents, embeddings, and assistants.',
      color: '#10a37f',
      slug: 'openai/ffffff'
    },
    {
      name: 'Gemini',
      category: 'AI & LLMs',
      desc: 'Google Gemini multimodal models for text, vision, and reasoning.',
      color: '#7a2fff',
      slug: 'googlegemini'
    },
    {
      name: 'Vapi',
      category: 'AI & LLMs',
      desc: 'Real-time voice AI agents for sales and support calls.',
      color: '#0b91ff'
    },
    // Notifications & Engagement
    {
      name: 'OneSignal',
      category: 'Notifications & Engagement',
      desc: 'Push notifications across web, mobile, and email.',
      color: '#e51b24',
      slug: 'onesignal'
    },
    {
      name: 'Firebase',
      category: 'Notifications & Engagement',
      desc: 'Auth, realtime DB, FCM, Crashlytics, and remote config.',
      color: '#ffca28',
      slug: 'firebase'
    },
    {
      name: 'MoEngage',
      category: 'Notifications & Engagement',
      desc: 'Cross-channel customer engagement and journey orchestration.',
      color: '#00b5e2'
    },
    {
      name: 'Engage',
      category: 'Notifications & Engagement',
      desc: 'Customer marketing automation across email, SMS, and WhatsApp.',
      color: '#0063ff'
    },
    // Analytics & Monitoring
    {
      name: 'Google Analytics',
      category: 'Analytics & Monitoring',
      desc: 'Web and app analytics with GA4 events and conversions.',
      color: '#f9ab00',
      slug: 'googleanalytics'
    },
    {
      name: 'Mixpanel',
      category: 'Analytics & Monitoring',
      desc: 'Product analytics, funnels, retention, and cohorts.',
      color: '#7856ff',
      slug: 'mixpanel'
    },
    {
      name: 'Hotjar',
      category: 'Analytics & Monitoring',
      desc: 'Heatmaps, session recordings, and user feedback.',
      color: '#ff4757',
      slug: 'hotjar'
    },
    {
      name: 'Sentry',
      category: 'Analytics & Monitoring',
      desc: 'Error tracking and performance monitoring across stacks.',
      color: '#362d59',
      slug: 'sentry'
    },
    // CRM & Customer Support
    {
      name: 'Salesforce',
      category: 'CRM & Customer Support',
      desc: 'Enterprise CRM integration, lead sync, and sales pipeline management.',
      color: '#00a1e0',
      slug: 'salesforce'
    },
    {
      name: 'HubSpot',
      category: 'CRM & Customer Support',
      desc: 'CRM, marketing automation, and sales workflows.',
      color: '#ff7a59',
      slug: 'hubspot'
    },
    {
      name: 'Zoho',
      category: 'CRM & Customer Support',
      desc: 'CRM, mail, books, and end-to-end business automation.',
      color: '#e21a22',
      slug: 'zoho'
    },
    {
      name: 'Zendesk',
      category: 'CRM & Customer Support',
      desc: 'Helpdesk, ticketing, and omnichannel support.',
      color: '#03363d',
      slug: 'zendesk'
    },
    // Cloud & Infrastructure
    {
      name: 'Cloudflare',
      category: 'Cloud & Infrastructure',
      desc: 'CDN, WAF, DNS, and edge security globally.',
      color: '#f38020',
      slug: 'cloudflare'
    },
    {
      name: 'Digital Ocean',
      category: 'Cloud & Infrastructure',
      desc: 'Droplets, managed databases, and app platform hosting.',
      color: '#0080ff',
      slug: 'digitalocean'
    },
    {
      name: 'Cloudinary',
      category: 'Cloud & Infrastructure',
      desc: 'Image and video upload, transformation, and delivery.',
      color: '#3448c5',
      slug: 'cloudinary'
    },
    // Maps & Location
    {
      name: 'Google Maps Platform',
      category: 'Maps & Location',
      desc: 'Maps, places, geocoding, and distance matrix APIs.',
      color: '#34a853',
      slug: 'googlemaps'
    },
    {
      name: 'Mapbox',
      category: 'Maps & Location',
      desc: 'Custom maps, navigation, and location SDKs.',
      color: '#000000',
      slug: 'mapbox'
    },
    // Marketing & Social
    {
      name: 'Meta Platforms',
      category: 'Marketing & Social',
      desc: 'Facebook & Instagram Graph, Ads, and Login APIs.',
      color: '#0668e1',
      slug: 'meta'
    },
    {
      name: 'Instagram Graph API',
      category: 'Marketing & Social',
      desc: 'Social login, media publishing, and direct messaging.',
      color: '#e1306c',
      slug: 'instagram'
    },
    // Logistics & Fulfillment
    {
      name: 'Shiprocket',
      category: 'Logistics & Fulfillment',
      desc: 'Multi-courier shipping, tracking, and returns for India.',
      color: '#772288'
    },
    // App Distribution
    {
      name: 'Apple App Store',
      category: 'App Distribution',
      desc: 'iOS app submission, TestFlight, and App Store Connect.',
      color: '#0070c0',
      slug: 'apple/ffffff'
    },
    {
      name: 'Google Play Store',
      category: 'App Distribution',
      desc: 'Android publishing, internal tracks, and Play Console.',
      color: '#3bccff',
      slug: 'googleplay'
    },
    // Automation & Workflows
    {
      name: 'n8n',
      category: 'Automation & Workflows',
      desc: 'Self-hosted workflow automation across 400+ apps.',
      color: '#ff6d5a',
      slug: 'n8n/ffffff'
    },
    {
      name: 'Make',
      category: 'Automation & Workflows',
      desc: 'Visual scenario builder for cross-app automation.',
      color: '#430098',
      slug: 'make/ffffff'
    },
    // Scheduling & Meetings
    {
      name: 'Calendly',
      category: 'Scheduling & Meetings',
      desc: 'Automated meeting scheduling with calendar sync.',
      color: '#006BFF',
      slug: 'calendly'
    },
    {
      name: 'Zoom',
      category: 'Scheduling & Meetings',
      desc: 'Video meetings, webinars, and SDK embeds.',
      color: '#2d8cff',
      slug: 'zoom'
    },
    {
      name: 'Google Meet',
      category: 'Scheduling & Meetings',
      desc: 'Video conferencing tied into Google Workspace.',
      color: '#00a859',
      slug: 'googlemeet'
    },
    // Headless CMS
    {
      name: 'Strapi',
      category: 'Headless CMS',
      desc: 'Open-source headless CMS with flexible content APIs.',
      color: '#4945ff',
      slug: 'strapi'
    }
  ];

export default function IntegrationsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const filteredIntegrations = useMemo(() => {
    return integrations.filter((item) => {
      const matchCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchQuery = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         item.desc.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchQuery;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-[#F5F1E9] text-[#20211F] selection:bg-[#7C3AED] selection:text-white antialiased flex flex-col justify-between">
      <SEO 
        title="API Integrations & Third-Party Connectors | Optenary"
        description="Explore third-party API integrations engineered by Optenary: Stripe, Razorpay, OpenAI, WhatsApp API, Twilio, CRM platforms, and cloud databases."
        keywords="third-party integrations, API connectors, Stripe integration, Razorpay integration, OpenAI integrations, CRM sync, Optenary"
        canonicalPath="/integrations"
      />
      <SiteHeader />

      <main className="flex-grow bg-[#F5F1E9] py-32 px-4 sm:px-6 lg:px-10 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 editorial-grid-light" aria-hidden="true" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-14">
            <Breadcrumbs items={[{ name: 'Integrations' }]} className="justify-center mb-6" />
            <motion.span 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="px-3.5 py-1.5 rounded-full bg-[#E9E3D9] border border-[#7C3AED]/30 text-[#7C3AED] text-xs font-mono uppercase tracking-wider inline-block mb-6 font-semibold"
            >
              Third-Party Ecosystem
            </motion.span>
            
            <motion.h1 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold text-[#20211F] leading-tight mt-2 mb-6 max-w-4xl mx-auto tracking-tight"
            >
              Platforms &amp; APIs we{' '}
              <span className="font-editorial-serif italic font-normal text-[#7C3AED]">
                integrate seamlessly
              </span>
            </motion.h1>
            
            <motion.p 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-[#66635E] max-w-3xl mx-auto text-sm md:text-base leading-relaxed mb-10"
            >
              From payment gateways and AI APIs to messaging and cloud databases — we connect custom software cleanly into the platforms your business relies on.
            </motion.p>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-12"
            >
              <a 
                href="/contact" 
                className="px-7 py-3 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-sm"
              >
                Discuss Your Integration
              </a>
              <a 
                href="#integrations-explorer" 
                className="px-7 py-3 rounded-full bg-white hover:border-[#7C3AED] border border-[#D9D3C8] text-[#20211F] font-semibold uppercase tracking-wider text-xs transition-colors"
              >
                Browse Categories
              </a>
            </motion.div>
          </div>

          <div id="integrations-explorer" className="mt-8 bg-[#E9E3D9] border border-[#D9D3C8] rounded-3xl p-6 md:p-10 relative">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 pb-8 border-b border-[#D9D3C8]">
              <div className="relative w-full xl:max-w-md shrink-0 group">
                <div className="relative flex items-center bg-white border border-[#D9D3C8] focus-within:border-[#7C3AED] rounded-2xl p-0.5 transition-all overflow-hidden">
                  <div className="flex items-center gap-1.5 pl-3.5 pr-2.5 py-2.5 bg-[#F5F1E9] rounded-xl border border-[#D9D3C8] shrink-0 text-[#7C3AED]">
                    <Search size={14} />
                    <span className="text-[9px] font-mono uppercase tracking-widest hidden sm:inline">API</span>
                  </div>

                  <input
                    type="text"
                    placeholder="Search platforms..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-3.5 pr-4 py-2.5 bg-transparent text-sm text-[#20211F] focus:outline-none placeholder:text-[#66635E]/55 font-medium"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 w-full xl:justify-end py-1">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setSearchQuery('');
                      }}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all shrink-0 border ${
                        isActive 
                          ? 'bg-[#7C3AED] text-white border-[#7C3AED]' 
                          : 'bg-white border-[#D9D3C8] text-[#66635E] hover:text-[#20211F] hover:border-[#7C3AED]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Grid Listing */}
            <div className="pt-8">
              <AnimatePresence mode="popLayout">
                {filteredIntegrations.length > 0 ? (
                  <motion.div 
                    layout
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
                  >
                    {filteredIntegrations.map((item, idx) => {
                      const isHovered = hoveredIdx === idx;
                      return (
                        <motion.div
                          layout
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ duration: 0.22 }}
                          key={item.name}
                          onMouseEnter={() => setHoveredIdx(idx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          style={{
                            borderColor: isHovered ? item.color : 'rgba(21, 19, 32, 0.09)',
                            boxShadow: isHovered ? `0 10px 28px -8px ${item.color}28` : 'none',
                          }}
                          className="relative p-5 rounded-2xl bg-white border transition-all duration-300 flex items-start gap-4 cursor-pointer select-none group"
                        >
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-[#20211F] text-base relative shrink-0 overflow-hidden border border-[#D9D3C8] bg-[#F5F1E9]">
                            {BrandLogo({ name: item.name }) ? (
                              <div className="w-6 h-6 flex items-center justify-center relative z-10 transition-transform duration-300 group-hover:scale-110 shrink-0">
                                <BrandLogo name={item.name} className="w-6 h-6" />
                              </div>
                            ) : item.slug ? (
                              <img 
                                src={`https://cdn.simpleicons.org/${item.slug}`} 
                                alt={item.name} 
                                className="w-6 h-6 object-contain relative z-10 transition-transform duration-300 group-hover:scale-110" 
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <span className="relative z-10 font-sans tracking-tight" style={{ color: item.color }}>
                                {item.name[0]}
                              </span>
                            )}
                          </div>

                          <div className="flex-grow">
                            <div className="flex justify-between items-center mb-1">
                              <h3 className="text-sm font-bold text-[#20211F]">
                                {item.name}
                              </h3>
                              <CheckCircle 
                                size={12} 
                                className="opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                                style={{ color: item.color }}
                              />
                            </div>
                            
                            <span className="text-[9px] uppercase tracking-wider font-mono font-semibold text-[#7C3AED] block mb-1.5">
                              {item.category}
                            </span>

                            <p className="text-xs text-[#66635E] leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-center py-16 flex flex-col items-center justify-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-white border border-[#D9D3C8] flex items-center justify-center text-[#66635E] mb-4">
                      <Search size={18} />
                    </div>
                    <span className="text-sm font-bold text-[#20211F] block mb-1">No platforms found</span>
                    <span className="text-xs text-[#66635E] max-w-xs">We couldn&apos;t find any integrations matching your search query or category filter.</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-10 border-t border-[#D9D3C8] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-[#7C3AED]" />
                <span className="text-xs text-[#66635E] font-medium">Need a custom integration? We build custom API connectors in-house.</span>
              </div>
              
              <a 
                href="/contact"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#7C3AED] hover:text-[#20211F] transition-colors"
              >
                <span>Build a Custom API Connector</span>
                <ArrowRight size={12} />
              </a>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
