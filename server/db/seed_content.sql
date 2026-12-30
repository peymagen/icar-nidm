-- DHENUHAAT CMS / reference seed. Loaded automatically when site_content is empty.
USE dhenuhaat;

INSERT IGNORE INTO site_content (k, v, v_hi) VALUES
 ('portal.name',      'DHENUHAAT', 'धेनुहाट'),
 ('portal.tagline',   'Dairy Animal E-Commerce Portal', 'डेयरी पशु ई-कॉमर्स पोर्टल'),
 ('portal.powered',   'Powered by ICAR-NDRI, Karnal', 'भा.कृ.अनु.प.-एन.डी.आर.आई., करनाल द्वारा संचालित'),
 ('hero.title',       'Your Complete Digital Marketplace for Dairy Farming', 'डेयरी फार्मिंग के लिए आपका संपूर्ण डिजिटल बाज़ार'),
 ('hero.subtitle',    'Discover quality dairy animals, trusted livestock suppliers, and essential veterinary inputs certified by ICAR–NDRI, Karnal with end-to-end breed-purity traceability.', 'आईसीएआर-एनडीआरआई, करनाल द्वारा प्रमाणित गुणवत्तापूर्ण डेयरी पशु, विश्वसनीय आपूर्तिकर्ता और आवश्यक पशु-चिकित्सा इनपुट खोजें।'),
 ('hero.search_placeholder', 'Search Animals, essentials and more...', 'पशु, आवश्यक वस्तुएँ और अधिक खोजें...'),
 ('hero.image',       '/assets/img/hero.jpg', NULL),
 ('director.title',   'Director''s Message', 'निदेशक का संदेश'),
 ('director.name',    'Dr. Dheer Singh (FNA, INSA, FNASc, FNAAS)', 'डॉ. धीर सिंह (FNA, INSA, FNASc, FNAAS)'),
 ('director.designation', 'Director, ICAR–National Dairy Research Institute, Karnal, Haryana', 'निदेशक, भा.कृ.अनु.प.–राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल, हरियाणा'),
 ('director.photo',   '', NULL),
 ('director.message', 'Aligned with the vision of Viksit Bharat and the Government of India''s digital transformation initiatives, ICAR-NDRI has developed DhenuHaat – Dairy Animals E-Commerce Portal, an innovative digital platform designed to connect dairy farmers, livestock buyers, sellers, entrepreneurs and dairy input suppliers across India. I encourage dairy farmers, livestock traders, entrepreneurs, start-ups and industry stakeholders to actively utilise DhenuHaat and become part of India''s growing digital dairy ecosystem.', 'विकसित भारत के विज़न और भारत सरकार की डिजिटल परिवर्तन पहलों के अनुरूप, आईसीएआर-एनडीआरआई ने धेनुहाट – डेयरी पशु ई-कॉमर्स पोर्टल विकसित किया है, जो देश भर के डेयरी किसानों, पशुधन खरीदारों, विक्रेताओं, उद्यमियों और डेयरी इनपुट आपूर्तिकर्ताओं को जोड़ने के लिए बनाया गया एक नवोन्मेषी डिजिटल मंच है। मैं डेयरी किसानों, पशुधन व्यापारियों, उद्यमियों, स्टार्ट-अप और उद्योग के हितधारकों से धेनुहाट का सक्रिय रूप से उपयोग करने और भारत के बढ़ते डिजिटल डेयरी पारितंत्र का हिस्सा बनने का आह्वान करता हूँ।'),
 ('inputs.kicker',    'कृषि व पशु इनपुट (DAIRY FARM INPUTS)', NULL),
 ('inputs.title',     'NDRI Certified Inputs & Farm Equipment', 'एनडीआरआई प्रमाणित इनपुट एवं फार्म उपकरण'),
 ('inputs.subtitle',  'Direct e-commerce ordering with laboratory batch authenticity certificates', 'प्रयोगशाला बैच प्रामाणिकता प्रमाणपत्र के साथ सीधे ऑर्डर'),
 ('animals.kicker',   'सत्यापित पशु सूची (VERIFIED LIVESTOCK LISTINGS)', NULL),
 ('animals.title',    'Featured Elite Dairy Animals', 'चयनित उत्कृष्ट डेयरी पशु'),
 ('animals.subtitle', 'Pre-inspected by government veterinarians with official NDRI breed-purity certificates.', 'सरकारी पशु-चिकित्सकों द्वारा पूर्व-निरीक्षित, आधिकारिक एनडीआरआई नस्ल-शुद्धता प्रमाणपत्र सहित।'),
 ('cert.kicker',      'आधिकारिक पशु चिकित्सा एवं नस्ल प्रमाणन', NULL),
 ('cert.title',       'Official NDRI Breed Purity Certification', 'आधिकारिक एनडीआरआई नस्ल शुद्धता प्रमाणन'),
 ('cert.subtitle',    'Ensure peace of mind with verifiable digital certificates signed by accredited ICAR-NDRI officers. Protects buyers and adds value to every indigenous animal.', 'मान्यता प्राप्त आईसीएआर-एनडीआरआई अधिकारियों द्वारा हस्ताक्षरित सत्यापन-योग्य डिजिटल प्रमाणपत्र।'),
 ('cert.image',       '/assets/img/vet.jpg', NULL),
 ('cert.note',        'Digital certificates are tamper-proof, digitally signed under the Information Technology Act, 2000.', 'डिजिटल प्रमाणपत्र छेड़छाड़-रोधी हैं और सूचना प्रौद्योगिकी अधिनियम, 2000 के अंतर्गत डिजिटल रूप से हस्ताक्षरित हैं।'),
 ('sell.kicker',      'विक्रेता व आपूर्तिकर्ता पंजीकरण (JOIN THE NATIONAL NETWORK)', NULL),
 ('sell.title',       'Sell your Animals and Dairy Inputs', 'अपने पशु एवं डेयरी इनपुट बेचें'),
 ('sell.subtitle',    'Connect directly with verified progressive dairy farmers, Gaushalas and cooperative federations nationwide. Zero listing commission for registered indigenous cattle breeders.', 'देश भर के सत्यापित प्रगतिशील डेयरी किसानों, गौशालाओं और सहकारी संघों से सीधे जुड़ें।'),
 ('sell.points',      'Direct Buyer Contact|Free NDRI Breed Purity Tagging|Pan-India Reach', 'सीधा खरीदार संपर्क|निःशुल्क एनडीआरआई नस्ल-शुद्धता टैगिंग|अखिल भारतीय पहुँच'),
 ('footer.about',     'The premier national research institution for dairy development, certified elite germplasm dissemination, milk genomic profiling, and certified livestock inputs.', 'डेयरी विकास, प्रमाणित उत्कृष्ट जर्मप्लाज्म प्रसार, दुग्ध जीनोमिक प्रोफाइलिंग एवं प्रमाणित पशुधन इनपुट के लिए प्रमुख राष्ट्रीय अनुसंधान संस्थान।'),
 ('footer.address',   'GT Road, Karnal, Haryana - 132001, India', 'जी.टी. रोड, करनाल, हरियाणा - 132001, भारत'),
 ('footer.helpline',  '1800-180-NDRI', NULL),
 ('footer.email',     'marketplace@ndri.res.in', NULL),
 ('footer.hours',     'Mon-Sat: 09:00 - 17:30 IST', 'सोम-शनि: 09:00 - 17:30 IST'),
 ('footer.copyright', '© 2025 ICAR - National Dairy Research Institute, Karnal. All Rights Reserved.', '© 2025 भा.कृ.अनु.प. - राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल। सर्वाधिकार सुरक्षित।'),
 ('footer.last_updated', '24 Oct 2025', NULL),
 ('social.instagram', 'https://www.instagram.com/', NULL),
 ('social.facebook',  'https://www.facebook.com/', NULL),
 ('social.x',         'https://x.com/', NULL),
 ('social.youtube',   'https://www.youtube.com/', NULL),
 ('extension.title',  'NDRI Extension Desk', 'एनडीआरआई विस्तार डेस्क'),
 ('extension.text',   'Need urgent assistance with listings, breed-purity certification or enquiries? Contact the field officer desk.', 'सूची, नस्ल-शुद्धता प्रमाणन या पूछताछ में सहायता चाहिए? फील्ड अधिकारी डेस्क से संपर्क करें।'),
 ('gold.price',       '100', NULL),
 ('gold.period_days', '30', NULL),
 ('gold.points_threshold', '100', NULL),
 ('referral.points',  '25', NULL),
 ('listing.points',   '10', NULL),
 ('listing.days',     '15', NULL),
 ('certificate.fee',  '1000', NULL),
 ('order.gst_percent','5', NULL),
 ('order.delivery_fee','150', NULL),
 ('checkout.guarantee','Damaged sacks, broken seal caps, or temperature deviations reported on delivery will be replaced immediately at zero expense.', 'डिलीवरी पर क्षतिग्रस्त बोरे, टूटी सील या तापमान विचलन की सूचना देने पर तुरंत निःशुल्क बदला जाएगा।'),
 ('checkout.assist_name','Er. Mahender Verma', NULL),
 ('checkout.assist_photo','/assets/img/avatar.svg', NULL),
 ('store.kicker',     'ICAR-NDRI Certified E-Store', 'आईसीएआर-एनडीआरआई प्रमाणित ई-स्टोर'),
 ('store.kicker_hi',  'प्रमाणित पशु पोषण, पशु औषधि एवं दुग्ध उपकरण', NULL),
 ('store.title',      'Dairy Inputs and Machinery', 'डेयरी इनपुट एवं मशीनरी'),
 ('store.subtitle',   'Directly sourced feeds, mineral mixtures, veterinary essentials and dairy machinery with batch authenticity certification. Order online; pay Cash on Delivery or directly to the supplier.', 'बैच प्रामाणिकता प्रमाणपत्र के साथ सीधे प्राप्त आहार, खनिज मिश्रण, पशु-चिकित्सा सामग्री एवं डेयरी मशीनरी। ऑनलाइन ऑर्डर करें; डिलीवरी पर या सीधे आपूर्तिकर्ता को भुगतान करें।'),
 ('store.guarantee_title', 'NDRI Quality Guarantee', 'एनडीआरआई गुणवत्ता गारंटी'),
 ('store.guarantee_text',  'Every batch of feed, mineral mixture and veterinary input is tested at NDRI Central Referral Laboratories before dispatch.', 'आहार, खनिज मिश्रण और पशु-चिकित्सा इनपुट का प्रत्येक बैच प्रेषण से पूर्व एनडीआरआई केंद्रीय रेफरल प्रयोगशाला में परीक्षित होता है।'),
 ('trust.1.title',    'ICAR-NDRI Accredited', 'आईसीएआर-एनडीआरआई मान्यता प्राप्त'),
 ('trust.1.text',     'Every batch formulated according to Indian Council of Agricultural Research nutritional standards.', 'प्रत्येक बैच भारतीय कृषि अनुसंधान परिषद के पोषण मानकों के अनुसार तैयार।'),
 ('trust.2.title',    'Batch Test Certificate', 'बैच परीक्षण प्रमाणपत्र'),
 ('trust.2.text',     'Free NDRI Feed Analytical Lab certificate (fatty acid profile, moisture index, microbiological assay) with every order.', 'प्रत्येक ऑर्डर के साथ निःशुल्क एनडीआरआई फीड विश्लेषण प्रयोगशाला प्रमाणपत्र।'),
 ('trust.3.title',    'Cash on Delivery', 'डिलीवरी पर नकद'),
 ('trust.3.text',     'Pay the supplier at your farm gate after inspecting the consignment. Kisan identity verified at checkout.', 'खेप की जाँच के बाद अपने फार्म गेट पर आपूर्तिकर्ता को भुगतान करें।'),
 ('checkout.title',   'ICAR–NDRI Unified Buyer Checkout', 'आईसीएआर-एनडीआरआई एकीकृत क्रेता चेकआउट'),
 ('checkout.subtitle','Official portal for high-purity feed supplements, veterinary inputs and licensed dairy machinery.', 'उच्च शुद्धता आहार पूरक, पशु-चिकित्सा इनपुट एवं लाइसेंस प्राप्त डेयरी मशीनरी हेतु आधिकारिक पोर्टल।'),
 ('detail.assurance_title', 'ICAR-NDRI Direct Seller Assurance', 'आईसीएआर-एनडीआरआई प्रत्यक्ष विक्रेता आश्वासन'),
 ('detail.assurance_text',  'All livestock listings follow the portal''s transparency standards. Price, payment and delivery are settled directly between buyer and seller; NDRI provides breed-purity certification and dispute mediation only.', 'सभी पशुधन सूचियाँ पोर्टल के पारदर्शिता मानकों का पालन करती हैं। मूल्य, भुगतान और डिलीवरी क्रेता-विक्रेता के बीच सीधे तय होती है।'),
 ('buy.title',        'Verified Dairy Animals', 'सत्यापित डेयरी पशु'),
 ('buy.subtitle',     'Strictly authenticated with NDRI breed-purity clearance and verified seller identity.', 'एनडीआरआई नस्ल-शुद्धता मंज़ूरी और सत्यापित विक्रेता पहचान के साथ।'),
 ('pledge.title',     'NDRI Breeder Quality Pledge', 'एनडीआरआई प्रजनक गुणवत्ता प्रतिज्ञा'),
 ('pledge.text',      'All listings carrying the NDRI Breed Purity Certificate are eligible for NDRI-backed buyer dispute mediation and free follow-up breed verification.', 'एनडीआरआई नस्ल-शुद्धता प्रमाणपत्र वाली सभी सूचियाँ एनडीआरआई-समर्थित विवाद मध्यस्थता के लिए पात्र हैं।');

