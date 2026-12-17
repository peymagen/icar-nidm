import mysql, { Pool, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import fs from "fs";
import path from "path";
import { config } from "./config";

let pool: Pool;

/** Get (or lazily create) the shared connection pool. */
export function db(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: 10,
      multipleStatements: true,
      namedPlaceholders: true,
    });
  }
  return pool;
}

/** Typed query helper returning rows. */
export async function query<T = RowDataPacket[]>(
  sql: string,
  params?: any
): Promise<T> {
  const [rows] = await db().query(sql, params);
  return rows as T;
}

/** Insert/update helper returning the result header (insertId, affectedRows). */
export async function exec(sql: string, params?: any): Promise<ResultSetHeader> {
  const [res] = await db().query(sql, params);
  return res as ResultSetHeader;
}

/**
 * Ensure schema exists and seed demo data when the DB is empty.
 * Lets the app run even if the docker init scripts were skipped.
 */
export async function initDatabase(): Promise<void> {
  const schema = fs.readFileSync(path.join(__dirname, "../db/schema.sql"), "utf8");
  // Strip CREATE DATABASE / USE lines — we're already connected to the db.
  const stripped = schema
    .split("\n")
    .filter((l) => !/^\s*(CREATE DATABASE|USE )/i.test(l))
    .join("\n");
  await db().query(stripped);
  // Idempotent migrations for databases created before these columns existed.
  for (const sql of [
    "ALTER TABLE orders MODIFY gps_photo MEDIUMTEXT",
    "ALTER TABLE orders ADD COLUMN gps_lat DECIMAL(9,6) NULL",
    "ALTER TABLE orders ADD COLUMN gps_lon DECIMAL(9,6) NULL",
    "ALTER TABLE products ADD COLUMN name_hi VARCHAR(200) NULL AFTER name",
    "ALTER TABLE products ADD COLUMN description_hi TEXT NULL AFTER description",
    "ALTER TABLE products ADD COLUMN unit_hi VARCHAR(60) NULL AFTER unit",
    "ALTER TABLE product_categories ADD COLUMN description_hi VARCHAR(255) NULL AFTER description",
    "ALTER TABLE animals ADD COLUMN description_hi TEXT NULL AFTER description",
    "ALTER TABLE kms_resources ADD COLUMN description_hi VARCHAR(500) NULL AFTER description",
    // 10-year archival: soft-delete columns on everything an admin/seller can remove (see utils/archive.ts)
    ...["users", "animals", "products", "updates", "research_centres", "kms_resources", "faqs"].flatMap((t) => [
      `ALTER TABLE ${t} ADD COLUMN archived_at TIMESTAMP NULL`,
      `ALTER TABLE ${t} ADD COLUMN archived_by INT NULL`,
      `ALTER TABLE ${t} ADD INDEX idx_${t}_archived (archived_at)`,
    ]),
    // Official Director's Message (received 2026-12-14): replaces placeholder copy only; adds the full-text page
    "UPDATE site_content SET v='Aligned with the vision of Viksit Bharat and the Government of India''s digital transformation initiatives, ICAR-NDRI has developed DhenuHaat – Dairy Animals E-Commerce Portal, an innovative digital platform designed to connect dairy farmers, livestock buyers, sellers, entrepreneurs and dairy input suppliers across India. I encourage dairy farmers, livestock traders, entrepreneurs, start-ups and industry stakeholders to actively utilise DhenuHaat and become part of India''s growing digital dairy ecosystem.', v_hi='विकसित भारत के विज़न और भारत सरकार की डिजिटल परिवर्तन पहलों के अनुरूप, आईसीएआर-एनडीआरआई ने धेनुहाट – डेयरी पशु ई-कॉमर्स पोर्टल विकसित किया है, जो देश भर के डेयरी किसानों, पशुधन खरीदारों, विक्रेताओं, उद्यमियों और डेयरी इनपुट आपूर्तिकर्ताओं को जोड़ने के लिए बनाया गया एक नवोन्मेषी डिजिटल मंच है। मैं डेयरी किसानों, पशुधन व्यापारियों, उद्यमियों, स्टार्ट-अप और उद्योग के हितधारकों से धेनुहाट का सक्रिय रूप से उपयोग करने और भारत के बढ़ते डिजिटल डेयरी पारितंत्र का हिस्सा बनने का आह्वान करता हूँ।' WHERE k='director.message' AND v LIKE 'ICAR-National Dairy Research Institute, Karnal is the premier dairy research institution of the country.%'",
    "UPDATE site_content SET v='Dr. Dheer Singh (FNA, INSA, FNASc, FNAAS)', v_hi='डॉ. धीर सिंह (FNA, INSA, FNASc, FNAAS)' WHERE k='director.name' AND v='Director, ICAR-National Dairy Research Institute'",
    "INSERT IGNORE INTO site_content (k, v, v_hi) VALUES ('director.designation', 'Director, ICAR–National Dairy Research Institute, Karnal, Haryana', 'निदेशक, भा.कृ.अनु.प.–राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल, हरियाणा')",
    "INSERT IGNORE INTO static_pages (slug, title, title_hi, body, body_hi) VALUES ('director-message', 'Director''s Message', 'निदेशक का संदेश', 'ICAR–National Dairy Research Institute (ICAR-NDRI), Karnal, is a premier institution committed to advancing India''s dairy sector through innovative technologies, scientific research and farmer-centric initiatives that enhance dairy productivity, animal health, entrepreneurship and farmers'' welfare.\\n\\nThe Government of India has placed increasing emphasis on the development of the animal husbandry and dairy sectors through enhanced budgetary support, entrepreneurship promotion, start-up development and initiatives aimed at strengthening livestock-based livelihoods. With growing opportunities in dairy entrepreneurship and the establishment of new dairy enterprises, the demand for quality dairy animals, reliable input supplies and accessible marketing platforms has increased considerably. Recognising these emerging needs of farmers, entrepreneurs and other dairy stakeholders, ICAR-NDRI has taken an important step towards providing an integrated digital marketplace.\\n\\nAligned with the vision of Viksit Bharat and the Government of India''s digital transformation initiatives, ICAR-NDRI has developed DhenuHaat – Dairy Animals E-Commerce Portal, an innovative digital platform designed to connect dairy farmers, livestock buyers, sellers, entrepreneurs and dairy input suppliers across India.\\n\\nDhenuHaat aims to provide a pan-India digital marketplace for buying and selling cattle and buffaloes, facilitating access to quality dairy animals, wider markets and essential dairy inputs. The platform will also enable dairy industries, entrepreneurs and input suppliers to showcase their products, expand their businesses and connect directly with potential customers nationwide.\\n\\nI firmly believe that this initiative will strengthen market linkages, enhance transparency, promote dairy entrepreneurship, create new business opportunities and contribute towards a more efficient, profitable and digitally empowered dairy sector.\\n\\nI encourage dairy farmers, livestock traders, entrepreneurs, start-ups and industry stakeholders to actively utilise DhenuHaat and become part of India''s growing digital dairy ecosystem.\\n\\nDr. Dheer Singh (FNA, INSA, FNASc, FNAAS)\\n\\nDirector, ICAR–National Dairy Research Institute, Karnal, Haryana', 'भा.कृ.अनु.प.–राष्ट्रीय डेयरी अनुसंधान संस्थान (आईसीएआर-एनडीआरआई), करनाल एक अग्रणी संस्थान है, जो नवोन्मेषी प्रौद्योगिकियों, वैज्ञानिक अनुसंधान और किसान-केंद्रित पहलों के माध्यम से भारत के डेयरी क्षेत्र को आगे बढ़ाने के लिए प्रतिबद्ध है, जिनसे डेयरी उत्पादकता, पशु स्वास्थ्य, उद्यमिता और किसानों के कल्याण में वृद्धि होती है।\\n\\nभारत सरकार ने बढ़े हुए बजटीय सहयोग, उद्यमिता संवर्धन, स्टार्ट-अप विकास तथा पशुधन-आधारित आजीविका को सुदृढ़ करने की पहलों के माध्यम से पशुपालन और डेयरी क्षेत्रों के विकास पर निरंतर अधिक बल दिया है। डेयरी उद्यमिता में बढ़ते अवसरों और नए डेयरी उद्यमों की स्थापना के साथ गुणवत्तापूर्ण दुधारू पशुओं, विश्वसनीय इनपुट आपूर्ति और सुलभ विपणन मंचों की माँग में उल्लेखनीय वृद्धि हुई है। किसानों, उद्यमियों और अन्य डेयरी हितधारकों की इन उभरती आवश्यकताओं को पहचानते हुए आईसीएआर-एनडीआरआई ने एक एकीकृत डिजिटल बाज़ार उपलब्ध कराने की दिशा में एक महत्वपूर्ण कदम उठाया है।\\n\\nविकसित भारत के विज़न और भारत सरकार की डिजिटल परिवर्तन पहलों के अनुरूप, आईसीएआर-एनडीआरआई ने धेनुहाट – डेयरी पशु ई-कॉमर्स पोर्टल विकसित किया है, जो देश भर के डेयरी किसानों, पशुधन खरीदारों, विक्रेताओं, उद्यमियों और डेयरी इनपुट आपूर्तिकर्ताओं को जोड़ने के लिए बनाया गया एक नवोन्मेषी डिजिटल मंच है।\\n\\nधेनुहाट का उद्देश्य गाय और भैंस की खरीद-बिक्री के लिए एक अखिल भारतीय डिजिटल बाज़ार उपलब्ध कराना है, जिससे गुणवत्तापूर्ण दुधारू पशुओं, व्यापक बाज़ारों और आवश्यक डेयरी इनपुट तक पहुँच सुगम हो। यह मंच डेयरी उद्योगों, उद्यमियों और इनपुट आपूर्तिकर्ताओं को अपने उत्पाद प्रदर्शित करने, अपना व्यवसाय बढ़ाने और देश भर के संभावित ग्राहकों से सीधे जुड़ने में भी सक्षम बनाएगा।\\n\\nमुझे दृढ़ विश्वास है कि यह पहल बाज़ार संपर्कों को सुदृढ़ करेगी, पारदर्शिता बढ़ाएगी, डेयरी उद्यमिता को बढ़ावा देगी, नए व्यावसायिक अवसर सृजित करेगी और एक अधिक कुशल, लाभकारी तथा डिजिटल रूप से सशक्त डेयरी क्षेत्र के निर्माण में योगदान देगी।\\n\\nमैं डेयरी किसानों, पशुधन व्यापारियों, उद्यमियों, स्टार्ट-अप और उद्योग के हितधारकों से धेनुहाट का सक्रिय रूप से उपयोग करने और भारत के बढ़ते डिजिटल डेयरी पारितंत्र का हिस्सा बनने का आह्वान करता हूँ।\\n\\nडॉ. धीर सिंह (FNA, INSA, FNASc, FNAAS)\\n\\nनिदेशक, भा.कृ.अनु.प.–राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल, हरियाणा')",
    // No compliance claims before certification (GIGW / STQC audits are pending)
    "UPDATE site_content SET v=REPLACE(v,'comply with GIGW 3.0 transparency standards','follow the portal\\'s transparency standards'), v_hi=REPLACE(v_hi,'GIGW 3.0 पारदर्शिता मानकों का पालन करती हैं','पोर्टल के पारदर्शिता मानकों का पालन करती हैं') WHERE k='detail.assurance_text'",
    // Payments on the portal only for Gold + certificate; inputs are COD or paid directly to the supplier (CONFLICTS §B.6)
    "ALTER TABLE orders MODIFY payment_method ENUM('cod','upi','netbanking','kcc','supplier') NOT NULL DEFAULT 'cod'",
    "UPDATE orders SET payment_method='supplier' WHERE payment_method IN ('upi','netbanking','kcc')",
    "ALTER TABLE orders MODIFY payment_method ENUM('cod','supplier') NOT NULL DEFAULT 'cod'",
    "ALTER TABLE orders ADD COLUMN supplier VARCHAR(160) NULL AFTER payment_method",
    "ALTER TABLE orders ADD COLUMN supplier_key VARCHAR(160) NULL AFTER supplier",
    "ALTER TABLE products ADD COLUMN supplier_url VARCHAR(255) NULL AFTER brand",
    "ALTER TABLE products ADD COLUMN payment_info VARCHAR(255) NULL AFTER supplier_url",
    "ALTER TABLE products ADD COLUMN payment_info_hi VARCHAR(255) NULL AFTER payment_info",
    "UPDATE products SET supplier_url='https://example-dairy-machines.in/pay', payment_info='UPI QR code on our website or Cash on Delivery', payment_info_hi='हमारी वेबसाइट पर UPI QR कोड या कैश ऑन डिलीवरी' WHERE batch='MM-ELEC-10' AND payment_info IS NULL",
    "UPDATE products SET payment_info='Cash on Delivery only', payment_info_hi='केवल कैश ऑन डिलीवरी' WHERE batch IN ('VAC-FH-220','SEED-BRS-10') AND payment_info IS NULL",
    "UPDATE site_content SET v='Directly sourced feeds, mineral mixtures, veterinary essentials and dairy machinery with batch authenticity certification. Order online; pay Cash on Delivery or directly to the supplier.', v_hi='बैच प्रामाणिकता प्रमाणपत्र के साथ सीधे प्राप्त आहार, खनिज मिश्रण, पशु-चिकित्सा सामग्री एवं डेयरी मशीनरी। ऑनलाइन ऑर्डर करें; डिलीवरी पर या सीधे आपूर्तिकर्ता को भुगतान करें।' WHERE k='store.subtitle' AND v LIKE '%Order online, pay Cash on Delivery.'",
    "UPDATE faqs SET answer='Only two things are paid on the portal (Razorpay): NDRI Gold (= Express Animal Deal) and the Breed Purity Certificate fee. Dairy inputs are paid Cash on Delivery or directly to the supplier by the method the supplier states (for example a UPI QR code on the supplier''s website); animals are settled directly with the seller.', answer_hi='पोर्टल पर केवल दो भुगतान होते हैं (रेज़रपे): एनडीआरआई गोल्ड (= एक्सप्रेस एनिमल डील) और नस्ल शुद्धता प्रमाण-पत्र शुल्क। डेयरी इनपुट का भुगतान कैश ऑन डिलीवरी या सीधे आपूर्तिकर्ता को उसके बताए तरीके से (जैसे आपूर्तिकर्ता की वेबसाइट पर UPI QR कोड) किया जाता है; पशुओं का भुगतान सीधे विक्रेता से तय होता है।' WHERE question='How do I pay for dairy inputs?' AND answer LIKE 'Order inputs and machinery on the portal with Cash on Delivery%'",
    "UPDATE faqs SET answer='The Express Animal Deal is NDRI Gold: ₹100 for 30 days (or free when you redeem 100 reward points). While Gold is active, press “Add to Deal” on any of your listings to place it at the top of search results.', answer_hi='एक्सप्रेस एनिमल डील ही एनडीआरआई गोल्ड है: ₹100 में 30 दिन (या 100 रिवॉर्ड अंक भुनाकर निःशुल्क)। गोल्ड सक्रिय रहते हुए अपनी किसी भी सूची पर “डील में जोड़ें” दबाकर उसे खोज में शीर्ष पर रखें।' WHERE question='What is the Express Animal Deal?' AND answer LIKE 'Pay ₹100 to push%'",
    "UPDATE faqs SET answer='Share your referral code: each friend who joins gives you 25 points; each new listing gives 10. On reaching 100 points they are redeemed automatically for a free Gold period and the balance resets to 0.', answer_hi='अपना रेफरल कोड साझा करें: प्रत्येक नए सदस्य पर 25 अंक; हर नई सूची पर 10 अंक। 100 अंक होते ही वे स्वतः निःशुल्क गोल्ड अवधि में भुना लिए जाते हैं और शेष 0 हो जाता है।' WHERE question='How do reward points work?' AND answer LIKE 'Share your referral code: each friend who joins gives you 25 points. Listing animals also earns points.%'",
    // Gold membership and Express Animal Deal merged into one product (client decision, CONFLICTS §B.4)
    "DELETE FROM site_content WHERE k IN ('plan.gold.price','plan.gold.period')",
    "UPDATE site_content SET v='Express Animal Deal: add any of your active listings for top placement in search|Express Deal badge on those listings|Gold verified-seller badge|Dedicated NDRI Extension Desk support', v_hi='एक्सप्रेस एनिमल डील: अपनी किसी भी सक्रिय सूची को खोज में शीर्ष स्थान दें|उन सूचियों पर एक्सप्रेस डील बैज|गोल्ड सत्यापित-विक्रेता बैज|समर्पित NDRI विस्तार डेस्क सहायता' WHERE k='plan.gold.features' AND v LIKE 'Gold verified-seller badge on every listing|%'",
    "ALTER TABLE ui_translations MODIFY en VARCHAR(400) COLLATE utf8mb4_bin NOT NULL",
    "ALTER TABLE users ADD COLUMN lang ENUM('en','hi') NOT NULL DEFAULT 'en' AFTER state",
    // Animal Registration Form (2026-12-14): multi-angle media, farmer/pin, reproductive status, optional certs
    "ALTER TABLE animals MODIFY photo_url MEDIUMTEXT",
    "ALTER TABLE animal_media MODIFY url MEDIUMTEXT NOT NULL",
    "ALTER TABLE animal_media MODIFY kind ENUM('photo','video','certificate') NOT NULL DEFAULT 'photo'",
    "ALTER TABLE animal_media MODIFY label VARCHAR(60)",
    "ALTER TABLE animals ADD COLUMN lactation_no INT DEFAULT 1 AFTER calvings",
    "ALTER TABLE animals ADD COLUMN pregnant TINYINT(1) DEFAULT 0 AFTER lactation_stage",
    "ALTER TABLE animals ADD COLUMN pregnancy_month INT NULL AFTER pregnant",
    "ALTER TABLE animals ADD COLUMN has_calf TINYINT(1) DEFAULT 0 AFTER pregnancy_month",
    "ALTER TABLE animals ADD COLUMN calf_sex ENUM('male','female') NULL AFTER has_calf",
    "ALTER TABLE animals ADD COLUMN calf_age_months INT NULL AFTER calf_sex",
    "ALTER TABLE animals ADD COLUMN village VARCHAR(120) NULL AFTER health_status",
    "ALTER TABLE animals ADD COLUMN pincode VARCHAR(6) NULL AFTER village",
    "ALTER TABLE animals ADD COLUMN aadhaar_last4 VARCHAR(4) NULL AFTER pincode",
    "ALTER TABLE animals ADD COLUMN brucella_free TINYINT(1) DEFAULT 0 AFTER aadhaar_last4",
    "ALTER TABLE animals ADD COLUMN award_winner TINYINT(1) DEFAULT 0 AFTER brucella_free",
    // Vendor/supplier onboarding (2026-12-14): new role + seed subscription plans (vendors/vendor_plans tables come from schema.sql)
    "ALTER TABLE users MODIFY role ENUM('buyer','seller','vet','supplier','admin') NOT NULL DEFAULT 'buyer'",
    "INSERT IGNORE INTO vendor_plans (plan_key,name,name_hi,price,period_days,features,features_hi,sort_order) VALUES ('starter','Starter','स्टार्टर',2000,365,'List up to 25 products|Standard search placement|Cash on Delivery & direct payment|Email support','25 उत्पाद तक सूचीबद्ध करें|मानक खोज स्थान|कैश ऑन डिलीवरी व सीधा भुगतान|ईमेल सहायता',1)",
    "INSERT IGNORE INTO vendor_plans (plan_key,name,name_hi,price,period_days,features,features_hi,sort_order) VALUES ('growth','Growth','ग्रोथ',5000,365,'List up to 100 products|Priority search placement|Featured vendor badge|Phone & email support','100 उत्पाद तक सूचीबद्ध करें|प्राथमिकता खोज स्थान|फीचर्ड वेंडर बैज|फोन व ईमेल सहायता',2)",
    "INSERT IGNORE INTO vendor_plans (plan_key,name,name_hi,price,period_days,features,features_hi,sort_order) VALUES ('premium','Premium','प्रीमियम',10000,365,'Unlimited products|Top search placement|Homepage promotion slots|Dedicated NDRI extension support','असीमित उत्पाद|शीर्ष खोज स्थान|होमपेज प्रचार स्थान|समर्पित NDRI विस्तार सहायता',3)",
    // Vendor product management (2026-12-15): allow uploaded product images (data-URLs)
    "ALTER TABLE products MODIFY image_url MEDIUMTEXT",
    // Breed Purity Certificate form (2026-12-15): farmer + animal particulars, committee grading 1–5,
    // evaluation report, and the 5-angle + video media table. All idempotent.
    "ALTER TABLE certificates ADD COLUMN farmer_name VARCHAR(160) NULL AFTER amount",
    "ALTER TABLE certificates ADD COLUMN village VARCHAR(120) NULL AFTER farmer_name",
    "ALTER TABLE certificates ADD COLUMN district VARCHAR(120) NULL AFTER village",
    "ALTER TABLE certificates ADD COLUMN state VARCHAR(120) NULL AFTER district",
    "ALTER TABLE certificates ADD COLUMN pincode VARCHAR(6) NULL AFTER state",
    "ALTER TABLE certificates ADD COLUMN animal_type ENUM('cattle','buffalo') NOT NULL DEFAULT 'cattle' AFTER pincode",
    "ALTER TABLE certificates ADD COLUMN id_type ENUM('tag','aadhaar') NOT NULL DEFAULT 'tag' AFTER animal_type",
    "ALTER TABLE certificates ADD COLUMN aadhaar_last4 VARCHAR(4) NULL AFTER id_type",
    "ALTER TABLE certificates ADD COLUMN age_years INT NULL AFTER aadhaar_last4",
    "ALTER TABLE certificates ADD COLUMN age_months INT NULL AFTER age_years",
    "ALTER TABLE certificates ADD COLUMN weight_kg INT NULL AFTER age_months",
    "ALTER TABLE certificates ADD COLUMN calvings INT NULL AFTER weight_kg",
    "ALTER TABLE certificates ADD COLUMN pregnant TINYINT(1) DEFAULT 0 AFTER calvings",
    "ALTER TABLE certificates ADD COLUMN pregnancy_month INT NULL AFTER pregnant",
    "ALTER TABLE certificates ADD COLUMN lactation_yield DECIMAL(7,1) NULL AFTER pregnancy_month",
    "ALTER TABLE certificates ADD COLUMN peak_yield DECIMAL(6,1) NULL AFTER lactation_yield",
    "ALTER TABLE certificates ADD COLUMN milk_status ENUM('in_milk','dry') NULL AFTER peak_yield",
    "ALTER TABLE certificates ADD COLUMN grade TINYINT NULL AFTER milk_status",
    "ALTER TABLE certificates ADD COLUMN report_no VARCHAR(40) NULL AFTER grade",
    `CREATE TABLE IF NOT EXISTS certificate_media (
      id INT AUTO_INCREMENT PRIMARY KEY, certificate_id INT NOT NULL,
      url MEDIUMTEXT NOT NULL, kind ENUM('photo','video') NOT NULL DEFAULT 'photo',
      label VARCHAR(60), sort_order INT DEFAULT 0,
      CONSTRAINT fk_certmedia_cert FOREIGN KEY (certificate_id) REFERENCES certificates(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    // Certification fee is ₹1,000 per the Breed Purity Certificate form (client decision 2026-12-15).
    // Only moves it off the old ₹1,500 default — a later admin edit in Site Content is preserved.
    "UPDATE site_content SET v='1000' WHERE k='certificate.fee' AND v='1500'",
    // Dairy Equipment must be the last input category, with "Other" before it (R1). Runs only while both
    // categories are still at their original seeded positions, so a later admin re-order is not clobbered.
    "UPDATE product_categories SET sort_order = CASE slug WHEN 'other' THEN 4 WHEN 'equipment' THEN 5 END WHERE slug IN ('other','equipment') AND (SELECT c FROM (SELECT COUNT(*) c FROM product_categories WHERE (slug='equipment' AND sort_order=4) OR (slug='other' AND sort_order=5)) t) = 2",
    `CREATE TABLE IF NOT EXISTS mt_cache (
      src_hash CHAR(40) NOT NULL, lang CHAR(2) NOT NULL, src TEXT NOT NULL, target TEXT NOT NULL,
      provider VARCHAR(40) NOT NULL DEFAULT 'bhashini', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (src_hash, lang)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ]) { try { await db().query(sql); } catch { /* already applied */ } }

  const rows = await query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM users");
  if (rows[0].c === 0) {
    await runSqlFile("../db/seed.sql");
    console.log("✓ Seed data loaded");
  }
  // CMS / reference content lives in its own seed so existing databases pick it up.
  const content = await query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM site_content");
  if (content[0].c === 0) {
    await runSqlFile("../db/seed_content.sql");
    console.log("✓ CMS content seeded");
  } else {
    // Self-healing defaults: any `INSERT IGNORE INTO site_content` block in the seed is
    // re-applied on every start so new copy keys appear without wiping admin edits.
    const sql = fs.readFileSync(path.join(__dirname, "../db/seed_content.sql"), "utf8");
    const blocks = sql.match(/INSERT IGNORE INTO site_content[\s\S]*?;[ \t]*$/gm) || [];
    for (const b of blocks) { try { await db().query(b); } catch (e) { console.error("CMS default block failed:", (e as Error).message); } }
  }
  // Hindi dictionary + Hindi fill-ins for CMS rows: fully idempotent, applied on every start.
  if (fs.existsSync(path.join(__dirname, "../db/seed_hi.sql"))) {
    try { await runSqlFile("../db/seed_hi.sql"); } catch (e) { console.error("seed_hi.sql failed:", (e as Error).message); }
  }
}

async function runSqlFile(rel: string) {
  const sql = fs.readFileSync(path.join(__dirname, rel), "utf8")
    .split("\n").filter((l) => !/^\s*USE /i.test(l)).join("\n");
  await db().query(sql);
}
