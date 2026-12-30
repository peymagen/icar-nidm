-- DHENUHAAT demo seed data ---------------------------------------------------
-- Password for every demo user is: password1
USE dhenuhaat;

SET @pw = '$2a$10$poKCNyoRMbBxrAqqgMkI1OsuOyr94RT8.OFkPEvQrFwz4WHEcD2pW';

INSERT INTO users (role,name,email,phone,password_hash,farm_name,reg_id,district,state,points,membership,membership_expiry,referral_code) VALUES
 ('admin','NDRI Administrator','admin@ndri.res.in','9000000001',@pw,NULL,NULL,'Karnal','Haryana',0,'free',NULL,'ADMIN01'),
 ('seller','Sardar Gurpreet Singh','grewal@demo.in','9000000002',@pw,'Grewal Dairy Farm','KNL-F-8821','Karnal','Haryana',75,'gold','2026-12-31','GREWAL25'),
 ('seller','Devbhoomi Dairy Farms','devbhoomi@demo.in','9000000003',@pw,'Devbhoomi Dairy Farms','KNL-SLR-1102','Karnal','Haryana',40,'gold','2026-12-31','DEVB1102'),
 ('seller','Ganga Dairy Farm','ganga@demo.in','9000000004',@pw,'Ganga Dairy Farm','KNL-VND-8821','Karnal','Haryana',20,'free',NULL,'GANGA88'),
 ('buyer','Rameshwar Meena','rameshwar@demo.in','9000000005',@pw,NULL,'NDRI-BYR-5541','Alwar','Rajasthan',50,'free',NULL,'RAMESH55'),
 ('buyer','Vikram Patel','vikram@demo.in','9000000006',@pw,NULL,'NDRI-BYR-7781','Anand','Gujarat',0,'free',NULL,'VIKRAM77');

INSERT INTO animals
 (seller_id,ear_tag,title,title_hi,animal_type,breed,age_years,age_months,milk_yield_day,lactation_yield,peak_yield,calvings,lactation_stage,
  body_weight,coat_color,horn_type,temperament,dam_yield,sire_id_ref,vaccination,health_status,
  price,district,state,ndri_pure_breed,breed_purity_certified,photo_url,video_url,description,in_deal,status,expires_at)
