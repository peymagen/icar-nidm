export type Role = "buyer" | "seller" | "vet" | "supplier" | "admin";

export interface VendorPlan {
  plan_key: string; name: string; name_hi?: string; price: number; period_days: number;
  features?: string; features_hi?: string;
}

export interface Vendor {
  id: number; user_id: number;
  category: "feed" | "veterinary" | "equipment" | "other";
  director_name?: string; director_phone?: string; director_email?: string;
  aadhaar_last4?: string;
  company_name?: string; company_address?: string; company_pincode?: string; company_brief?: string;
  gstin?: string; pan_last4?: string;
  bank_name?: string; account_number?: string; account_holder?: string; ifsc?: string; upi?: string;
  support_phone?: string; support_email?: string;
  plan?: string; plan_name?: string; plan_price?: number; plan_period?: number;
  agreed_terms?: number;
  subscription_status: "pending" | "active" | "expired";
  subscription_expiry?: string | null;
  status: "active" | "suspended";
  created_at?: string;
}

export interface User {
  id: number;
  name: string;
  role: Role;
  email?: string;
  phone?: string;
  farm_name?: string;
  reg_id?: string;
  district?: string;
  state?: string;
  avatar?: string;
  points?: number;
  membership?: "free" | "gold";
  membership_expiry?: string | null;
  referral_code?: string;
  lang?: "en" | "hi";
}

export interface Animal {
  id: number;
  seller_id: number;
  ear_tag?: string;
  title: string;
  title_hi?: string;
  animal_type: "cow" | "buffalo" | "heifer";
  breed: string;
  age_years: number;
  age_months: number;
  milk_yield_day: number;
  lactation_yield: number;
  peak_yield: number;
  calvings: number;
  lactation_no?: number;
  lactation_stage: "0-3" | "4-7" | "7+";
  pregnant?: number;
  pregnancy_month?: number | null;
  has_calf?: number;
  calf_sex?: "male" | "female" | null;
  calf_age_months?: number | null;
  body_weight?: string;
  coat_color?: string;
  horn_type?: string;
  temperament?: string;
  dam_yield?: string;
  sire_id_ref?: string;
  vaccination?: string;
  health_status?: string;
  village?: string;
  pincode?: string;
  aadhaar_last4?: string;
  brucella_free?: number;
  award_winner?: number;
  price: number;
  district?: string;
  state?: string;
  ndri_pure_breed: number;
  breed_purity_certified: number;
  photo_url?: string;
  video_url?: string;
  description?: string;
  in_deal: number;
  status: "active" | "expired" | "inactive" | "sold";
  sold_at?: string | null;
  expires_at?: string;
  created_at?: string;
  seller_name?: string;
  farm_name?: string;
  reg_id?: string;
  enquiry_count?: number;
  seller_phone?: string;
  seller_district?: string;
  seller_state?: string;
}

export interface AnimalMedia { id: number; animal_id: number; url: string; kind: "photo" | "video" | "certificate"; label?: string; sort_order?: number }

export interface Product {
  id: number;
  name: string;
  category: "feed" | "veterinary" | "equipment" | "other";
  brand?: string;
  price: number;
  mrp?: number;
  unit?: string;
  rating: number;
  rating_count: number;
  stock: number;
  status?: "active" | "inactive";
  batch?: string;
  image_url?: string;
  description?: string;
  supplier_url?: string;
  payment_info?: string;
  payment_info_hi?: string;
  supplier_id?: number | null;
}

/** One order = one supplier: products are grouped by supplier account, else by brand. */
export const supplierKey = (p: Product) => (p.supplier_id ? `u:${p.supplier_id}` : `b:${p.brand || ""}`);

export interface Category {
  slug: string; label: string; label_hi?: string; description?: string; icon?: string; sort_order: number; count: number;
}

export interface Breed { id: number; name: string; name_hi?: string; animal_type: "cow" | "buffalo" | "heifer"; count: number }
export interface Region { id: number; state: string; state_hi?: string; district?: string }
export interface ResearchCentre { id: number; title: string; title_hi?: string; image_url?: string; link?: string }
export interface Update { id: number; text: string; text_hi?: string; posted_on: string }
export interface Faq { id: number; question: string; question_hi?: string; answer: string; answer_hi?: string }
export interface StaticPageRow { slug: string; title: string; title_hi?: string; body: string; body_hi?: string; updated_at?: string }
export interface KmsResource { id: number; kind: "blog" | "audio" | "video" | "guide"; slug?: string; title: string; title_hi?: string; description?: string; description_hi?: string; body?: string; body_hi?: string; url?: string; image_url?: string; published_on?: string; sort_order?: number }

export interface Facets {
  types: Record<string, number>;
  yields: Record<string, number>;
  stages: Record<string, number>;
  states: Record<string, number>;
  pure: number;
  minPrice: number; maxPrice: number; minAge: number; maxAge: number; total: number;
}

export interface Enquiry {
  id: number;
  animal_id: number;
  animal_title: string;
  animal_title_hi?: string;
  ear_tag?: string;
  message?: string;
  offer_price?: number;
  status: "new" | "contacted" | "answered" | "closed";
  created_at: string;
  buyer_name?: string;
  buyer_district?: string;
  buyer_state?: string;
  buyer_phone?: string;
  seller_name?: string;
  farm_name?: string;
  price?: number;
  photo_url?: string;
  animal_type?: string;
}

export interface Certificate {
  id: number;
  animal_id?: number;
  application_no: string;
  certificate_no?: string;
  animal_name: string;
  ear_tag?: string;
  breed: string;
  amount: number;
  // Farmer details (Breed Purity Certificate form)
  farmer_name?: string;
  village?: string;
  district?: string;
  state?: string;
  pincode?: string;
  // Animal particulars
  animal_type?: "cattle" | "buffalo";
  id_type?: "tag" | "aadhaar";
  aadhaar_last4?: string;
  age_years?: number;
  age_months?: number;
  weight_kg?: number;
  calvings?: number;
  pregnant?: number;
  pregnancy_month?: number | null;
  lactation_yield?: number;
  peak_yield?: number;
  milk_status?: "in_milk" | "dry" | null;
  // Review outcome
  grade?: number | null;
  report_no?: string;
  status: "applied" | "submitted" | "under_process" | "issued" | "rejected";
  issued_date?: string;
  valid_till?: string;
  officer?: string;
  remarks?: string;
  created_at?: string;
  farm_name?: string;
  seller_name?: string;
}

export interface CertificateMedia { id: number; certificate_id: number; url: string; kind: "photo" | "video"; label?: string; sort_order?: number }

export interface Order {
  id: number;
  order_no: string;
  address?: string;
  phone?: string;
  payment_method: "cod" | "supplier";
  supplier?: string | null;
  subtotal: number; gst: number; delivery_fee: number; total: number;
  status: "placed" | "confirmed" | "dispatched" | "delivered" | "cancelled";
  created_at: string;
  gps_lat?: number | null; gps_lon?: number | null; has_photo?: number;
  buyer_name?: string | null;
  items: { id: number; product_id: number; name: string; qty: number; price: number }[];
}