INSERT INTO research_centres (title, title_hi, image_url, link, sort_order) VALUES
 ('Animal Breeding Research Centre', 'पशु प्रजनन अनुसंधान केंद्र', '/assets/img/rc-breeding.jpg', '/kms/animal-breeding-research-centre', 1),
 ('Livestock Research Centre', 'पशुधन अनुसंधान केंद्र', '/assets/img/rc-livestock.jpg', '/kms/livestock-research-centre', 2),
 ('Referral Lab', 'रेफरल प्रयोगशाला', '/assets/img/rc-referral.jpg', '/kms/referral-lab', 3),
 ('Consultancy Lab', 'परामर्श प्रयोगशाला', '/assets/img/rc-consultancy.jpg', '/kms/consultancy-lab', 4);

INSERT INTO product_categories (slug, label, label_hi, description, icon, sort_order) VALUES
 ('animals',    'Animals', 'पशु', 'Verified cows, buffaloes & heifers', 'cow', 1),
 ('feed',       'Feed', 'पशु आहार', 'Compound feed, bypass fat, mineral mixtures', 'wheat', 2),
 ('veterinary', 'Veterinary Medicine / Supplements', 'पशु चिकित्सा / पूरक', 'Mastitis kits, anthelmintics, vaccines', 'pill', 3),
 ('other',      'Other', 'अन्य', 'Tags, applicators, fodder seeds', 'box', 4),
 ('equipment',  'Dairy Equipment & Machinery', 'डेयरी उपकरण एवं मशीनरी', 'Milking machines, chaff cutters, cans', 'machine', 5);

