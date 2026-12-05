export interface SubService {
  id: string;
  title: string;
  slug: string;
  description: string;
  image: string;
  detailedDescription?: string;
  benefits?: string[];
  applications?: string[];
}

export interface Service {
  id: string;
  title: string;
  slug: string;
  description: string;
  subServices: SubService[];
}

export interface Experience {
  id: string;
  title: string;
  slug: string;
  location: string;
  date: string;
  /** Resumen corto: tarjetas, buscador, metadatos y banner del detalle. */
  description: string;
  /** Texto ampliado solo para la página de detalle. Párrafos separados por "\n\n". */
  longDescription?: string;
  features: string[];
  image: string[];
}