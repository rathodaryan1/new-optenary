import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { OPTENARY_PROJECTS } from '../../data/optenaryData';
import { Reveal, TiltCardFrame } from './SectionPrimitives';

interface SelectedProjectsSectionProps {
  limit?: number;
}

export default function SelectedProjectsSection({ limit }: SelectedProjectsSectionProps) {
  const projects = limit ? OPTENARY_PROJECTS.slice(0, limit) : OPTENARY_PROJECTS;

  return (
    <section
      id="work"
      className="section-pad relative bg-[#F5F1E9] text-[#20211F]"
    >
      <div className="container-studio">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#D9D3C8] pb-8 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7C3AED]">
              Case Studies
            </span>
            <h2 className="heading-section mt-3 font-display font-bold uppercase text-[#20211F]">
              SELECTED WORKS.
            </h2>
          </div>

          <Link
            to="/work"
            className="inline-flex items-center gap-2 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#20211F] transition-colors hover:border-[#20211F]"
          >
            <span>View All Projects</span>
            <ArrowUpRight className="h-4 w-4 text-[#7C3AED]" />
          </Link>
        </div>

        <div className="mt-14 space-y-16">
          {projects.map((project, idx) => {
            const isEven = idx % 2 === 1;
            return (
              <Reveal key={project.id} delay={0.05}>
                <article className="grid grid-cols-1 items-center gap-8 border-b border-[#D9D3C8] pb-14 last:border-b-0 last:pb-0 lg:grid-cols-12 lg:gap-12">
                  {/* 3D Tilt Project Showcase Card */}
                  <div className={`lg:col-span-7 ${isEven ? 'lg:order-2' : ''}`}>
                    <TiltCardFrame className="rounded-xl border border-[#D9D3C8] bg-[#FFFFFF] p-2.5 shadow-[0_24px_60px_-32px_rgba(32,33,31,0.22)]">
                      <Link to={project.route} className="group block">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#E9E3D9]">
                          <img
                            src={project.image}
                            alt={`${project.title} — ${project.category}`}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>
                      </Link>
                    </TiltCardFrame>
                  </div>

                  {/* Editorial Project Details */}
                  <div className={`lg:col-span-5 ${isEven ? 'lg:order-1' : ''}`}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7C3AED]">
                        0{idx + 1} · {project.category}
                      </span>
                      <span className="text-xs font-medium text-[#66635E]">
                        {project.industry}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-2xl font-bold text-[#20211F] sm:text-3xl">
                      {project.title}
                    </h3>

                    <p className="mt-4 text-sm leading-relaxed text-[#66635E] sm:text-base">
                      {project.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-3 py-1 text-xs font-medium text-[#20211F]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <Link
                        to={project.route}
                        className="inline-flex items-center gap-2 rounded-full bg-[#20211F] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#7C3AED]"
                      >
                        <span>View Project</span>
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full border border-[#D9D3C8] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#20211F] transition-colors hover:border-[#20211F]"
                        >
                          <span>Live Site</span>
                          <ExternalLink className="h-3.5 w-3.5 text-[#7C3AED]" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