INSERT INTO breeds (name, name_hi, animal_type, sort_order) VALUES
 ('Sahiwal', 'साहीवाल', 'cow', 1), ('Gir', 'गीर गाय', 'cow', 2), ('Red Sindhi', 'लाल सिंधी', 'cow', 3),
 ('Tharparkar', 'थारपारकर', 'cow', 4), ('Hariana', 'हरियाणा', 'cow', 5), ('Crossbred HF / Jersey', 'संकर एचएफ / जर्सी', 'cow', 6),
 ('Murrah', 'मुर्रा भैंस', 'buffalo', 7), ('Nili-Ravi', 'नीली रावी', 'buffalo', 8), ('Jaffarabadi', 'जाफराबादी', 'buffalo', 9);

INSERT INTO regions (state, state_hi, district, sort_order) VALUES
 ('Haryana','हरियाणा','Karnal',1),('Haryana','हरियाणा','Rohtak',2),('Haryana','हरियाणा','Hisar',3),('Haryana','हरियाणा','Kurukshetra',4),
 ('Punjab','पंजाब','Ludhiana',5),('Punjab','पंजाब','Amritsar',6),('Rajasthan','राजस्थान','Alwar',7),('Rajasthan','राजस्थान','Jaipur',8),
 ('Uttar Pradesh','उत्तर प्रदेश','Meerut',9),('Gujarat','गुजरात','Anand',10),('Gujarat','गुजरात','Junagadh',11);