VALUES
 (2,'HR-KNL-4092','Purebred Sahiwal Dairy Cow (2nd Lactation)','साहीवाल नस्ल गाय','cow','Sahiwal',4,2,18.50,3850,22.0,2,'0-3',
  '410 kg (post-calving)','Deep Reddish Brown (Lal Mulani)','Short, stumpy, outward curve','Docile / dual milking trained','3,980 kg','S-409','FMD + HS (Booster Jan 2026)','Brucellosis / TB / JD negative',
  82000,'Karnal','Haryana',1,1,'/assets/img/cow.svg',NULL,'Direct from NDRI Nucleus Breeding Herd. Female calf at foot. Free veterinary transit health dossier.',1,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (3,'MUR-NDRI-301','Elite Murrah Dairy Buffalo (3rd Lactation)','मुर्रा नस्ल भैंस','buffalo','Murrah',5,0,22.00,5120,24.0,3,'4-7',
  '560 kg','Jet Black','Tightly curled','Calm','4,820 kg','NDRI-Bull-409','FMD + HS + BQ','Negative for Brucellosis',
  135000,'Rohtak','Haryana',1,1,'/assets/img/buffalo.svg',NULL,'Registered progeny bull-son sire line. Rohtak breeder cluster.',1,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (3,'GIR-GUJ-112','Pure Gir Heifer','गीर नस्ल बाछी','heifer','Gir',2,5,20.00,4200,21.0,1,'0-3',
  '360 kg','Reddish mottled','Curved backward','Docile','4,250 kg','GIR-AI-77','FMD','Dewormed, healthy',
  68000,'Karnal','Haryana',1,0,'/assets/img/cow.svg',NULL,'AI with NDRI Gir bull semen. Expected calving Jan 2026.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (2,'HR-KNL-8841','Elite Sahiwal Cow (3rd Calver)','उन्नत साहीवाल गाय','cow','Sahiwal',6,0,21.00,4100,23.0,3,'4-7',
  '420 kg','Light brown','Short','Docile','4,100 kg','NDRI-SAH-Sultan-09','FMD + HS','Vet inspection scheduled',
  95000,'Karnal','Haryana',1,0,'/assets/img/cow.svg',NULL,'High recorded yield, Karnal belt.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (4,'GJ-GIR-1102','Gir Cow (1st Calver with Heifer Calf)','गीर गाय प्रथम ब्यात','cow','Gir',3,6,16.00,3600,18.0,1,'0-3',
  '340 kg','Reddish','Curved','Docile','3,600 kg','GIR-S-22','FMD + HS','Healthy, vaccinated',
  78000,'Karnal','Haryana',0,0,'/assets/img/cow.svg',NULL,'Female calf 18 days. Govt vet office certificate.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (4,'MUR-HS-449','High-Yield Murrah Buffalo','मुर्रा भैंस','buffalo','Murrah',4,0,18.00,4300,19.0,1,'0-3',
  '520 kg','Black','Curled','Calm','4,300 kg','MUR-442','FMD + HS + BQ','4 teats normal, dewormed',
  110000,'Hisar','Haryana',0,0,'/assets/img/buffalo.svg',NULL,'Calved 22 days ago. Fully vaccinated.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY));

-- Additional listings so every registered breed (and the heifer type) has a realistic demo animal.
-- Photos reuse the closest existing breed photography in /assets/img (NDRI to supply exact media).
INSERT INTO animals
 (seller_id,ear_tag,title,title_hi,animal_type,breed,age_years,age_months,milk_yield_day,lactation_yield,peak_yield,calvings,lactation_stage,
  body_weight,coat_color,horn_type,temperament,dam_yield,sire_id_ref,vaccination,health_status,
  price,district,state,ndri_pure_breed,breed_purity_certified,photo_url,video_url,description,in_deal,status,expires_at)
VALUES
 (2,'RS-KNL-5501','Pure Red Sindhi Dairy Cow (2nd Lactation)','लाल सिंधी नस्ल गाय','cow','Red Sindhi',4,0,12.50,3100,14.0,2,'4-7',
  '345 kg','Deep red (Lal)','Short, curved outward','Docile / hand-milked','3,250 kg','RS-AI-18','FMD + HS (Booster Jan 2026)','Brucellosis / TB negative',
  72000,'Karnal','Haryana',1,1,'/assets/img/cow-gir.jpg',NULL,'Heat-tolerant indigenous Red Sindhi from the Karnal belt. Steady yield on green + concentrate ration.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (3,'TP-JPR-2207','Tharparkar Dual-Purpose Cow (3rd Calver)','थारपारकर नस्ल गाय','cow','Tharparkar',5,0,10.00,2600,12.0,3,'7+',
  '400 kg','White / light grey','Lyre-shaped','Docile','2,700 kg','TP-BULL-09','FMD + HS','Healthy, vaccinated, dewormed',
  65000,'Jaipur','Rajasthan',1,0,'/assets/img/cow-field.jpg',NULL,'Hardy desert dual-purpose breed; excellent for low-input dryland farming. Govt vet health record available.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (4,'HN-RTK-3310','Hariana Milch & Draught Cow','हरियाणा नस्ल गाय','cow','Hariana',6,0,8.00,2000,10.0,4,'7+',
  '430 kg','White / grey','Short','Calm','2,100 kg','HN-45','FMD + HS','Dewormed, healthy',
  58000,'Rohtak','Haryana',0,0,'/assets/img/cow-field.jpg',NULL,'Classic Haryana belt dual-purpose cow. Robust, low-maintenance, good for mixed farming.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (2,'HF-LDH-7720','Crossbred HF High-Yield Cow (Peak Lactation)','संकर एचएफ उच्च-उपज गाय','cow','Crossbred HF / Jersey',4,6,28.00,6200,31.0,2,'0-3',
  '480 kg','Black & white','Polled / short','Docile, machine-milked','6,400 kg','HF-SEMEN-204','FMD + HS + Theileria','Negative for Brucellosis / TB',
  125000,'Ludhiana','Punjab',0,0,'/assets/img/cow-hf.jpg',NULL,'High-producing Frieswal crossbred in early lactation. Trained to machine milking. Full transit health dossier.',1,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (3,'NR-AMR-8812','Nili-Ravi Dairy Buffalo (2nd Lactation)','नीली रावी नस्ल भैंस','buffalo','Nili-Ravi',5,0,16.00,3900,18.0,2,'4-7',
  '540 kg','Black with white markings (panch-kalyani)','Small, tightly curled','Calm','4,000 kg','NR-BULL-21','FMD + HS + BQ','Brucellosis negative',
  118000,'Amritsar','Punjab',1,0,'/assets/img/buffalo-murrah.jpg',NULL,'Wall-eyed Nili-Ravi from the Amritsar riverine belt. Rich 7%+ fat milk.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (4,'JF-JND-9903','Jaffarabadi Heavy Dairy Buffalo','जाफराबादी नस्ल भैंस','buffalo','Jaffarabadi',6,0,15.00,3700,17.0,3,'7+',
  '650 kg','Jet black','Broad, drooping','Calm','3,800 kg','JF-55','FMD + HS + BQ','Healthy, dewormed',
  130000,'Junagadh','Gujarat',0,0,'/assets/img/buffalo-murrah-2.jpg',NULL,'Massive Gir-forest Jaffarabadi with heavy drooping horns. Rich milk, strong draught frame.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY)),

 (2,'RS-KNL-5590','Pure Red Sindhi Heifer (AI-bred)','लाल सिंधी बाछी','heifer','Red Sindhi',1,8,NULL,NULL,NULL,0,'0-3',
  '210 kg','Deep red (Lal)','Budding','Docile','3,250 kg','RS-AI-18','FMD','AI done with NDRI Red Sindhi semen; healthy, dewormed',
  45000,'Karnal','Haryana',1,0,'/assets/img/cow-sahiwal-2.jpg',NULL,'Young purebred Red Sindhi heifer, artificially inseminated. Expected first calving late 2027.',0,'active',DATE_ADD(CURDATE(),INTERVAL 15 DAY));

INSERT INTO products (name,category,brand,price,mrp,unit,rating,rating_count,stock,batch,image_url,description) VALUES
 ('NDRI Type-II Bypass Fat (25 kg bag)','feed','NDRI Feed Tech',2450,2800,'25 kg bag',4.9,124,48,'NDRI-BF-884','/assets/img/feed.svg','Rumen-protected fractionated palm fatty acids for peak early-lactation energy.'),
 ('Area Specific Chelated Mineral Mixture (5 kg)','feed','NDRI Nutrition Lab',620,690,'5 kg tub',4.8,98,120,'MM-HAR-1029','/assets/img/feed.svg','Organic bound zinc, copper, chromium and iodine to address regional deficiency.'),
 ('Herbal Galactagogue & Udder Health Tonic (1 L)','veterinary','AyurVet NDRI Certified',380,430,'1 litre',4.7,76,60,'HERB-GL-220','/assets/img/vet.svg','Shatavari, Jivanti and Methi blend to stimulate alveolar secretory cells.'),
 ('Mastitis Detection Strip Kit & California Reagent (50 Tests)','veterinary','NDRI Diagnostic Div.',450,500,'50 tests',4.9,210,85,'MST-CK-551','/assets/img/vet.svg','Sub-clinical mastitis detection reagent and colour strips with 4-well paddle.'),
 ('FMD + HS Combined Vaccine (10 Dose Vial)','veterinary','NDRI BioVet',540,600,'10 dose',4.6,54,40,'VAC-FH-220','/assets/img/vet.svg','Combined oil-adjuvant vaccine. Cold-chain shipped.'),
 ('Single Bucket Electric Mobile Milking Machine','equipment','DairyTech Karnal',24500,29500,'unit',4.9,42,6,'MM-ELEC-10','/assets/img/equip.svg','0.75 HP oil-lubricated vacuum pump with food-grade 304 steel liner. 2-yr warranty.'),
 ('Stainless Steel Milk Can (40 L)','equipment','DairyTech Karnal',3200,3600,'unit',4.5,33,24,'SS-CAN-40','/assets/img/equip.svg','Food-grade 304 steel, leak-proof lid.'),
 ('Cattle Ear-Tag Applicator Kit','other','AgriTools',300,360,'kit',4.3,19,50,'TAG-APP-1','/assets/img/other.svg','Applicator with 25 blank tags.'),
 ('Berseem Fodder Seeds (Mescavi, 10 kg)','other','NDRI Germplasm',820,900,'10 kg',4.7,61,70,'SEED-BRS-10','/assets/img/other.svg','High-protein green fodder seed, 98% germination guarantee.');

-- Demo product gallery: give the mobile milking machine several photos so the
-- product page shows a multi-photo gallery out of the box. image_url (the cover)
-- is kept in step with the first photo. Keyed by batch so it is id-independent.
UPDATE products SET image_url='/assets/img/p-milking-machine.jpg' WHERE batch='MM-ELEC-10';
INSERT INTO product_media (product_id, url, sort_order)
 SELECT id, '/assets/img/p-milking-machine.jpg', 0 FROM products WHERE batch='MM-ELEC-10'
 UNION ALL SELECT id, '/assets/img/equip.svg', 1 FROM products WHERE batch='MM-ELEC-10'
 UNION ALL SELECT id, '/assets/img/p-milk-can.svg', 2 FROM products WHERE batch='MM-ELEC-10';

-- Breed Purity Certificates. Row 1 is a fully-issued, committee-graded demo (grade 4/5)
-- with farmer + animal particulars, a report number and 5 angle photos + a video (see below),
-- so a complete example renders on every fresh boot. Rows 2–3 are in-flight applications.
INSERT INTO certificates
 (animal_id,seller_id,application_no,certificate_no,animal_name,ear_tag,breed,amount,
  farmer_name,village,district,state,pincode,
  animal_type,id_type,aadhaar_last4,age_years,age_months,weight_kg,calvings,
  pregnant,pregnancy_month,lactation_yield,peak_yield,milk_status,
  grade,report_no,status,issued_date,valid_till,officer,remarks)
VALUES
 (1,2,'NDRI-APP-2026-9921','NDRI/BP/2026/KNL-08492','Purebred Sahiwal Dairy Cow','HR-KNL-4092','Sahiwal',1000,
  'Sardar Gurpreet Singh','Rambha','Karnal','Haryana','132001',
  'cattle','tag',NULL,4,2,410,2,
  0,NULL,3850,22.0,'in_milk',
  4,'NDRI/BPR/2026/0147','issued','2026-11-20','2028-11-20','Dr. S. K. Sharma','Breed purity confirmed against NBAGR accession; strong dairy conformation.'),
 (4,2,'NDRI-APP-2026-9941',NULL,'Elite Sahiwal Cow (3rd Calver)','HR-KNL-8841','Sahiwal',1000,
  'Sardar Gurpreet Singh','Rambha','Karnal','Haryana','132001',
  'cattle','tag',NULL,6,0,430,3,
  0,NULL,4100,24.0,'in_milk',
  NULL,NULL,'under_process',NULL,NULL,'Dr. Anjali Verma','On-site inspection scheduled.'),
 (NULL,2,'NDRI-APP-2026-9960',NULL,'Murrah Buffalo Calf','MUR-CALF-S409','Murrah',1000,
  'Sardar Gurpreet Singh','Rambha','Karnal','Haryana','132001',
  'buffalo','tag',NULL,0,8,90,NULL,
  0,NULL,NULL,NULL,'dry',
  NULL,NULL,'applied',NULL,NULL,NULL,'Fee pending.');

-- Angle photos + video for the issued demo certificate (referenced by its certificate number
-- so the row id does not have to be hard-coded).
INSERT INTO certificate_media (certificate_id,url,kind,label,sort_order)
SELECT id,'/assets/img/cow.svg','photo','Lateral',0 FROM certificates WHERE certificate_no='NDRI/BP/2026/KNL-08492'
UNION ALL SELECT id,'/assets/img/cow.svg','photo','Front',1 FROM certificates WHERE certificate_no='NDRI/BP/2026/KNL-08492'
UNION ALL SELECT id,'/assets/img/cow.svg','photo','Back',2 FROM certificates WHERE certificate_no='NDRI/BP/2026/KNL-08492'
UNION ALL SELECT id,'/assets/img/cow.svg','photo','Udder',3 FROM certificates WHERE certificate_no='NDRI/BP/2026/KNL-08492'
UNION ALL SELECT id,'/assets/img/cow.svg','photo','EarTag',4 FROM certificates WHERE certificate_no='NDRI/BP/2026/KNL-08492'
UNION ALL SELECT id,'https://www.youtube.com/watch?v=demo','video','Video',10 FROM certificates WHERE certificate_no='NDRI/BP/2026/KNL-08492';

INSERT INTO enquiries (animal_id,buyer_id,seller_id,message,offer_price,status) VALUES
 (1,5,2,'Interested in this Sahiwal cow. Is the female calf included? Can I visit the farm?',80000,'new'),
 (1,6,2,'Offered amount for immediate direct pickup. Please share contact.',82000,'contacted'),
 (2,5,3,'Requesting lactation yield history and transport assistance to Alwar.',NULL,'answered'),
 (5,6,4,'Is this Gir cow still available? What is the daily yield now?',NULL,'new');

INSERT INTO saved_animals (user_id,animal_id) VALUES (5,1),(5,2),(5,3),(6,1);

INSERT INTO updates (text,text_hi,posted_on) VALUES
 ('Revised Guidelines for ICAR-NDRI Breed Purity Certification','आईसीएआर-एनडीआरआई नस्ल शुद्धता प्रमाणन हेतु संशोधित दिशानिर्देश','2026-07-10'),
 ('New Sahiwal & Murrah germplasm now available at Karnal Nucleus Herd','कर्नाल न्यूक्लियस हर्ड में नई साहीवाल एवं मुर्रा जर्मप्लाज्म उपलब्ध','2026-08-02'),
 ('Gold membership: reach 100 reward points to upgrade free of cost','गोल्ड सदस्यता: निःशुल्क अपग्रेड हेतु 100 अंक अर्जित करें','2026-09-15');

INSERT INTO point_ledger (user_id,delta,reason) VALUES
 (2,25,'Referral bonus — DEVB1102 joined'),
 (2,50,'Listing rewards'),
 (5,25,'Referral bonus — VIKRAM77 joined'),
 (5,25,'Welcome bonus');
