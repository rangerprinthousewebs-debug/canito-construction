export type ReviewStatus = "approved" | "pending" | "rejected" | "private";
export type ReviewGate = "public" | "private";

export interface ClientReview {
  id: string;
  name: string;
  city: string;
  service: string;
  rating: number;
  comment: string;
  createdAt: string;
  verified?: boolean;
  locale?: "en" | "es";
  source?: "sheet" | "seed" | "local";
}

export interface ReviewsApiResponse {
  reviews: ClientReview[];
  averageRating: number;
  totalCount: number;
  connected: boolean;
}

export interface ReviewSubmitResponse {
  ok: boolean;
  gate: ReviewGate;
  status: ReviewStatus;
  mode: "sheets" | "local_demo";
  review?: ClientReview;
  error?: string;
}