INSERT INTO faqs (question, question_hi, answer, answer_hi, sort_order) VALUES
 ('Does the portal handle animal payments?', 'क्या पोर्टल पशु भुगतान संभालता है?', 'No. For livestock the portal is an enquiry / lead-generation platform only. Price, payment and delivery are settled directly between buyer and seller.', 'नहीं। पशुधन के लिए पोर्टल केवल पूछताछ मंच है। मूल्य, भुगतान और डिलीवरी खरीदार और विक्रेता के बीच सीधे तय होती है।', 1),
 ('How long does an animal listing stay active?', 'पशु सूची कितने दिन सक्रिय रहती है?', '15 days. After that the seller must re-upload the animal to keep it visible.', '15 दिन। इसके बाद विक्रेता को पशु पुनः अपलोड करना होगा।', 2),
 ('What is the NDRI Breed Purity Certificate?', 'एनडीआरआई नस्ल शुद्धता प्रमाणपत्र क्या है?', 'An official breed-authenticity certificate issued by ICAR-NDRI. Sellers apply, pay the fee, and the certificate is issued after evaluation.', 'आईसीएआर-एनडीआरआई द्वारा जारी आधिकारिक नस्ल-प्रामाणिकता प्रमाणपत्र।', 3),
 ('How do reward points work?', 'रिवॉर्ड पॉइंट कैसे काम करते हैं?', 'Share your referral code: each friend who joins gives you 25 points; each new listing gives 10. On reaching 100 points they are redeemed automatically for a free Gold period and the balance resets to 0.', 'अपना रेफरल कोड साझा करें: प्रत्येक नए सदस्य पर 25 अंक; हर नई सूची पर 10 अंक। 100 अंक होते ही वे स्वतः निःशुल्क गोल्ड अवधि में भुना लिए जाते हैं और शेष 0 हो जाता है।', 4),
 ('What is the Express Animal Deal?', 'एक्सप्रेस एनिमल डील क्या है?', 'The Express Animal Deal is NDRI Gold: ₹100 for 30 days (or free when you redeem 100 reward points). While Gold is active, press “Add to Deal” on any of your listings to place it at the top of search results.', 'एक्सप्रेस एनिमल डील ही एनडीआरआई गोल्ड है: ₹100 में 30 दिन (या 100 रिवॉर्ड अंक भुनाकर निःशुल्क)। गोल्ड सक्रिय रहते हुए अपनी किसी भी सूची पर “डील में जोड़ें” दबाकर उसे खोज में शीर्ष पर रखें।', 5),
 ('How do I pay for dairy inputs?', 'डेयरी इनपुट का भुगतान कैसे करें?', 'Only two things are paid on the portal (Razorpay): NDRI Gold (= Express Animal Deal) and the Breed Purity Certificate fee. Dairy inputs are paid Cash on Delivery or directly to the supplier by the method the supplier states (for example a UPI QR code on the supplier's website); animals are settled directly with the seller.', 'पोर्टल पर केवल दो भुगतान होते हैं (रेज़रपे): एनडीआरआई गोल्ड (= एक्सप्रेस एनिमल डील) और नस्ल शुद्धता प्रमाण-पत्र शुल्क। डेयरी इनपुट का भुगतान कैश ऑन डिलीवरी या सीधे आपूर्तिकर्ता को उसके बताए तरीके से (जैसे आपूर्तिकर्ता की वेबसाइट पर UPI QR कोड) किया जाता है; पशुओं का भुगतान सीधे विक्रेता से तय होता है।', 6),
 ('Is the portal bilingual?', 'क्या पोर्टल द्विभाषी है?', 'Yes, English and Hindi. Content translation is being integrated via Bhashini.', 'हाँ, अंग्रेज़ी और हिन्दी।', 7);

