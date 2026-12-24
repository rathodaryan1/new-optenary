import { Mail, MessageSquare, Phone, Calendar, ArrowUpRight } from 'lucide-react';
import { OPTENARY_BRAND } from '../../data/optenaryData';
import ProjectInquiryForm from './ProjectInquiryForm';
import { Reveal } from './SectionPrimitives';

export default function FinalCtaSection() {
  return (
    <section
      id="contact"
      className="section-pad bg-[#E9E3D9] border-t border-[#D9D3C8]"
    >
      <div className="container-studio space-y-14">
        <Reveal className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
            Start Your Next Chapter
          </div>
          <h2 className="heading-section font-display font-bold uppercase text-[#20211F]">
            HAVE AN IDEA?
            <br />
            LET&apos;S{' '}
            <span className="font-editorial-serif font-normal italic text-[#7C3AED]">
              BUILD IT.
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#66635E] max-w-xl mx-auto leading-relaxed">
            Have a website, mobile app, SaaS platform, or AI workflow in mind? Share your requirements and our engineers will respond promptly.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <Reveal className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <a
              href={OPTENARY_BRAND.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between p-4 rounded-xl bg-[#FFFFFF] border border-[#D9D3C8] hover:border-[#20211F] transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#F5F1E9] border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
                    WhatsApp Direct
                  </div>
                  <div className="text-sm font-semibold text-[#20211F]">
                    {OPTENARY_BRAND.phone}
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-[#66635E] group-hover:text-[#7C3AED]" />
            </a>

            <a
              href={`mailto:${OPTENARY_BRAND.email}`}
              className="group flex items-center justify-between p-4 rounded-xl bg-[#FFFFFF] border border-[#D9D3C8] hover:border-[#20211F] transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#F5F1E9] border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center">
                  <Mail size={18} />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
                    Email
                  </div>
                  <div className="text-sm font-semibold text-[#20211F]">
                    {OPTENARY_BRAND.email}
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-[#66635E] group-hover:text-[#7C3AED]" />
            </a>

            <a
              href="tel:+919316688014"
              className="group flex items-center justify-between p-4 rounded-xl bg-[#FFFFFF] border border-[#D9D3C8] hover:border-[#20211F] transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#F5F1E9] border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center">
                  <Phone size={18} />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
                    Direct Phone
                  </div>
                  <div className="text-sm font-semibold text-[#20211F]">
                    {OPTENARY_BRAND.phone}
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-[#66635E] group-hover:text-[#7C3AED]" />
            </a>

            <a
              href={OPTENARY_BRAND.calUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between p-4 rounded-xl bg-[#FFFFFF] border border-[#D9D3C8] hover:border-[#20211F] transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#F5F1E9] border border-[#D9D3C8] text-[#7C3AED] flex items-center justify-center">
                  <Calendar size={18} />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
                    Discovery Call
                  </div>
                  <div className="text-sm font-semibold text-[#20211F]">
                    Schedule via Cal.com
                  </div>
                </div>
              </div>
              <ArrowUpRight size={15} className="text-[#66635E] group-hover:text-[#7C3AED]" />
            </a>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-7">
            <ProjectInquiryForm compact />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
