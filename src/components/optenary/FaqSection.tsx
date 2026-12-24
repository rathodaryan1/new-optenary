import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { OPTENARY_FAQS, type FaqItem } from '../../data/optenaryData';
import { SectionHeader } from './SectionPrimitives';

interface FaqSectionProps {
  items?: FaqItem[];
  id?: string;
}

export default function FaqSection({ items = OPTENARY_FAQS, id = 'faq' }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const prefersReduced = useReducedMotion();

  return (
    <section
      id={id}
      className="section-pad bg-[#FFFFFF] border-t border-[#D9D3C8]"
    >
      <div className="container-studio max-w-4xl">
        <div className="mb-12">
          <SectionHeader
            eyebrow="Questions & Answers"
            title="FREQUENTLY ASKED QUESTIONS."
            description="Straight answers about how we work, technology choices, code ownership, and support."
          />
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className={`rounded-xl border transition-colors ${
                  isOpen
                    ? 'bg-[#F5F1E9] border-[#7C3AED]/60'
                    : 'bg-[#F5F1E9]/60 border-[#D9D3C8] hover:border-[#20211F]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 sm:px-7 py-5 text-left"
                >
                  <span className="font-display text-base sm:text-lg font-bold text-[#20211F]">
                    {item.question}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                      isOpen
                        ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                        : 'bg-[#FFFFFF] border-[#D9D3C8] text-[#7C3AED]'
                    }`}
                  >
                    {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-7 pb-6 pt-2 text-sm sm:text-base text-[#66635E] leading-relaxed border-t border-[#D9D3C8]">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