INSERT INTO static_pages (slug, title, title_hi, body) VALUES
 ('privacy', 'Privacy Policy', 'गोपनीयता नीति', 'DHENUHAAT, operated by ICAR-NDRI, Karnal, is committed to protecting the privacy of its users in accordance with the Guidelines for Indian Government Websites (GIGW 3.0) and applicable data-protection law.\n\nWe collect only the information necessary to provide the service: your name, contact details, farm/animal particulars and order records for dairy inputs. We do not sell personal data to third parties.\n\nPersonal information is used to verify your identity (OTP), facilitate enquiries between buyers and sellers, process input orders, and issue breed-purity certificates.\n\nReasonable technical and organisational safeguards are in place. You may request access to, correction of, or deletion of your personal data by contacting the portal administrator.'),
 ('terms', 'Terms & Conditions', 'नियम एवं शर्तें', 'By using DHENUHAAT you agree to these terms. The portal is a facilitation platform of ICAR-NDRI, Karnal.\n\nFor livestock, the portal provides lead-generation and enquiry services only. All animal orders, payments, delivery and transactions are carried out directly between the buyer and the seller, without involvement of the portal.\n\nFor dairy inputs and machinery, ordering is provided on the portal; payment, fulfilment, delivery, cancellation and returns are managed by the respective supplier.\n\nListings remain active for 15 days and must be re-uploaded thereafter. Sellers are responsible for the accuracy of their listings.'),
 ('copyright', 'Copyright Policy', 'कॉपीराइट नीति', 'Material on this portal is the property of ICAR-National Dairy Research Institute, Karnal, unless otherwise stated.\n\nContent may be reproduced free of charge for non-commercial purposes with correct attribution. Reproduction for commercial purposes requires prior written permission.'),
 ('hyperlinking', 'Hyperlinking Policy', 'हाइपरलिंकिंग नीति', 'We do not object to you linking directly to information hosted on this portal, and no prior permission is required.\n\nWe do not permit our pages to be loaded into frames on your site. Our pages must load into the user''s newly opened browser window.'),
 ('accessibility', 'Accessibility Statement', 'सुगम्यता वक्तव्य', 'This portal is committed to accessibility in line with GIGW 3.0 and WCAG 2.1 Level AA.\n\nFeatures include adjustable text size, a high-contrast mode, keyboard navigability, and descriptive labels for controls.\n\nIf you face any difficulty accessing content, please contact the portal administrator so we can assist and improve.'),
 ('disclaimer', 'Disclaimer', 'अस्वीकरण', 'While every effort is made to keep information accurate and up to date, ICAR-NDRI does not warrant the completeness or accuracy of listings created by sellers.\n\nThe portal is not a party to livestock transactions and bears no responsibility for dealings carried out directly between buyers and sellers.'),
 ('about-ndri', 'About ICAR-NDRI', 'भा.कृ.अनु.प.-एनडीआरआई के बारे में', 'The ICAR-National Dairy Research Institute (NDRI), Karnal, is India''s premier research institution for dairy development, a Deemed-to-be University under the Indian Council of Agricultural Research, Government of India.\n\nNDRI works on elite germplasm dissemination, milk genomic profiling, dairy cattle and buffalo improvement, and certified livestock inputs.\n\nDHENUHAAT is NDRI''s digital marketplace connecting dairy animal sellers, farmers and input suppliers with full breed-purity assurance.'),
 ('about', 'About DHENUHAAT', 'धेनुहाट के बारे में', 'DHENUHAAT is the Dairy Animal E-Commerce Portal of ICAR-National Dairy Research Institute, Karnal. It connects dairy animal sellers, farmers (buyers) and animal-input suppliers on a single platform.\n\nFor livestock, the portal is a lead-generation and enquiry platform: animal orders, payments and delivery are carried out directly between buyer and seller, without involvement of the portal. For dairy inputs and machinery, the portal provides online ordering; payment, fulfilment and delivery are managed by the respective supplier.'),
 ('help', 'Help & Support', 'सहायता एवं समर्थन', 'Toll-Free Helpline: 1800-180-NDRI (Mon–Sat, 09:00–17:30 IST).\n\nEmail: marketplace@ndri.res.in\n\nSellers can list animals, apply for breed-purity certificates and manage enquiries from the seller dashboard. Buyers can enquire about animals and order dairy inputs (COD).');

