import { experienceData } from "@/lib/experience-data";
import { Experience } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin, Calendar, ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export function generateStaticParams() {
  return experienceData.map((experience) => ({
    slug: experience.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const experience = experienceData.find((exp) => exp.slug === slug);

  if (!experience) {
    return {
      title: "Proyecto no encontrado",
    };
  }

  return {
    title: `${experience.title} | Experiencia`,
    description: experience.description,
  };
}

function findExperienceBySlug(slug: string): Experience | null {
  return experienceData.find((exp) => exp.slug === slug) || null;
}

export default async function ExperiencePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const experience = findExperienceBySlug(slug);

  if (!experience) {
    notFound();
  }

  const heroImage = experience.image[0];
  const otherProjects = experienceData.filter((exp) => exp.slug !== experience.slug).slice(0, 3);
  const altContext = `${experience.title} en ${experience.location}`;

  const projectFacts = [
    { icon: MapPin, label: "Ubicación", value: experience.location },
    { icon: Calendar, label: "Año", value: experience.date },
  ];

  return (
    <main className="pt-30">
      {/* Hero: fondo de marca + foto enmarcada. Las fotos suelen ser verticales
          (celular, ~738x1600): estirarlas a todo el ancho las pixela, así que se
          muestran completas (object-contain) sobre un fondo desenfocado de la misma foto. */}
      <section className="bg-primary">
        <div className="max-w-7xl mx-auto px-4 md:px-0 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-10 lg:gap-16 items-center">
          <div>
            <nav aria-label="Ruta de navegación" className="mb-6" data-aos="fade-right">
              <ol className="flex items-center flex-wrap gap-1 text-sm text-white/70">
                <li>
                  <Link href="/" className="hover:text-secondary transition-colors">Inicio</Link>
                </li>
                <ChevronRight size={14} aria-hidden="true" />
                <li>
                  <Link href="/experiencia" className="hover:text-secondary transition-colors">Experiencia</Link>
                </li>
                <ChevronRight size={14} aria-hidden="true" />
                <li className="text-white truncate max-w-[200px] md:max-w-none" aria-current="page">
                  {experience.title}
                </li>
              </ol>
            </nav>

            <div className="flex items-stretch gap-4" data-aos="fade-right" data-aos-delay="100">
              <div className="w-1 bg-secondary rounded shrink-0" />
              <h1 className="text-3xl md:text-5xl font-bold text-white uppercase leading-tight">
                {experience.title}
              </h1>
            </div>

            <p className="text-white/80 text-lg font-light mt-6 max-w-2xl" data-aos="fade-right" data-aos-delay="150">
              {experience.description}
            </p>

            <ul className="flex flex-wrap gap-2 md:gap-3 mt-8" data-aos="fade-up" data-aos-delay="200">
              {projectFacts.map(({ icon: Icon, label, value }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white text-sm px-4 py-2 rounded-full"
                >
                  <Icon size={16} className="text-secondary" aria-hidden="true" />
                  <span className="sr-only">{label}:</span>
                  {value}
                </li>
              ))}
            </ul>
          </div>

          {heroImage && (
            <div
              className="relative w-full max-w-sm mx-auto lg:mx-0 aspect-3/4 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/10"
              data-aos="fade-left"
              data-aos-delay="150"
            >
              <Image
                src={heroImage}
                alt=""
                aria-hidden="true"
                fill
                sizes="384px"
                className="object-cover blur-2xl scale-110 opacity-50"
              />
              <Image
                src={heroImage}
                alt={altContext}
                fill
                priority
                sizes="(min-width: 1024px) 384px, 100vw"
                className="object-contain"
              />
            </div>
          )}
        </div>
      </section>

      {/* Descripción, alcances y ficha del proyecto */}
      <section className="bg-[#f6f6f6]">
        <div className="max-w-7xl mx-auto px-4 md:px-0 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-7 space-y-12">
            {experience.longDescription && (
              <div data-aos="fade-up">
                <h2 className="text-2xl font-bold uppercase text-primary">
                  Sobre el <span className="text-secondary">proyecto</span>
                </h2>
                <hr className="w-30 border-t-2 border-secondary mb-6" />
                <div className="space-y-4 text-gray-700 text-lg leading-relaxed">
                  {experience.longDescription.split("\n\n").map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </div>
            )}

            {experience.features && experience.features.length > 0 && (
              <div data-aos="fade-up" data-aos-delay="100">
                <h2 className="text-2xl font-bold uppercase text-primary">
                  Alcances del <span className="text-secondary">proyecto</span>
                </h2>
                <hr className="w-30 border-t-2 border-secondary mb-6" />
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {experience.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 bg-white rounded-xl p-4 shadow-sm border-l-4 border-secondary"
                    >
                      <CheckCircle2 className="text-secondary shrink-0 mt-0.5" size={20} aria-hidden="true" />
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-36 h-fit" data-aos="fade-up" data-aos-delay="150">
            <div className="bg-primary text-white rounded-2xl p-6 md:p-8 shadow-xl">
              <h2 className="text-lg font-bold uppercase tracking-wider text-secondary mb-6">
                Ficha del proyecto
              </h2>
              <dl className="divide-y divide-white/10">
                {projectFacts.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-4 py-4 first:pt-0">
                    <div className="bg-white/10 rounded-lg p-2 shrink-0">
                      <Icon size={20} className="text-secondary" aria-hidden="true" />
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wider text-white/60">{label}</dt>
                      <dd className="font-semibold mt-0.5">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>

              <Link
                href="/contacto"
                className="mt-6 relative flex items-center justify-center gap-2 w-full overflow-hidden bg-secondary text-white px-6 py-3 rounded-full font-semibold uppercase group transition-colors duration-500 hover:text-primary"
              >
                <span className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-in-out pointer-events-none" />
                <span className="relative z-10">Solicitar un proyecto similar</span>
                <ArrowRight size={18} className="relative z-10" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* Galería: siempre que haya imágenes, aunque sea solo la del hero */}
      {experience.image.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 md:px-0 py-14 md:py-20" data-aos="fade-up">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold uppercase text-primary">
              Galería de <span className="text-secondary">imágenes</span>
            </h2>
            <hr className="w-30 border-t-2 border-secondary mx-auto" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            {experience.image.map((image, idx) => (
              <div
                key={`${image}-${idx}`}
                className="relative aspect-3/4 rounded-2xl overflow-hidden bg-gray-200 group"
              >
                <Image
                  src={image}
                  alt={`Imagen ${idx + 1} del proyecto: ${altContext}`}
                  fill
                  sizes="(min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Otros proyectos */}
      {otherProjects.length > 0 && (
        <section className={experience.image.length > 0 ? "bg-[#f6f6f6]" : ""}>
          <div className="max-w-7xl mx-auto px-4 md:px-0 py-14 md:py-20">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-bold uppercase text-primary">
                  Otros <span className="text-secondary">proyectos</span>
                </h2>
                <hr className="w-30 border-t-2 border-secondary" />
              </div>
              <Link
                href="/experiencia"
                className="inline-flex items-center gap-2 text-primary font-semibold hover:text-secondary transition-colors"
              >
                <ArrowLeft size={18} aria-hidden="true" />
                Ver todos los proyectos
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {otherProjects.map((project, idx) => (
                <Link
                  key={project.id}
                  href={`/experiencia/${project.slug}`}
                  className="group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-500"
                  data-aos="fade-up"
                  data-aos-delay={idx * 100}
                >
                  <div className="relative h-80 overflow-hidden">
                    {project.image[0] && (
                      <Image
                        src={project.image[0]}
                        alt={project.title}
                        fill
                        sizes="(min-width: 768px) 33vw, 100vw"
                        className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-105"
                      />
                    )}
                    <span className="absolute top-3 left-3 bg-secondary text-white text-xs font-semibold px-3 py-1 rounded-full">
                      {project.date}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-semibold text-primary group-hover:text-secondary transition-colors">
                      {project.title}
                    </h3>
                    <p className="flex items-center gap-1.5 text-sm text-gray-500 mt-2">
                      <MapPin size={14} aria-hidden="true" />
                      {project.location}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
