import { ClientReview } from "@/types/review";

export const SEED_REVIEWS_EN: ClientReview[] = [
  {
    id: "seed-1",
    name: "Sarah Jenkins",
    city: "Austin, TX",
    service: "Interior Remodeling",
    rating: 5,
    comment:
      "Canito Construction LLC converted our outdated kitchen into a modern luxury space. Their attention to detail was outstanding.",
    createdAt: "2026-06-15T12:00:00.000Z",
    verified: true,
    locale: "en",
    source: "seed",
  },
  {
    id: "seed-2",
    name: "Marcus Vance",
    city: "Kyle, TX",
    service: "Commercial Improvements",
    rating: 5,
    comment:
      "Highly professional commercial office remodel. Finished on time, on budget, and exceeded our design expectations.",
    createdAt: "2026-07-02T12:00:00.000Z",
    verified: true,
    locale: "en",
    source: "seed",
  },
  {
    id: "seed-3",
    name: "David Miller",
    city: "San Marcos, TX",
    service: "Exterior Remodeling",
    rating: 5,
    comment:
      "The custom concrete patio and siding work look beautiful. Truly premium craftsmanship and professional team.",
    createdAt: "2026-07-18T12:00:00.000Z",
    verified: true,
    locale: "en",
    source: "seed",
  },
];

export const SEED_REVIEWS_ES: ClientReview[] = [
  {
    id: "seed-1",
    name: "Sarah Jenkins",
    city: "Austin, TX",
    service: "Remodelación Interior",
    rating: 5,
    comment:
      "Canito Construction LLC convirtió nuestra cocina anticuada en un espacio moderno y de lujo. Su atención al detalle fue excepcional.",
    createdAt: "2026-06-15T12:00:00.000Z",
    verified: true,
    locale: "es",
    source: "seed",
  },
  {
    id: "seed-2",
    name: "Marcus Vance",
    city: "Kyle, TX",
    service: "Mejoras Comerciales",
    rating: 5,
    comment:
      "Remodelación de oficina comercial sumamente profesional. Terminado a tiempo, dentro del presupuesto y superando expectativas.",
    createdAt: "2026-07-02T12:00:00.000Z",
    verified: true,
    locale: "es",
    source: "seed",
  },
  {
    id: "seed-3",
    name: "David Miller",
    city: "San Marcos, TX",
    service: "Remodelación Exterior",
    rating: 5,
    comment:
      "El patio de concreto personalizado y el revestimiento exterior se ven hermosos. Excelente mano de obra y gran equipo.",
    createdAt: "2026-07-18T12:00:00.000Z",
    verified: true,
    locale: "es",
    source: "seed",
  },
];

export function getSeedReviews(locale: string): ClientReview[] {
  return locale === "es" ? SEED_REVIEWS_ES : SEED_REVIEWS_EN;
}

export function calculateReviewStats(reviews: ClientReview[]) {
  if (!reviews.length) {
    return { averageRating: 5.0, totalCount: 0 };
  }
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const averageRating = Math.round((sum / reviews.length) * 10) / 10;
  return {
    averageRating,
    totalCount: reviews.length,
  };
}