INSERT INTO kms_resources (kind, title, title_hi, description, url, published_on, sort_order) VALUES
 ('blog',  'Feeding management of Sahiwal cows in early lactation', 'प्रारंभिक दुग्धकाल में साहीवाल गायों का आहार प्रबंधन', 'Balanced ration, bypass fat and mineral supplementation guidelines from NDRI Animal Nutrition Division.', '#', '2026-06-02', 1),
 ('video', 'Clean milk production: hygienic milking practices', 'स्वच्छ दुग्ध उत्पादन: स्वच्छ दुहाई पद्धतियाँ', 'Step-by-step video on udder preparation, teat dipping and milking machine hygiene.', '#', '2026-05-18', 2),
 ('audio', 'Kisan advisory: heat stress management in buffaloes', 'किसान सलाह: भैंसों में ऊष्मा तनाव प्रबंधन', 'Hindi audio advisory for summer management of Murrah buffaloes.', '#', '2026-04-30', 3),
 ('guide', 'ICAR-NDRI breed standards for indigenous cattle', 'देशी गौवंश के लिए आईसीएआर-एनडीआरआई नस्ल मानक', 'Phenotypic descriptors used in NDRI breed-purity evaluation.', '#', '2026-03-12', 4),
 ('blog',  'Calf rearing: colostrum feeding and deworming schedule', 'बछड़ा पालन: खीस पिलाना और कृमिनाशन', 'Practical calendar for the first 90 days.', '#', '2026-02-20', 5),
 ('video', 'Fodder planning: Berseem and Oat for winter', 'चारा योजना: सर्दियों के लिए बरसीम और जई', 'Seed rate, sowing time and cutting schedule.', '#', '2026-01-15', 6);

-- Real placeholder photography for existing demo rows (replace with NDRI media).
UPDATE animals SET photo_url='/assets/img/cow-sahiwal.jpg'  WHERE ear_tag='HR-KNL-4092';
UPDATE animals SET photo_url='/assets/img/buffalo-murrah.jpg' WHERE ear_tag='MUR-NDRI-301';
UPDATE animals SET photo_url='/assets/img/cow-gir.jpg'      WHERE ear_tag='GIR-GUJ-112';
UPDATE animals SET photo_url='/assets/img/cow-sahiwal-2.jpg' WHERE ear_tag='HR-KNL-8841';
UPDATE animals SET photo_url='/assets/img/cow-gir-2.jpg'    WHERE ear_tag='GJ-GIR-1102';
UPDATE animals SET photo_url='/assets/img/buffalo-murrah-2.jpg' WHERE ear_tag='MUR-HS-449';
UPDATE products SET image_url='/assets/img/p-bypass-fat.svg'  WHERE batch='NDRI-BF-884';
UPDATE products SET image_url='/assets/img/p-mineral.svg'     WHERE batch='MM-HAR-1029';
UPDATE products SET image_url='/assets/img/p-tonic.svg'       WHERE batch='HERB-GL-220';
UPDATE products SET image_url='/assets/img/p-mastitis-kit.svg' WHERE batch='MST-CK-551';
UPDATE products SET image_url='/assets/img/p-vaccine.svg'     WHERE batch='VAC-FH-220';
UPDATE products SET image_url='/assets/img/p-milking-machine.jpg' WHERE batch='MM-ELEC-10';
UPDATE products SET image_url='/assets/img/p-milk-can.svg'    WHERE batch='SS-CAN-40';
UPDATE products SET image_url='/assets/img/p-ear-tag.svg'     WHERE batch='TAG-APP-1';
UPDATE products SET image_url='/assets/img/p-berseem.jpg'     WHERE batch='SEED-BRS-10';

INSERT INTO animal_media (animal_id, url, kind, label, sort_order)
SELECT id, '/assets/img/cow-sahiwal.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='HR-KNL-4092'
UNION ALL SELECT id, '/assets/img/cow-sahiwal-2.jpg', 'photo', 'Side', 2 FROM animals WHERE ear_tag='HR-KNL-4092'
UNION ALL SELECT id, '/assets/img/calf.jpg', 'photo', 'Calf', 3 FROM animals WHERE ear_tag='HR-KNL-4092'
UNION ALL SELECT id, '/assets/img/buffalo-murrah.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='MUR-NDRI-301'
UNION ALL SELECT id, '/assets/img/buffalo-murrah-2.jpg', 'photo', 'Side', 2 FROM animals WHERE ear_tag='MUR-NDRI-301'
UNION ALL SELECT id, '/assets/img/cow-gir.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='GIR-GUJ-112'
UNION ALL SELECT id, '/assets/img/cow-gir-2.jpg', 'photo', 'Side', 2 FROM animals WHERE ear_tag='GIR-GUJ-112';

