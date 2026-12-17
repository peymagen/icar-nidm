// Generates server/db/seed_hi.sql from dict.js + the CMS fill-ins below.
// Usage: node server/db/i18n/gen.js   (then restart the API; the seed is applied on boot)
const fs = require("fs");
const path = require("path");
const dict = require("./dict.js");
const all = require("./strings.json");

const q = (s) => "'" + String(s).replace(/\\/g, "\\\\").replace(/'/g, "''") + "'";
const seen = new Set();
const missing = all.filter((s) => !dict.some(([en]) => en === s));
if (missing.length) { console.error("MISSING FROM DICT:", JSON.stringify(missing, null, 1)); process.exit(1); }

let out = `-- Hindi dictionary + Hindi fill-ins for CMS rows.
-- Generated file. Fully idempotent: applied on EVERY API start (see server/src/db.ts).
--   * ui_translations: INSERT IGNORE — admin edits made in the Translations tab are never overwritten.
--   * site_content / static_pages / products / product_categories / animals: Hindi is only filled where
--     the Hindi column is still empty, so admin edits win.
-- Review note: these translations were machine-authored for the prototype and should be proofread
-- by ICAR-NDRI's Hindi cell before production.

INSERT IGNORE INTO ui_translations (en, hi) VALUES
`;
const rows = [];
for (const [en, hi] of dict) {
  if (hi == null || seen.has(en)) continue;
  seen.add(en);
  rows.push(`(${q(en)}, ${q(hi)})`);
}
out += rows.join(",\n") + ";\n\n";

// ---- site_content ----------------------------------------------------------------------------
const content = {
  "checkout.assist_name": "इंजी. महेंद्र वर्मा",
  "animals.kicker": "सत्यापित पशु सूची",
  "inputs.kicker": "कृषि व पशु इनपुट",
  "sell.kicker": "विक्रेता व आपूर्तिकर्ता पंजीकरण",
  "cert.kicker": "आधिकारिक पशु चिकित्सा एवं नस्ल प्रमाणन",
  "footer.last_updated": "24 अक्टूबर 2025",
};
out += "-- site_content: fill v_hi only where empty\n";
for (const [k, v] of Object.entries(content)) {
  out += `UPDATE site_content SET v_hi=${q(v)} WHERE k=${q(k)} AND (v_hi IS NULL OR v_hi='');\n`;
}

// ---- static pages -----------------------------------------------------------------------------
const pages = {
  about: `धेनुहाट (DHENUHAAT) भा.कृ.अनु.प.-राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल का दुधारू पशु ई-कॉमर्स पोर्टल है। यह दुधारू पशु विक्रेताओं, किसानों (खरीदारों) और पशु-इनपुट आपूर्तिकर्ताओं को एक ही मंच पर जोड़ता है।

पशुधन के लिए यह पोर्टल एक लीड-जनरेशन एवं पूछताछ मंच है: पशुओं के ऑर्डर, भुगतान और डिलीवरी खरीदार और विक्रेता के बीच सीधे, पोर्टल की भागीदारी के बिना, होती है। डेयरी इनपुट और मशीनरी के लिए पोर्टल ऑनलाइन ऑर्डर की सुविधा देता है; भुगतान, आपूर्ति और डिलीवरी संबंधित आपूर्तिकर्ता द्वारा प्रबंधित की जाती है।`,
  "about-ndri": `भा.कृ.अनु.प.-राष्ट्रीय डेयरी अनुसंधान संस्थान (एनडीआरआई), करनाल, डेयरी विकास के लिए भारत का प्रमुख अनुसंधान संस्थान है तथा भारतीय कृषि अनुसंधान परिषद, भारत सरकार के अंतर्गत मानित विश्वविद्यालय है।

एनडीआरआई उत्कृष्ट जर्मप्लाज्म प्रसार, दुग्ध जीनोमिक प्रोफ़ाइलिंग, दुधारू गाय-भैंस सुधार और प्रमाणित पशुधन इनपुट पर कार्य करता है।

धेनुहाट एनडीआरआई का डिजिटल बाज़ार है जो दुधारू पशु विक्रेताओं, किसानों और इनपुट आपूर्तिकर्ताओं को पूर्ण नस्ल-शुद्धता आश्वासन के साथ जोड़ता है।`,
  accessibility: `यह पोर्टल GIGW 3.0 और WCAG 2.1 स्तर AA के अनुरूप सुगम्यता के लिए प्रतिबद्ध है।

सुविधाओं में समायोज्य पाठ आकार, उच्च-कंट्रास्ट मोड, कीबोर्ड से नेविगेशन और नियंत्रणों के लिए वर्णनात्मक लेबल शामिल हैं।

यदि आपको सामग्री तक पहुँचने में कोई कठिनाई हो, तो कृपया पोर्टल प्रशासक से संपर्क करें ताकि हम सहायता कर सकें और सुधार कर सकें।`,
  copyright: `इस पोर्टल पर उपलब्ध सामग्री, जब तक अन्यथा न कहा गया हो, भा.कृ.अनु.प.-राष्ट्रीय डेयरी अनुसंधान संस्थान, करनाल की संपत्ति है।

गैर-व्यावसायिक उद्देश्यों के लिए सही श्रेय देते हुए सामग्री को निःशुल्क पुनः प्रस्तुत किया जा सकता है। व्यावसायिक उद्देश्यों के लिए पुनरुत्पादन हेतु पूर्व लिखित अनुमति आवश्यक है।`,
  disclaimer: `जानकारी को सटीक और अद्यतन रखने का हर प्रयास किया जाता है, फिर भी भा.कृ.अनु.प.-एनडीआरआई विक्रेताओं द्वारा बनाई गई लिस्टिंग की पूर्णता या सटीकता की गारंटी नहीं देता।

पोर्टल पशुधन लेन-देन का पक्ष नहीं है और खरीदारों व विक्रेताओं के बीच सीधे किए गए व्यवहार की कोई ज़िम्मेदारी नहीं लेता।`,
  help: `टोल-फ्री हेल्पलाइन: 1800-180-NDRI (सोम–शनि, 09:00–17:30 IST)।

ईमेल: marketplace@ndri.res.in

विक्रेता अपने डैशबोर्ड से पशु सूचीबद्ध कर सकते हैं, नस्ल शुद्धता प्रमाण-पत्र के लिए आवेदन कर सकते हैं और पूछताछ प्रबंधित कर सकते हैं। खरीदार पशुओं के बारे में पूछताछ कर सकते हैं और डेयरी इनपुट ऑर्डर कर सकते हैं (डिलीवरी पर नकद भुगतान)।`,
  hyperlinking: `इस पोर्टल पर उपलब्ध जानकारी से सीधे लिंक करने पर हमें कोई आपत्ति नहीं है, और इसके लिए किसी पूर्व अनुमति की आवश्यकता नहीं है।

हम अपने पृष्ठों को आपकी साइट पर फ़्रेम में लोड करने की अनुमति नहीं देते। हमारे पृष्ठ उपयोगकर्ता की नई खुली ब्राउज़र विंडो में ही लोड होने चाहिए।`,
  privacy: `भा.कृ.अनु.प.-एनडीआरआई, करनाल द्वारा संचालित धेनुहाट, भारत सरकार की वेबसाइटों के लिए दिशानिर्देश (GIGW 3.0) और लागू डेटा-संरक्षण कानून के अनुसार अपने उपयोगकर्ताओं की गोपनीयता की रक्षा के लिए प्रतिबद्ध है।

हम सेवा प्रदान करने के लिए केवल आवश्यक जानकारी एकत्र करते हैं: आपका नाम, संपर्क विवरण, फ़ार्म/पशु विवरण और डेयरी इनपुट के ऑर्डर रिकॉर्ड। हम व्यक्तिगत डेटा तृतीय पक्षों को नहीं बेचते।

व्यक्तिगत जानकारी का उपयोग आपकी पहचान सत्यापित करने (ओटीपी), खरीदारों और विक्रेताओं के बीच पूछताछ को सुगम बनाने, इनपुट ऑर्डर संसाधित करने और नस्ल शुद्धता प्रमाण-पत्र जारी करने के लिए किया जाता है।

उचित तकनीकी और संगठनात्मक सुरक्षा उपाय लागू हैं। आप पोर्टल प्रशासक से संपर्क करके अपने व्यक्तिगत डेटा तक पहुँच, सुधार या विलोपन का अनुरोध कर सकते हैं।`,
  terms: `धेनुहाट का उपयोग करके आप इन शर्तों से सहमत होते हैं। यह पोर्टल भा.कृ.अनु.प.-एनडीआरआई, करनाल का एक सुविधा मंच है।

पशुधन के लिए पोर्टल केवल लीड-जनरेशन और पूछताछ सेवाएँ प्रदान करता है। पशुओं के सभी ऑर्डर, भुगतान, डिलीवरी और लेन-देन खरीदार और विक्रेता के बीच सीधे, पोर्टल की भागीदारी के बिना, किए जाते हैं।

डेयरी इनपुट और मशीनरी के लिए ऑर्डर की सुविधा पोर्टल पर दी जाती है; भुगतान, आपूर्ति, डिलीवरी, रद्दीकरण और वापसी संबंधित आपूर्तिकर्ता द्वारा प्रबंधित की जाती है।

लिस्टिंग 15 दिनों तक सक्रिय रहती हैं और उसके बाद पुनः अपलोड करनी होती हैं। विक्रेता अपनी लिस्टिंग की सटीकता के लिए ज़िम्मेदार हैं।`,
};
out += "\n-- static_pages: Hindi body only where empty\n";
for (const [slug, body] of Object.entries(pages)) {
  out += `UPDATE static_pages SET body_hi=${q(body)} WHERE slug=${q(slug)} AND (body_hi IS NULL OR body_hi='');\n`;
}

// ---- products ----------------------------------------------------------------------------------
const products = {
  "NDRI-BF-884": ["एनडीआरआई टाइप-II बाईपास फ़ैट (25 किग्रा बैग)", "प्रारंभिक दुग्धकाल में अधिकतम ऊर्जा के लिए रूमेन-संरक्षित फ्रैक्शनेटेड पाम वसा अम्ल।", "25 किग्रा बैग"],
  "MM-HAR-1029": ["क्षेत्र-विशिष्ट चिलेटेड खनिज मिश्रण (5 किग्रा)", "क्षेत्रीय कमी दूर करने के लिए कार्बनिक रूप में बंधे जिंक, कॉपर, क्रोमियम और आयोडीन।", "5 किग्रा डिब्बा"],
  "HERB-GL-220": ["हर्बल दुग्धवर्धक एवं थन स्वास्थ्य टॉनिक (1 ली.)", "शतावरी, जीवंती और मेथी का मिश्रण जो दुग्ध-स्रावी कोशिकाओं को उत्तेजित करता है।", "1 लीटर"],
  "MST-CK-551": ["थनैला जाँच स्ट्रिप किट एवं कैलिफ़ोर्निया रिएजेंट (50 परीक्षण)", "उप-नैदानिक थनैला जाँच रिएजेंट और 4-कूप पैडल सहित रंगीन स्ट्रिप।", "50 परीक्षण"],
  "VAC-FH-220": ["एफएमडी + एचएस संयुक्त टीका (10 खुराक शीशी)", "संयुक्त तेल-सहायक टीका। शीत-श्रृंखला में प्रेषित।", "10 खुराक"],
  "MM-ELEC-10": ["सिंगल बकेट इलेक्ट्रिक मोबाइल दुग्ध-दोहन मशीन", "0.75 एचपी तेल-स्नेहित वैक्यूम पंप, खाद्य-ग्रेड 304 स्टील लाइनर। 2 वर्ष की वारंटी।", "इकाई"],
  "SS-CAN-40": ["स्टेनलेस स्टील दूध कैन (40 ली.)", "खाद्य-ग्रेड 304 स्टील, रिसाव-रोधी ढक्कन।", "इकाई"],
  "TAG-APP-1": ["पशु कान-टैग एप्लिकेटर किट", "25 खाली टैग सहित एप्लिकेटर।", "किट"],
  "SEED-BRS-10": ["बरसीम चारा बीज (मेस्कावी, 10 किग्रा)", "उच्च-प्रोटीन हरा चारा बीज, 98% अंकुरण की गारंटी।", "10 किग्रा"],
};
out += "\n-- products: Hindi name/description/unit only where empty\n";
for (const [batch, [n, d, u]] of Object.entries(products)) {
  out += `UPDATE products SET name_hi=IF(name_hi IS NULL OR name_hi='',${q(n)},name_hi), description_hi=IF(description_hi IS NULL OR description_hi='',${q(d)},description_hi), unit_hi=IF(unit_hi IS NULL OR unit_hi='',${q(u)},unit_hi) WHERE batch=${q(batch)};\n`;
}

// ---- product categories -----------------------------------------------------------------------
const cats = {
  animals: "सत्यापित गाय, भैंस एवं बाछी",
  equipment: "दुग्ध-दोहन मशीनें, चारा कटर, कैन",
  feed: "संयुक्त आहार, बाईपास फ़ैट, खनिज मिश्रण",
  other: "टैग, एप्लिकेटर, चारा बीज",
  veterinary: "थनैला किट, कृमिनाशक, टीके",
};
out += "\n-- product_categories: Hindi description only where empty\n";
for (const [slug, d] of Object.entries(cats)) {
  out += `UPDATE product_categories SET description_hi=${q(d)} WHERE slug=${q(slug)} AND (description_hi IS NULL OR description_hi='');\n`;
}

// ---- seeded animals ------------------------------------------------------------------------------
const animals = {
  "Purebred Sahiwal Dairy Cow (2nd Lactation)": "सीधे एनडीआरआई न्यूक्लियस प्रजनन झुंड से। साथ में बछिया। निःशुल्क पशु चिकित्सा परिवहन स्वास्थ्य दस्तावेज़।",
  "Elite Murrah Dairy Buffalo (3rd Lactation)": "पंजीकृत संतति-परीक्षित सांड वंश। रोहतक प्रजनक समूह।",
  "Pure Gir Heifer": "एनडीआरआई गीर सांड वीर्य से कृत्रिम गर्भाधान। जनवरी 2026 में ब्यांत अपेक्षित।",
  "Elite Sahiwal Cow (3rd Calver)": "उच्च दर्ज उत्पादन, करनाल क्षेत्र।",
  "Gir Cow (1st Calver with Heifer Calf)": "18 दिन की बछिया। सरकारी पशु चिकित्सा कार्यालय प्रमाण-पत्र।",
  "High-Yield Murrah Buffalo": "22 दिन पहले ब्यांत। पूर्ण टीकाकरण।",
};
out += "\n-- seeded demo animals: Hindi description only where empty\n";
for (const [title, d] of Object.entries(animals)) {
  out += `UPDATE animals SET description_hi=${q(d)} WHERE title=${q(title)} AND (description_hi IS NULL OR description_hi='');\n`;
}

// ---- kms_resources: fill description_hi only where empty ------------------------------------
const kmsDesc = {
  "Feeding management of Sahiwal cows in early lactation": "एनडीआरआई पशु पोषण प्रभाग के संतुलित राशन, बाईपास वसा और खनिज अनुपूरण संबंधी दिशानिर्देश।",
  "Clean milk production: hygienic milking practices": "थन की तैयारी, टीट डिपिंग और दुहाई मशीन की स्वच्छता पर चरणबद्ध वीडियो।",
  "Kisan advisory: heat stress management in buffaloes": "मुर्रा भैंसों के ग्रीष्मकालीन प्रबंधन पर हिन्दी ऑडियो सलाह।",
  "ICAR-NDRI breed standards for indigenous cattle": "एनडीआरआई नस्ल-शुद्धता मूल्यांकन में प्रयुक्त फेनोटाइपिक विवरणक।",
  "Calf rearing: colostrum feeding and deworming schedule": "पहले 90 दिनों के लिए व्यावहारिक कैलेंडर।",
  "Fodder planning: Berseem and Oat for winter": "बीज दर, बुवाई समय और कटाई कार्यक्रम।",
};
out += "\n-- kms_resources: fill description_hi only where empty\n";
for (const [title, d] of Object.entries(kmsDesc)) {
  out += `UPDATE kms_resources SET description_hi=${q(d)} WHERE title=${q(title)} AND (description_hi IS NULL OR description_hi='');\n`;
}

fs.writeFileSync(path.join(__dirname, "../seed_hi.sql"), out, "utf8");
console.log("rows", rows.length, "bytes", Buffer.byteLength(out));
