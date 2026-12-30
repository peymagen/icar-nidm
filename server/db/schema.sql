-- DHENUHAAT schema (MySQL 8) --------------------------------------------------
CREATE DATABASE IF NOT EXISTS dhenuhaat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dhenuhaat;

-- Users: buyer / seller / vet / admin ----------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  role          ENUM('buyer','seller','vet','supplier','admin') NOT NULL DEFAULT 'buyer',
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(160) UNIQUE,
  phone         VARCHAR(20)  UNIQUE,
  password_hash VARCHAR(200) NOT NULL,
  farm_name     VARCHAR(160),
  reg_id        VARCHAR(60),
  district      VARCHAR(80),
  state         VARCHAR(80),
  avatar        VARCHAR(255),
  points        INT NOT NULL DEFAULT 0,
  membership    ENUM('free','gold') NOT NULL DEFAULT 'free',
  membership_expiry DATE NULL,
  referral_code VARCHAR(20) UNIQUE,
  referred_by   VARCHAR(20) NULL,
  lang          VARCHAR(2) NOT NULL DEFAULT 'en',
  archived_at   TIMESTAMP NULL,
  archived_by   INT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- OTP store (registration / login verification) ------------------------------
CREATE TABLE IF NOT EXISTS otps (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  phone      VARCHAR(20) NOT NULL,
  code       VARCHAR(8)  NOT NULL,
  purpose    VARCHAR(30) NOT NULL DEFAULT 'register',
  expires_at TIMESTAMP   NOT NULL,
  consumed   TINYINT(1)  NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Input vendors / suppliers (feed, veterinary, equipment) --------------------
-- One row per supplier user. KYC: full Aadhaar/PAN are NEVER stored — only the
-- last 4 digits plus the uploaded document image (GIGW/WSG). Bank/UPI/QR are the
-- payment instructions shown to buyers at checkout, so those are kept in full.
CREATE TABLE IF NOT EXISTS vendor_plans (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  plan_key    VARCHAR(40) UNIQUE NOT NULL,
  name        VARCHAR(120) NOT NULL,
  name_hi     VARCHAR(120),
  price       INT NOT NULL,                 -- subscription charge (₹)
  period_days INT NOT NULL DEFAULT 365,
  features    TEXT,                          -- pipe-separated
  features_hi TEXT,
  sort_order  INT DEFAULT 0,
  active      TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vendors (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL UNIQUE,
  category      ENUM('feed','veterinary','equipment','other') NOT NULL DEFAULT 'feed',
  -- Step 2: Director / CEO / Manager
  director_name  VARCHAR(160),
  director_phone VARCHAR(20),
  director_email VARCHAR(160),
  aadhaar_last4  VARCHAR(4),                 -- last 4 digits ONLY
  aadhaar_doc    MEDIUMTEXT,                 -- uploaded Aadhaar document (data-URL)
  -- Step 3: Company / Firm
  company_name    VARCHAR(200),
  company_address VARCHAR(400),
  company_pincode VARCHAR(6),
  company_brief   VARCHAR(900),              -- ~100 words
  gstin           VARCHAR(20),
  pan_last4       VARCHAR(4),                -- last 4 of PAN ONLY
  pan_doc         MEDIUMTEXT,                -- uploaded PAN card (data-URL)
  other_doc       MEDIUMTEXT,                -- optional extra authentication doc
  -- Step 4: Account (payment instructions shown to buyers)
  bank_name        VARCHAR(120),
  account_number   VARCHAR(34),
  account_holder   VARCHAR(160),
  ifsc             VARCHAR(15),
  upi              VARCHAR(80),
  cancelled_cheque MEDIUMTEXT,
  qr_code          MEDIUMTEXT,
  -- Step 5: Responsibilities + chosen plan
  support_phone  VARCHAR(20),
  support_email  VARCHAR(160),
  plan           VARCHAR(40),                -- vendor_plans.plan_key
  -- Step 6: Agreement + subscription state
  agreed_terms        TINYINT(1) NOT NULL DEFAULT 0,
  subscription_status ENUM('pending','active','expired') NOT NULL DEFAULT 'pending',
  subscription_expiry DATE,
  status              ENUM('active','suspended') NOT NULL DEFAULT 'active',
  archived_at   TIMESTAMP NULL,
  archived_by   INT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vendor_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Animal listings (ENQUIRY ONLY — no on-platform sale) -----------------------
CREATE TABLE IF NOT EXISTS animals (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  seller_id      INT NOT NULL,
  ear_tag        VARCHAR(40),
  title          VARCHAR(160) NOT NULL,
  title_hi       VARCHAR(160),
  animal_type    ENUM('cow','buffalo','heifer') NOT NULL DEFAULT 'cow',
  breed          VARCHAR(60) NOT NULL,
  age_years      INT DEFAULT 0,
  age_months     INT DEFAULT 0,
  milk_yield_day DECIMAL(6,2),          -- Milk yield / day (L)
  lactation_yield INT,                  -- Lactation yield (kg)
  peak_yield     DECIMAL(6,2),          -- Peak yield (L)
  calvings       INT DEFAULT 1,         -- number of calvings 1-12
  lactation_no   INT DEFAULT 1,         -- Lactation 1/2/3 (which lactation she is in)
  lactation_stage ENUM('0-3','4-7','7+') DEFAULT '0-3',
  -- registration-form: reproductive status
  pregnant        TINYINT(1) DEFAULT 0,
  pregnancy_month INT,                   -- 1-9, only if pregnant
  has_calf        TINYINT(1) DEFAULT 0,
  calf_sex        ENUM('male','female'),
  calf_age_months INT,
  -- registration-form details
  body_weight    VARCHAR(40),
  coat_color     VARCHAR(80),
  horn_type      VARCHAR(80),
  temperament    VARCHAR(80),
  dam_yield      VARCHAR(40),
  sire_id_ref    VARCHAR(40),
  vaccination    VARCHAR(160),
  health_status  VARCHAR(160),
  -- farmer / animal location (Village/VPO + Pin from the seller registration form)
  village        VARCHAR(120),
  pincode        VARCHAR(6),
  aadhaar_last4  VARCHAR(4),             -- last 4 digits ONLY; full Aadhaar is never stored (GIGW/WSG)
  -- optional credibility certificates (seller-uploaded; see animal_media kind='certificate')
  brucella_free  TINYINT(1) DEFAULT 0,
  award_winner   TINYINT(1) DEFAULT 0,
  -- commercial / listing
  price          INT NOT NULL,
  district       VARCHAR(80),
  state          VARCHAR(80),
  ndri_pure_breed TINYINT(1) DEFAULT 0,
  breed_purity_certified TINYINT(1) DEFAULT 0,
  photo_url      MEDIUMTEXT,            -- primary (lateral) photo; data-URL or hosted URL
  video_url      VARCHAR(255),
  description    TEXT,
  in_deal        TINYINT(1) DEFAULT 0,     -- Express Animal Deal (Gold)
  -- active: live & visible · expired: auto after the 15-day validity · inactive: seller paused it · sold: seller marked it sold
  -- Only 'active' (within expires_at) is shown publicly; expired/inactive/sold are visible to the owner/admin only.
  status         ENUM('active','expired','inactive','sold') NOT NULL DEFAULT 'active',
  sold_at        TIMESTAMP NULL,           -- set when the seller marks the animal sold
  expires_at     DATE,                     -- active for 15 days
  archived_at   TIMESTAMP NULL,
  archived_by   INT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_animal_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Dairy inputs & machinery (ordering allowed, COD) ---------------------------
CREATE TABLE IF NOT EXISTS products (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NULL,
  name        VARCHAR(160) NOT NULL,
  category    ENUM('feed','veterinary','equipment','other') NOT NULL,
  brand       VARCHAR(120),
  supplier_url   VARCHAR(255),   -- supplier website (where their UPI QR / payment instructions live)
  payment_info   VARCHAR(255),   -- how the supplier wants to be paid, shown at checkout
  payment_info_hi VARCHAR(255),
  price       INT NOT NULL,
  mrp         INT,
  unit        VARCHAR(40),
  rating      DECIMAL(2,1) DEFAULT 0,
  rating_count INT DEFAULT 0,
  stock       INT DEFAULT 0,
  -- active: listed & orderable · inactive: supplier/admin paused it (hidden from the store, kept for the owner/admin)
  status      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  batch       VARCHAR(60),
  image_url   MEDIUMTEXT,                 -- hosted URL or uploaded data-URL
  description TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_product_supplier FOREIGN KEY (supplier_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Product gallery (multiple photos; products.image_url mirrors the first/cover photo) ---
CREATE TABLE IF NOT EXISTS product_media (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  url         MEDIUMTEXT NOT NULL,                 -- data-URL (uploaded) or hosted URL
  sort_order  INT DEFAULT 0,
  CONSTRAINT fk_pmedia_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Enquiries (buyer -> seller about an animal) --------------------------------
CREATE TABLE IF NOT EXISTS enquiries (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  animal_id  INT NOT NULL,
  buyer_id   INT NOT NULL,
  seller_id  INT NOT NULL,
  message    TEXT,
  offer_price INT NULL,
  status     ENUM('new','contacted','answered','closed') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enq_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE,
  CONSTRAINT fk_enq_buyer  FOREIGN KEY (buyer_id)  REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_enq_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- NDRI Breed Purity Certificates ---------------------------------------------
CREATE TABLE IF NOT EXISTS certificates (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  animal_id      INT NULL,
  seller_id      INT NOT NULL,
  application_no VARCHAR(40) UNIQUE,
  certificate_no VARCHAR(40) UNIQUE,
  animal_name    VARCHAR(160),
  ear_tag        VARCHAR(40),
  breed          VARCHAR(60),
  amount         INT DEFAULT 0,
  -- Farmer details (Breed Purity Certificate form, 2026-12-15) ------------------
  farmer_name    VARCHAR(160),
  village        VARCHAR(120),
  district       VARCHAR(120),
  state          VARCHAR(120),
  pincode        VARCHAR(6),
  -- Animal particulars declared on the application -----------------------------
  animal_type    ENUM('cattle','buffalo') NOT NULL DEFAULT 'cattle',
  id_type        ENUM('tag','aadhaar') NOT NULL DEFAULT 'tag',  -- which identifier the tag field holds
  aadhaar_last4  VARCHAR(4) NULL,                                -- stored only when id_type='aadhaar'
  age_years      INT NULL,
  age_months     INT NULL,
  weight_kg      INT NULL,                                       -- approximate weight
  calvings       INT NULL,                                       -- number of calving (1/2/3)
  pregnant       TINYINT(1) DEFAULT 0,
  pregnancy_month INT NULL,
  lactation_yield DECIMAL(7,1) NULL,
  peak_yield      DECIMAL(6,1) NULL,
  milk_status    ENUM('in_milk','dry') NULL,                     -- current status
  -- Review outcome -------------------------------------------------------------
  grade          TINYINT NULL,                                   -- NDRI committee grading 1 (lower) – 5 (highest)
  report_no      VARCHAR(40) NULL,                               -- evaluation report number
  status         ENUM('applied','submitted','under_process','issued','rejected') NOT NULL DEFAULT 'applied',
  issued_date    DATE NULL,
  valid_till     DATE NULL,
  officer        VARCHAR(120),
  remarks        VARCHAR(255),
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cert_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Certificate application media: 5 required angles + a video (Breed Purity form) --
CREATE TABLE IF NOT EXISTS certificate_media (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  certificate_id INT NOT NULL,
  url            MEDIUMTEXT NOT NULL,                 -- data-URL (uploaded) or hosted URL
  kind           ENUM('photo','video') NOT NULL DEFAULT 'photo',
  label          VARCHAR(60),                         -- Lateral/Front/Back/Udder/EarTag/Video
  sort_order     INT DEFAULT 0,
  CONSTRAINT fk_certmedia_cert FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Orders for inputs (COD) ----------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  order_no       VARCHAR(40) UNIQUE,
  buyer_id       INT NOT NULL,
  address        TEXT,
  phone          VARCHAR(20),
  gps_photo      MEDIUMTEXT,
  gps_lat        DECIMAL(9,6) NULL,
  gps_lon        DECIMAL(9,6) NULL,
  payment_method ENUM('cod','supplier') NOT NULL DEFAULT 'cod',  -- no money is collected on the portal for inputs
  supplier       VARCHAR(160) NULL,   -- one order = one supplier (display name: supplier account or brand)
  supplier_key   VARCHAR(160) NULL,   -- 'u:<user id>' or 'b:<brand>'
  subtotal       INT DEFAULT 0,
  gst            INT DEFAULT 0,
  delivery_fee   INT DEFAULT 0,
  total          INT DEFAULT 0,
  status         ENUM('placed','confirmed','dispatched','delivered','cancelled') NOT NULL DEFAULT 'placed',
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  product_id INT NOT NULL,
  name       VARCHAR(160),
  qty        INT NOT NULL DEFAULT 1,
  price      INT NOT NULL,
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB;

-- Points ledger (referral 25 pts, 100 pts => free gold) ----------------------
CREATE TABLE IF NOT EXISTS point_ledger (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  delta      INT NOT NULL,
  reason     VARCHAR(120),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Saved animals (wishlist) ---------------------------------------------------
CREATE TABLE IF NOT EXISTS saved_animals (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  user_id   INT NOT NULL,
  animal_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_save (user_id, animal_id),
  CONSTRAINT fk_sv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_sv_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Homepage "Latest Updates" ticker -------------------------------------------
CREATE TABLE IF NOT EXISTS updates (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  text       VARCHAR(255) NOT NULL,
  text_hi    VARCHAR(255),
  posted_on  DATE,
  archived_at   TIMESTAMP NULL,
  archived_by   INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================================
-- CMS / reference tables (all page copy, tiles, filters come from the DB)
-- ============================================================================

-- Key/value site copy: hero, director's message, helpline, footer blurb ...
CREATE TABLE IF NOT EXISTS site_content (
  k          VARCHAR(80) PRIMARY KEY,
  v          TEXT,
  v_hi       TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Homepage research-centre tiles (Animal Breeding Research Centre, ...)
CREATE TABLE IF NOT EXISTS research_centres (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(160) NOT NULL,
  title_hi   VARCHAR(160),
  image_url  VARCHAR(255),
  link       VARCHAR(255),
  sort_order INT DEFAULT 0
) ENGINE=InnoDB;

-- Input / machinery categories (labels, Hindi, icon, order)
CREATE TABLE IF NOT EXISTS product_categories (
  slug        VARCHAR(30) PRIMARY KEY,
  label       VARCHAR(120) NOT NULL,
  label_hi    VARCHAR(120),
  description VARCHAR(255),
  icon        VARCHAR(30),
  sort_order  INT DEFAULT 0
) ENGINE=InnoDB;

-- Registered breeds for filters / listing form
CREATE TABLE IF NOT EXISTS breeds (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(60) NOT NULL UNIQUE,
  name_hi     VARCHAR(60),
  animal_type ENUM('cow','buffalo','heifer') NOT NULL DEFAULT 'cow',
  sort_order  INT DEFAULT 0
) ENGINE=InnoDB;

-- Animal gallery (Front / Udder / Tag / Video thumbnails on the detail page)
CREATE TABLE IF NOT EXISTS animal_media (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  animal_id  INT NOT NULL,
  url        MEDIUMTEXT NOT NULL,                 -- data-URL (uploaded) or hosted URL
  kind       ENUM('photo','video','certificate') NOT NULL DEFAULT 'photo',
  label      VARCHAR(60),                         -- Lateral/Front/Back/Udder/Video, or cert type
  sort_order INT DEFAULT 0,
  CONSTRAINT fk_media_animal FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- FAQs
CREATE TABLE IF NOT EXISTS faqs (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  question    VARCHAR(255) NOT NULL,
  question_hi VARCHAR(255),
  answer      TEXT NOT NULL,
  answer_hi   TEXT,
  sort_order  INT DEFAULT 0
) ENGINE=InnoDB;

-- Policy / information pages (paragraphs separated by a blank line)
CREATE TABLE IF NOT EXISTS static_pages (
  slug       VARCHAR(40) PRIMARY KEY,
  title      VARCHAR(160) NOT NULL,
  title_hi   VARCHAR(160),
  body       TEXT NOT NULL,
  body_hi    TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Knowledge Management Section resources
CREATE TABLE IF NOT EXISTS kms_resources (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  kind         ENUM('blog','audio','video','guide') NOT NULL DEFAULT 'blog',
  slug         VARCHAR(80) UNIQUE,                  -- when set, the resource has its own on-site article page (/kms/:slug)
  title        VARCHAR(200) NOT NULL,
  title_hi     VARCHAR(200),
  description  VARCHAR(500),
  description_hi VARCHAR(500),
  body         TEXT,                                -- full article (## sub-heading, "- " bullet, blank-line paragraphs)
  body_hi      TEXT,
  url          VARCHAR(255),                        -- external link (used when there is no on-site article)
  image_url    VARCHAR(255),                        -- hero image for the article page
  published_on DATE,
  sort_order   INT DEFAULT 0
) ENGINE=InnoDB;

-- States / districts served (filter dropdown)
CREATE TABLE IF NOT EXISTS regions (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  state      VARCHAR(80) NOT NULL,
  state_hi   VARCHAR(80),
  district   VARCHAR(80),
  sort_order INT DEFAULT 0
) ENGINE=InnoDB;

-- Contact / feedback submissions (GIGW feedback mechanism) -------------------
CREATE TABLE IF NOT EXISTS feedback (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  kind       ENUM('contact','feedback') DEFAULT 'contact',
  name       VARCHAR(120),
  contact    VARCHAR(160),
  rating     TINYINT,
  message    TEXT,
  user_id    INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- UI translation dictionary (English string -> Hindi) for the EN/हिन्दी toggle --------
CREATE TABLE IF NOT EXISTS ui_translations (
  en         VARCHAR(400) COLLATE utf8mb4_bin NOT NULL PRIMARY KEY,
  hi         TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