-- Gallery photos for the all-breed demo listings (closest existing breed photography).
INSERT INTO animal_media (animal_id, url, kind, label, sort_order)
SELECT id, '/assets/img/cow-gir.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='RS-KNL-5501'
UNION ALL SELECT id, '/assets/img/cow-gir-2.jpg', 'photo', 'Side', 2 FROM animals WHERE ear_tag='RS-KNL-5501'
UNION ALL SELECT id, '/assets/img/cow-field.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='TP-JPR-2207'
UNION ALL SELECT id, '/assets/img/cow-field.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='HN-RTK-3310'
UNION ALL SELECT id, '/assets/img/cow-hf.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='HF-LDH-7720'
UNION ALL SELECT id, '/assets/img/buffalo-murrah.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='NR-AMR-8812'
UNION ALL SELECT id, '/assets/img/buffalo-murrah-2.jpg', 'photo', 'Side', 2 FROM animals WHERE ear_tag='NR-AMR-8812'
UNION ALL SELECT id, '/assets/img/buffalo-murrah-2.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='JF-JND-9903'
UNION ALL SELECT id, '/assets/img/cow-sahiwal-2.jpg', 'photo', 'Front', 1 FROM animals WHERE ear_tag='RS-KNL-5590'
UNION ALL SELECT id, '/assets/img/calf.jpg', 'photo', 'Calf', 2 FROM animals WHERE ear_tag='RS-KNL-5590';

-- Subscription plan copy
INSERT IGNORE INTO site_content (k, v, v_hi) VALUES
('plan.free.features', 'List dairy animals (enquiry only, 15-day validity)|Apply for NDRI Breed Purity Certificates|Receive buyer enquiries directly|Earn reward points on listings and referrals', 'पशु सूचीबद्ध करें (केवल पूछताछ, 15 दिन वैधता)|NDRI नस्ल शुद्धता प्रमाणपत्र के लिए आवेदन|खरीदारों की पूछताछ सीधे प्राप्त करें|सूची व रेफरल पर रिवॉर्ड अंक'),
('plan.gold.features', 'Express Animal Deal: add any of your active listings for top placement in search|Express Deal badge on those listings|Gold verified-seller badge|Dedicated NDRI Extension Desk support', 'एक्सप्रेस एनिमल डील: अपनी किसी भी सक्रिय सूची को खोज में शीर्ष स्थान दें|उन सूचियों पर एक्सप्रेस डील बैज|गोल्ड सत्यापित-विक्रेता बैज|समर्पित NDRI विस्तार डेस्क सहायता');

-- Supplier payment instructions shown at checkout (fill only where empty)
UPDATE products SET supplier_url='https://example-dairy-machines.in/pay', payment_info='UPI QR code on our website or Cash on Delivery', payment_info_hi='हमारी वेबसाइट पर UPI QR कोड या कैश ऑन डिलीवरी' WHERE batch='MM-ELEC-10' AND payment_info IS NULL;
UPDATE products SET payment_info='Cash on Delivery only', payment_info_hi='केवल कैश ऑन डिलीवरी' WHERE batch IN ('VAC-FH-220','SEED-BRS-10') AND payment_info IS NULL;

-- Director's Message (official text received 2026-12-14; Hindi machine-assisted, to be proofread by NDRI Hindi cell)
INSERT IGNORE INTO static_pages (slug, title, title_hi, body, body_hi) VALUES
 ('director-message', 'Director''s Message', 'निदेशक का संदेश', 'ICAR–National Dairy Research Institute (ICAR-NDRI), Karnal, is a premier institution committed to advancing India''s dairy sector through innovative technologies, scientific research and farmer-centric initiatives that enhance dairy productivity, animal health, entrepreneurship and farmers'' welfare.\n\nThe Government of India has placed increasing emphasis on the development of the animal husbandry and dairy sectors through enhanced budgetary support, entrepreneurship promotion, start-up development and initiatives aimed at strengthening livestock-based livelihoods. With growing opportunities in dairy entrepreneurship and the establishment of new dairy enterprises, the demand for quality dairy animals, reliable input supplies and accessible marketing platforms has increased considerably. Recognising these emerging needs of farmers, entrepreneurs and other dairy stakeholders, ICAR-NDRI has taken an important step towards providing an integrated digital marketplace.\n\nAligned with the vision of Viksit Bharat and the Government of India''s digital transformation initiatives, ICAR-NDRI has developed DhenuHaat – Dairy Animals E-Commerce Portal, an innovative digital platform designed to connect dairy farmers, livestock buyers, sellers, entrepreneurs and dairy input suppliers across India.\n\nDhenuHaat aims to provide a pan-India digital marketplace for buying and selling cattle and buffaloes, facilitating access to quality dairy animals, wider markets and essential dairy inputs. The platform will also enable dairy industries, entrepreneurs and input suppliers to showcase their products, expand their businesses and connect directly with potential customers nationwide.\n\nI firmly believe that this initiative will strengthen market linkages, enhance transparency, promote dairy entrepreneurship, create new business opportunities and contribute towards a more efficient, profitable and digitally empowered dairy sector.\n\nI encourage dairy farmers, livestock traders, entrepreneurs, start-ups and industry stakeholders to actively utilise DhenuHaat and become part of India''s growing digital dairy ecosystem.\n\nDr. Dheer Singh (FNA, INSA, FNASc, FNAAS)\n\nDirector, ICAR–National Dairy Research Institute, Karnal, Haryana', 'भा.कृ.अनु.प.–राष्ट्रीय डेयरी अनुसंधान संस्थान (आईसीएआर-एनडीआरआई), करनाल एक अग्रणी संस्थान है, जो नवोन्मेषी प्रौद्योगिकियों, वैज्ञानिक अनुसंधान और किसान-केंद्रित पहलों के माध्यम से भारत के डेयरी क्षेत्र को आगे बढ़ाने के लिए प्रतिबद्ध है, जिनसे डेयरी उत्पादकता, पशु स्वास्थ्य, उद्यमिता और किसानों के कल्याण में वृद्धि होती है।\n\nभारत सरकार ने बढ़े हुए बजटीय सहयोग, उद्यमिता संवर्धन, स्टार्ट-अप विकास तथा पशुधन-आधारित आजीविका को सुदृढ़ करने की पहलों के माध्यम से पशुपालन और डेयरी क्षेत्रों के विकास पर निरंतर अधिक बल दिया है। डेयरी उद्यमिता में बढ़ते अवसरों और नए डेयरी उद्यमों की स्थापना के साथ गुणवत्तापूर्ण दुधारू पशुओं, विश्वसनीय इनपुट आपूर्ति और सुलभ विपणन मंचों की माँग में उल्लेखनीय वृद्धि हुई है। किसानों, उद्यमियों और अन्य डेयरी हितधारकों की इन उभरती आवश्यकताओं को पहचानते हुए आईसीएआर-एनडीआरआई ने एक एकीकृत डिजिटल बाज़ार उपलब्ध कराने की दिशा में एक महत्वपूर्ण कदम उठाया है।\n\nविकसित भारत के विज़न और भारत सरकार की डिजिटल परिवर्तन पहलों के अनुरूप, आईसीएआर-एनडीआरआई ने धेनुहाट – डेयरी पशु ई-कॉमर्स पोर्टल विकसित किया है, जो देश भर के डेयरी किसानों, पशुधन खरीदारों, विक्रेताओं, उद्यमियों और डेयरी इनपुट आपूर्तिकर्ताओं को जोड़ने के लिए बनाया गया एक नवोन्मेषी डिजिटल मंच है।\n\nधेनुहाट का उद्देश्य गाय और भैंस की खरीद-बिक्री के लिए एक अखिल भारतीय डिजिटल बाज़ार उपलब्ध कराना है, जिससे गुणवत्तापूर्ण दुधारू पशुओं, व्यापक बाज़ारों और आवश्यक डेयरी इनपुट तक पहुँच सुगम हो। यह मंच डेयरी उद्योगों, उद्यमियों और इनपुट आपूर्तिकर्ताओं को अपने उत्पाद प्रदर्शित करने, अपना व्यवसाय बढ़ाने और देश भर के संभावित ग्राहकों से सीधे जुड़ने में भी सक्षम बनाएगा।\n\nमुझे दृढ़ विश्वास है कि यह पहल बाज़ार संपर्कों को सुदृढ़ करेगी, पारदर्शिता बढ़ाएगी, डेयरी उद्यमिता को बढ़ावा देगी, नए व्यावसायिक अवसर सृजित करेगी और एक अधिक कुशल, लाभकारी तथा डिजिटल रूप से सशक्त डेयरी क्षेत्र के निर्माण में योगदान देगी।\n\nमैं डेयरी किसानों, पशुधन व्यापारियों, उद्यमियों, स्टार्ट-अप और उद्योग के हितधारकों से धेनुहाट का सक्रिय रूप से उपयोग करने और भारत के बढ़ते डिजिटल डेयरी पारितंत्र का हिस्सा बनने का आह्वान करता हूँ।\n\nडॉ. धीर सिंह (FNA, INSA, FNASc, FNAAS)\n\nनिदेशक, भा.कृ.अनु.प.–राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल, हरियाणा');
