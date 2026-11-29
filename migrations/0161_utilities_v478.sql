-- v478 Utilities Ecosystem: 30-District Odisha Atlas (314 Blocks), Verified .gov.in Portals & 2026-27 Holiday/Exam Calendar
-- Strictly additive; zero loss of Bucket A owner-published data.

CREATE TABLE IF NOT EXISTS odisha_districts (
  slug TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_or TEXT NOT NULL DEFAULT '',
  division TEXT NOT NULL DEFAULT 'Central',
  hq_en TEXT NOT NULL DEFAULT '',
  hq_or TEXT NOT NULL DEFAULT '',
  area_sqkm INTEGER NOT NULL DEFAULT 0,
  subdivisions_json TEXT NOT NULL DEFAULT '[]',
  blocks_json TEXT NOT NULL DEFAULT '[]',
  tehsils_json TEXT NOT NULL DEFAULT '[]',
  rivers_en TEXT NOT NULL DEFAULT '',
  gi_tags_en TEXT NOT NULL DEFAULT '',
  collectorate_url TEXT NOT NULL DEFAULT '',
  pin_prefixes TEXT NOT NULL DEFAULT '',
  deleted_at TEXT DEFAULT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_od_dist_div ON odisha_districts (division, deleted_at);

INSERT OR IGNORE INTO odisha_districts (
  slug, name_en, name_or, division, hq_en, hq_or, area_sqkm,
  subdivisions_json, blocks_json, tehsils_json, rivers_en, gi_tags_en, collectorate_url, pin_prefixes
) VALUES
('balasore', 'Balasore', 'ବାଲେଶ୍ୱର', 'Central', 'Balasore', 'ବାଲେଶ୍ୱର', 3806, '["Balasore","Nilagiri"]', '["Bahanaga","Balasore Sadar","Baliapal","Basta","Bhograi","Jaleswar","Khaira","Nilagiri","Oupada","Remuna","Simulia","Soro"]', '["Balasore","Nilagiri"]', 'Subarnarekha, Budhabalanga, Kansbans', 'Chandipur Coast, Khirachora Gopinath', 'https://baleswar.odisha.gov.in/', '756001-756086'),
('bhadrak', 'Bhadrak', 'ଭଦ୍ରକ', 'Central', 'Bhadrak', 'ଭଦ୍ରକ', 2505, '["Bhadrak"]', '["Bant","Basudevpur","Bhadrak","Bhandaripokhari","Chandbali","Dhamnagar","Tihidi"]', '["Bhadrak"]', 'Salandi, Baitarani', 'Dhamra Port, Bhadrakali Peetha', 'https://bhadrak.odisha.gov.in/', '756100-756181'),
('cuttack', 'Cuttack', 'କଟକ', 'Central', 'Cuttack', 'କଟକ', 3932, '["Cuttack Sadar","Athagarh","Banki"]', '["Athagarh","Badamba","Banki","Banki-Dampara","Baranga","Cuttack Sadar","Kantapada","Mahanga","Narasinghpur","Niali","Nischintakoili","Salipur","Tangi-Choudwar","Tigiria"]', '["Cuttack Sadar","Athagarh","Banki"]', 'Mahanadi, Kathajodi, Birupa', 'Cuttack Rupa Tarakasi (Silver Filigree), Maniabandha Ikat', 'https://cuttack.odisha.gov.in/', '753001-754296'),
('jagatsinghpur', 'Jagatsinghpur', 'ଜଗତସିଂହପୁର', 'Central', 'Jagatsinghpur', 'ଜଗତସିଂହପୁର', 1668, '["Jagatsinghpur"]', '["Balikuda","Biridi","Erasama","Jagatsinghpur","Kujang","Naugaon","Raghunathpur","Tirtol"]', '["Jagatsinghpur"]', 'Mahanadi, Devi, Biluakhai', 'Paradip Port, Sarala Peetha', 'https://jagatsinghpur.odisha.gov.in/', '754100-754160'),
('jajpur', 'Jajpur', 'ଯାଜପୁର', 'Central', 'Panikoili / Jajpur Town', 'ଯାଜପୁର', 2899, '["Jajpur"]', '["Badachana","Bari","Binjharpur","Danagadi","Dasarathpur","Dharmasala","Jajpur","Korei","Rasulpur","Sukinda"]', '["Jajpur"]', 'Baitarani, Brahmani, Kharasrota', 'Gopalpur Tussar Fabrics, Biraja Kshetra', 'https://jajpur.odisha.gov.in/', '755001-755061'),
('kendrapara', 'Kendrapara', 'କେନ୍ଦ୍ରାପଡ଼ା', 'Central', 'Kendrapara', 'କେନ୍ଦ୍ରାପଡ଼ା', 2644, '["Kendrapara"]', '["Aul","Derabish","Garadpur","Kendrapara","Mahakalapada","Marshaghai","Pattamundai","Rajkanika","Rajnagar"]', '["Kendrapara"]', 'Brahmani, Baitarani, Luna, Chitroptala', 'Kendrapara Rasabali (GI Tag), Bhitarkanika Mangroves', 'https://kendrapara.odisha.gov.in/', '754208-754253'),
('khordha', 'Khordha', 'ଖୋର୍ଦ୍ଧା', 'Central', 'Khordha', 'ଖୋର୍ଦ୍ଧା', 2813, '["Bhubaneswar","Khordha"]', '["Balianta","Balipatna","Banpur","Begunia","Bhubaneswar","Bolagarh","Chilika","Jatni","Khordha","Tangi"]', '["Bhubaneswar","Khordha"]', 'Daya, Kuakhai, Bhargavi', 'Odisha Rasagola (Pahala), Chilika Lagoon', 'https://khordha.odisha.gov.in/', '751001-752064'),
('mayurbhanj', 'Mayurbhanj', 'ମୟୂରଭଞ୍ଜ', 'Central', 'Baripada', 'ବାରିପଦା', 10418, '["Baripada","Bamanghaty (Rairangpur)","Kaptipada (Udala)","Panchpir (Karanjia)"]', '["Badasahi","Bahalda","Bangriposi","Baripada","Betnoti","Bijatala","Bisoi","Gopabandhunagar","Jamda","Jashipur","Kaptipada","Karanjia","Khunta","Kuliana","Kusumi","Morada","Rairangpur","Raruan","Rasgovindpur","Samakhunta","Saraskana","Sukruli","Suliapada","Thakurmunda","Tiring","Udala"]', '["Baripada","Bamanghaty (Rairangpur)","Kaptipada (Udala)","Panchpir (Karanjia)"]', 'Budhabalanga, Kharkai, Deo', 'Mayurbhanj Kai Chutney (GI Tag), Similipal Biosphere, Chhau Dance', 'https://mayurbhanj.odisha.gov.in/', '757001-757107'),
('nayagarh', 'Nayagarh', 'ନୟାଗଡ଼', 'Central', 'Nayagarh', 'ନୟାଗଡ଼', 3890, '["Nayagarh"]', '["Bhapur","Daspalla","Gania","Khandapada","Nayagarh","Nuagaon","Odagaon","Ranpur"]', '["Nayagarh"]', 'Mahanadi, Brutanga, Kusumi', 'Nayagarh Kanteimundi Brinjal (GI Tag), Chhena Poda', 'https://nayagarh.odisha.gov.in/', '752068-752094'),
('puri', 'Puri', 'ପୁରୀ', 'Central', 'Puri', 'ପୁରୀ', 3479, '["Puri"]', '["Astaranga","Brahmagiri","Delang","Gop","Kakatpur","Kanas","Krushnaprasad","Nimapada","Pipili","Puri Sadar","Satyabadi"]', '["Puri"]', 'Bhargavi, Daya, Kushabhadra', 'Pipili Applique, Raghurajpur Pattachitra, Konark Stone Carving, Magaji Ladoo', 'https://puri.odisha.gov.in/', '752001-752119'),
('angul', 'Angul', 'ଅନୁଗୁଳ', 'Northern', 'Angul', 'ଅନୁଗୁଳ', 6375, '["Angul","Athmallik","Pallahara","Talcher"]', '["Angul","Athmallik","Banarpal","Chhendipada","Kaniha","Kishorenagar","Pallahara","Talcher"]', '["Angul","Athmallik","Pallahara","Talcher"]', 'Brahmani, Mahanadi, Tikira', 'Satkosia Gorge, Talcher Thermal & Coal Belt', 'https://angul.odisha.gov.in/', '759100-759148'),
('balangir', 'Balangir', 'ବଲାଙ୍ଗୀର', 'Northern', 'Balangir', 'ବଲାଙ୍ଗୀର', 6575, '["Balangir","Patnagarh","Titilagarh"]', '["Agalpur","Balangir","Bangomunda","Belpada","Deogaon","Gudvela","Khaprakhol","Loisingha","Muribahal","Patnagarh","Puintala","Saintala","Titilagarh","Turekela"]', '["Balangir","Patnagarh","Titilagarh"]', 'Tel, Suktel, Ong', 'Bomkai Saree, Harishankar & Ranipur Jharial', 'https://balangir.odisha.gov.in/', '767001-767070'),
('bargarh', 'Bargarh', 'ବରଗଡ଼', 'Northern', 'Bargarh', 'ବରଗଡ଼', 5837, '["Bargarh","Padampur"]', '["Ambabhona","Attabira","Bargarh","Barpali","Bhatli","Bheden","Bijepur","Gaisilet","Jharbandh","Padampur","Paikmal","Sohela"]', '["Bargarh","Padampur"]', 'Jira, Ong, Mahanadi', 'Sambalpuri Bandha Saree (Barpali), Dhanu Yatra', 'https://bargarh.odisha.gov.in/', '768028-768115'),
('deogarh', 'Deogarh', 'ଦେବଗଡ଼', 'Northern', 'Deogarh', 'ଦେବଗଡ଼', 2940, '["Deogarh"]', '["Barkote","Reamal","Tileibani"]', '["Deogarh"]', 'Brahmani, Gohira', 'Pradhanpat Waterfall, Forest Produce', 'https://deogarh.odisha.gov.in/', '768108-768121'),
('dhenkanal', 'Dhenkanal', 'ଢେଙ୍କାନାଳ', 'Northern', 'Dhenkanal', 'ଢେଙ୍କାନାଳ', 4452, '["Dhenkanal","Hindol","Kamakhyanagar"]', '["Bhuban","Dhenkanal Sadar","Gondia","Hindol","Kamakhyanagar","Kankadahad","Odapada","Parjang"]', '["Dhenkanal","Hindol","Kamakhyanagar"]', 'Brahmani, Ramiala', 'Dhenkanal Magji (GI Tag), Dhokra Craft (Sadeibareni), Kapilash', 'https://dhenkanal.odisha.gov.in/', '759001-759027'),
('jharsuguda', 'Jharsuguda', 'ଝାରସୁଗୁଡ଼ା', 'Northern', 'Jharsuguda', 'ଝାରସୁଗୁଡ଼ା', 2114, '["Jharsuguda"]', '["Jharsuguda","Kirmira","Kolabira","Laikera","Lakhanpur"]', '["Jharsuguda"]', 'Ib, Bheden', 'Hirakud Reservoir Backwater, Industrial & Aviation Hub', 'https://jharsuguda.odisha.gov.in/', '768201-768227'),
('kendujhar', 'Kendujhar', 'କେନ୍ଦୁଝର', 'Northern', 'Kendujhar', 'କେନ୍ଦୁଝର', 8303, '["Anandapur","Champua","Kendujhar"]', '["Anandapur","Banspal","Champua","Ghasipura","Ghatgaon","Harichandanpur","Hatadihi","Jhumpura","Joda","Kendujhar Sadar","Patna","Saharpada","Telkoi"]', '["Anandapur","Champua","Kendujhar"]', 'Baitarani, Kusei, Salandi', 'Sanaghagara & Badaghagara Falls, Iron & Manganese Belt', 'https://kendujhar.odisha.gov.in/', '758001-758083'),
('sambalpur', 'Sambalpur', 'ସମ୍ବଲପୁର', 'Northern', 'Sambalpur', 'ସମ୍ବଲପୁର', 6624, '["Kuchinda","Rairakhol","Sambalpur"]', '["Bamra","Dhankauda","Jamankira","Jujomura","Kuchinda","Maneswar","Naktideul","Rairakhol","Rengali"]', '["Kuchinda","Rairakhol","Sambalpur"]', 'Mahanadi, Ib', 'Sambalpuri Ikat & Bandha Saree (GI Tag), Hirakud Dam', 'https://sambalpur.odisha.gov.in/', '768001-768228'),
('subarnapur', 'Subarnapur', 'ସୁବର୍ଣ୍ଣପୁର', 'Northern', 'Sonepur', 'ସୋନପୁର', 2337, '["Birmaharajpur","Sonepur"]', '["Binika","Birmaharajpur","Dunguripali","Sonepur","Tarbha","Ullunda"]', '["Birmaharajpur","Sonepur"]', 'Mahanadi, Tel, Ong', 'Bomkai & Sonepuri Handloom Silk (GI Tag)', 'https://subarnapur.odisha.gov.in/', '767016-767021'),
('sundargarh', 'Sundargarh', 'ସୁନ୍ଦରଗଡ଼', 'Northern', 'Sundargarh', 'ସୁନ୍ଦରଗଡ଼', 9712, '["Bonai","Panposh (Rourkela)","Sundargarh"]', '["Balisankara","Bargaon","Bisra","Bonaigarh","Gurundia","Hemgir","Koira","Kuanrmunda","Kutra","Lahunipara","Lathikata","Lefripada","Nuagaon (Panposh)","Rajgangpur","Subdega","Sundargarh Sadar","Tangarpali"]', '["Bonai","Panposh (Rourkela)","Sundargarh"]', 'Brahmani, Ib, Sankh, Koel', 'Rourkela Steel & Hockey Hub, Khandadhar Waterfall', 'https://sundargarh.odisha.gov.in/', '769001-770076'),
('boudh', 'Boudh', 'ବୌଦ୍ଧ', 'Southern', 'Boudh', 'ବୌଦ୍ଧ', 3098, '["Boudh"]', '["Boudh","Harabhanga","Kantamal"]', '["Boudh"]', 'Mahanadi, Tel, Bagh', 'Boudh Handloom Silk, Charisambhu Temple', 'https://boudh.odisha.gov.in/', '762014-762026'),
('gajapati', 'Gajapati', 'ଗଜପତି', 'Southern', 'Paralakhemundi', 'ପାରଳାଖେମୁଣ୍ଡି', 4325, '["Paralakhemundi"]', '["Gosani","Gumma","Kashinagar","Mohana","Nuagada","R. Udayagiri","Rayagada (Gajapati)"]', '["Paralakhemundi"]', 'Mahendratanaya, Bansadhara', 'Lanjia Saura Painting (GI Tag), Paralakhemundi Horn Craft', 'https://gajapati.odisha.gov.in/', '761200-761217'),
('ganjam', 'Ganjam', 'ଗଞ୍ଜାମ', 'Southern', 'Chhatrapur', 'ଛତ୍ରପୁର', 8206, '["Berhampur","Bhanjanagar","Chhatrapur"]', '["Aska","Beguniapada","Bellaguntha","Bhanjanagar","Buguda","Chhatrapur","Chikiti","Dharakote","Digapahandi","Ganjam","Hinjilicut","Jagannathprasad","Kabisuryanagar","Khallikote","Kukudakhandi","Patrapur","Polasara","Purusottampur","Rangeilunda","Sanakhemundi","Seragada","Surada"]', '["Berhampur","Bhanjanagar","Chhatrapur"]', 'Rushikulya, Bahuda, Ghodahada', 'Berhampur Patta (Phoda Kumbha) Saree, Ganjam Kewda Rooh (GI Tag)', 'https://ganjam.odisha.gov.in/', '760001-761152'),
('kalahandi', 'Kalahandi', 'କଳାହାଣ୍ଡି', 'Southern', 'Bhawanipatna', 'ଭବାନୀପାଟଣା', 7920, '["Bhawanipatna","Dharamgarh"]', '["Bhawanipatna","Dharamgarh","Golamunda","Jaipatna","Junagarh","Kalampur","Karlamunda","Kesinga","Koksara","Lanjigarh","Madanpur Rampur","Narla","Thuamul Rampur"]', '["Bhawanipatna","Dharamgarh"]', 'Tel, Indravati, Hati', 'Habaspuri Saree (GI Tag), Phurlijharan & Indravati Dam', 'https://kalahandi.odisha.gov.in/', '766001-766118'),
('kandhamal', 'Kandhamal', 'କନ୍ଧମାଳ', 'Southern', 'Phulbani', 'ଫୁଲବାଣୀ', 8021, '["Balliguda","Phulbani"]', '["Balliguda","Chakapad","Daringbadi","G. Udayagiri","K. Nuagaon","Khajuripada","Kotagarh","Phiringia","Phulbani","Raikia","Tikabali","Tumudibandha"]', '["Balliguda","Phulbani"]', 'Salunki, Bagh, Salki', 'Kandhamal Haladi / Turmeric (GI Tag), Daringbadi', 'https://kandhamal.odisha.gov.in/', '762001-762110'),
('koraput', 'Koraput', 'କୋରାପୁଟ', 'Southern', 'Koraput', 'କୋରାପୁଟ', 8807, '["Jeypore","Koraput"]', '["Bandhugaon","Boipariguda","Borigumma","Dasamantpur","Jeypore","Koraput","Kotpad","Kundra","Lamtaput","Laxmipur","Nandapur","Narayanpatna","Pottangi","Semiliguda"]', '["Jeypore","Koraput"]', 'Kolab, Machkund, Indravati', 'Koraput Kalajeera Rice (GI Tag), Kotpad Handloom Fabric (GI Tag), Koraput Coffee', 'https://koraput.odisha.gov.in/', '764020-764081'),
('malkangiri', 'Malkangiri', 'ମାଲକାନଗିରି', 'Southern', 'Malkangiri', 'ମାଲକାନଗିରି', 5791, '["Malkangiri"]', '["Chitrakonda","Kalimela","Khairput","Korukonda","Kudumulugumma","Malkangiri","Mathili"]', '["Malkangiri"]', 'Sileru, Saberi, Potteru', 'Bonda & Koya Tribal Crafts, Balimela Reservoir', 'https://malkangiri.odisha.gov.in/', '764045-764087'),
('nabarangpur', 'Nabarangpur', 'ନବରଙ୍ଗପୁର', 'Southern', 'Nabarangpur', 'ନବରଙ୍ଗପୁର', 5291, '["Nabarangpur"]', '["Chandahandi","Dabugaon","Jharigaon","Kosagumuda","Nabarangpur","Nandahandi","Papadahandi","Raighar","Tentulikhunti","Umerkote"]', '["Nabarangpur"]', 'Indravati, Bhaskel, Turi', 'Maize Bowl of Odisha, Lac Craft (Nabarangpur)', 'https://nabarangpur.odisha.gov.in/', '764059-764078'),
('nuapada', 'Nuapada', 'ନୂଆପଡ଼ା', 'Southern', 'Nuapada', 'ନୂଆପଡ଼ା', 3852, '["Nuapada"]', '["Boden","Khariar","Komna","Nuapada","Sinapali"]', '["Nuapada"]', 'Jonk, Udanti, Sundar', 'Sunabeda Wildlife Sanctuary, Patora Dam', 'https://nuapada.odisha.gov.in/', '766104-766115'),
('rayagada', 'Rayagada', 'ରାୟଗଡ଼ା', 'Southern', 'Rayagada', 'ରାୟଗଡ଼ା', 7073, '["Gunupur","Rayagada"]', '["Bissam Cuttack","Chandrapur","Gudari","Gunupur","Kalyansinghpur","Kashipur","Kolnara","Muniguda","Padmapur","Ramanaguda","Rayagada Sadar"]', '["Gunupur","Rayagada"]', 'Nagavali, Bansadhara', 'Kapadaganda Dongria Kondh Shawl (GI Tag), Khajuri Guda (GI Tag)', 'https://rayagada.odisha.gov.in/', '765001-765029');

CREATE TABLE IF NOT EXISTS govt_portals_directory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL DEFAULT 'citizen-services',
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  domain_badge TEXT NOT NULL DEFAULT '.gov.in',
  official_url TEXT NOT NULL UNIQUE,
  helpline TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  summary_or TEXT NOT NULL DEFAULT '',
  is_featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT DEFAULT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gpd_cat ON govt_portals_directory (category, deleted_at, sort_order);

INSERT OR IGNORE INTO govt_portals_directory (
  category, title_en, title_or, domain_badge, official_url, helpline, summary_en, summary_or, is_featured, sort_order
) VALUES
('citizen-services', 'Odisha One (Unified Citizen Services)', 'ଓଡ଼ିଶା ୱାନ୍ (ଏକୀକୃତ ନାଗରିକ ସେବା)', '.gov.in', 'https://www.odishaone.gov.in/', '155335', 'Single-window portal for Odisha citizen services, utility bill payments, exam fees and Mo Seba Kendra services.', 'ଓଡ଼ିଶା ନାଗରିକ ସେବା, ବିଲ୍ ପୈଠ ଓ ମୋ ସେବା କେନ୍ଦ୍ର ପାଇଁ ଏକକ ପୋର୍ଟାଲ୍।', 1, 1),
('citizen-services', 'ServicePlus Odisha (RTPS Services)', 'ସର୍ଭିସ୍ ପ୍ଲସ୍ ଓଡ଼ିଶା (RTPS ସେବା)', '.gov.in', 'https://serviceonline.gov.in/odisha/', '155335', 'Apply and track Odisha Right to Public Services (RTPS) certificates and departmental approvals online.', 'ଓଡ଼ିଶା ଜନସେବା ଅଧିକାର (RTPS) ପ୍ରମାଣପତ୍ର ଓ ବିଭାଗୀୟ ସେବା ଅନଲାଇନ୍ ଆବେଦନ।', 1, 2),
('land-revenue', 'Bhulekh Odisha (ROR / Patta & Land Map)', 'ଭୂଲେଖ ଓଡ଼ିଶା (ପଟ୍ଟା ଓ ଜମି ନକ୍ସା)', '.nic.in', 'https://bhulekh.ori.nic.in/', '1800-121-8242', 'Verify Odisha land records (ROR / Khata / Plot), Tehsil mutation status and Bhu-Naksha cadastral maps.', 'ଓଡ଼ିଶା ଜମି ରେକର୍ଡ (ଖାତା/ପ୍ଲଟ୍/ପଟ୍ଟା) ଓ ଭୂ-ନକ୍ସା ଅନଲାଇନ୍ ଯାଞ୍ଚ କରନ୍ତୁ।', 1, 3),
('certificates', 'e-District Odisha (Resident, Income, Caste, Legal Heir)', 'ଇ-ଡିଷ୍ଟ୍ରିକ୍ଟ ଓଡ଼ିଶା (ବାସିନ୍ଦା, ଆୟ, ଜାତି ପ୍ରମାଣପତ୍ର)', '.gov.in', 'https://edistrict.odisha.gov.in/', '155335', 'Official Odisha portal for Resident, Income, Caste (SC/ST/OBC/SEBC), Legal Heir and Solvency Certificates with QR verify.', 'ବାସିନ୍ଦା, ଆୟ, ଜାତି (SC/ST/OBC/SEBC) ଓ ଉତ୍ତରାଧିକାରୀ ପ୍ରମାଣପତ୍ର ଆବେଦନ ଓ QR ଯାଞ୍ଚ।', 1, 4),
('education', 'SAMS Odisha (+2, +3 UG, ITI, Diploma, B.Ed, PG)', 'SAMS ଓଡ଼ିଶା (+୨, +୩, ITI, ଡିପ୍ଲୋମା, B.Ed ନାମଲେଖା)', '.gov.in', 'https://samsodisha.gov.in/', '155335 / 1800-345-6770', 'Student Academic Management System for centralized Odisha admissions across Higher Secondary, Degree, ITI, Polytechnic and B.Ed.', '+୨, +୩, ITI, ପଲିଟେକ୍ନିକ୍ ଓ B.Ed କେନ୍ଦ୍ରୀୟ ନାମଲେଖା ପାଇଁ ସରକାରୀ ପୋର୍ଟାଲ୍।', 1, 5),
('education', 'Odisha State Scholarship Portal (OSSP)', 'ଓଡ଼ିଶା ରାଜ୍ୟ ଛାତ୍ରବୃତ୍ତି ପୋର୍ଟାଲ୍ (OSSP)', '.gov.in', 'https://scholarship.odisha.gov.in/', '155335 / 1800-345-6770', 'Apply for Post-Matric, Pre-Matric, e-Medhabruti, GSSY, Krushi Vidya Nidhi and Nirman Shramik scholarships via DBT.', 'ପୋଷ୍ଟ-ମାଟ୍ରିକ୍, ଇ-ମେଧାବୃତ୍ତି, GSSY ଓ କୃଷି ବିଦ୍ୟାନିଧି ବୃତ୍ତି ଅନଲାଇନ୍ ଆବେଦନ।', 1, 6),
('transport', 'Parivahan Sewa (DL, RC, Vahan & Sarathi)', 'ପରିବହନ ସେବା (ଡ୍ରାଇଭିଂ ଲାଇସେନ୍ସ ଓ RC)', '.gov.in', 'https://parivahan.gov.in/', '0120-4925505', 'Learner & Driving Licence (Sarathi), Vehicle Registration (Vahan), e-Challan and Odisha RTO appointments.', 'ଡ୍ରାଇଭିଂ ଲାଇସେନ୍ସ, ଗାଡ଼ି ପଞ୍ଜୀକରଣ, ଇ-ଚାଲାଣ ଓ ଓଡ଼ିଶା RTO ସେବା।', 0, 7),
('governance', 'OSWAS (Odisha Secretariat Workflow Automation)', 'OSWAS (ଓଡ଼ିଶା ସଚିବାଳୟ କାର୍ଯ୍ୟପ୍ରଣାଳୀ)', '.gov.in', 'https://oswas.odisha.gov.in/', '', 'Official Government of Odisha electronic file tracking and secretariat workflow automation portal.', 'ଓଡ଼ିଶା ସରକାରଙ୍କ ଇ-ଫାଇଲ୍ ଟ୍ରାକିଂ ଓ ସଚିବାଳୟ ୱାର୍କଫ୍ଲୋ ପୋର୍ଟାଲ୍।', 0, 8),
('education', 'APAAR ID & Academic Bank of Credits (ABC ID)', 'APAAR ID ଓ ଏକାଡେମିକ୍ ବ୍ୟାଙ୍କ ଅଫ୍ କ୍ରେଡିଟ୍ସ (ABC)', '.gov.in', 'https://www.abc.gov.in/', '1800-11-1555', 'Generate 12-digit One Nation One Student APAAR / ABC ID linked to DigiLocker and UDISE+ PEN.', 'DigiLocker ଓ UDISE+ ସହିତ ସଂଯୁକ୍ତ ୧୨-ଅଙ୍କ APAAR / ABC ଛାତ୍ର ID।', 1, 9),
('certificates', 'DigiLocker (Verified Digital Certificates)', 'ଡିଜିଲକର୍ (ଯାଞ୍ଚିତ ଡିଜିଟାଲ୍ ପ୍ରମାଣପତ୍ର)', '.gov.in', 'https://www.digilocker.gov.in/', '1800-11-1555', 'Access legally valid BSE Odisha/CHSE/CBSE marksheets, Aadhaar, Driving Licence and APAAR credentials.', 'BSE ଓଡ଼ିଶା/CHSE ମାର୍କସିଟ୍, ଆଧାର, DL ଓ APAAR ପ୍ରମାଣପତ୍ର ସୁରକ୍ଷିତ ଭାବରେ ରଖନ୍ତୁ।', 1, 10),
('welfare-dbt', 'SUBHADRA Yojana Official Portal (Odisha WCD)', 'ସୁଭଦ୍ରା ଯୋଜନା ସରକାରୀ ପୋର୍ଟାଲ୍', '.gov.in', 'https://subhadra.odisha.gov.in/', '14678', 'Check Subhadra application status, NPCI e-KYC list, beneficiary list and grievance redressal.', 'ସୁଭଦ୍ରା ଯୋଜନା ସ୍ଥିତି, NPCI e-KYC ଓ ହିତାଧିକାରୀ ତାଲିକା ଯାଞ୍ଚ।', 1, 11),
('welfare-dbt', 'CM-KISAN Odisha Portal (Agriculture & Farmers)', 'CM-KISAN ଓଡ଼ିଶା ପୋର୍ଟାଲ୍ (କୃଷକ ସହାୟତା)', '.gov.in', 'https://cmkisan.odisha.gov.in/', '1800-102-5166', 'Check CM-KISAN / KALIA farmer beneficiary status, e-KYC, landless agri household aid and Krushi Vidya Nidhi.', 'CM-KISAN ଚାଷୀ ହିତାଧିକାରୀ ତାଲିକା, e-KYC ଓ ସହାୟତା ସ୍ଥିତି ଯାଞ୍ଚ।', 1, 12);

CREATE TABLE IF NOT EXISTS odisha_holidays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  holiday_date TEXT NOT NULL,
  year_num INTEGER NOT NULL DEFAULT 2026,
  title_en TEXT NOT NULL,
  title_or TEXT NOT NULL DEFAULT '',
  holiday_type TEXT NOT NULL DEFAULT 'gazetted',
  notes_en TEXT NOT NULL DEFAULT '',
  deleted_at TEXT DEFAULT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(holiday_date, title_en)
);

CREATE INDEX IF NOT EXISTS idx_oh_year_type ON odisha_holidays (year_num, holiday_type, deleted_at, holiday_date);

INSERT OR IGNORE INTO odisha_holidays (holiday_date, year_num, title_en, title_or, holiday_type, notes_en) VALUES
('2026-01-14', 2026, 'Makar Sankranti', 'ମକର ସଂକ୍ରାନ୍ତି', 'gazetted', 'Odisha State Govt Gazetted Holiday'),
('2026-01-23', 2026, 'Subhas Chandra Bose Jayanti & Vir Surendra Sai Jayanti', 'ନେତାଜୀ ସୁଭାଷ ଚନ୍ଦ୍ର ବୋଷ ଓ ବୀର ସୁରେନ୍ଦ୍ର ସାଏ ଜୟନ୍ତୀ', 'gazetted', 'Odisha State Govt Gazetted Holiday'),
('2026-01-26', 2026, 'Republic Day', 'ସାଧାରଣତନ୍ତ୍ର ଦିବସ', 'gazetted', 'National & Bank Holiday'),
('2026-02-15', 2026, 'Maha Shivaratri', 'ମହା ଶିବରାତ୍ରି', 'gazetted', 'Odisha State Govt Holiday'),
('2026-03-04', 2026, 'Dola Purnima & Holi', 'ଦୋଳ ପୂର୍ଣ୍ଣିମା ଓ ହୋଲି', 'gazetted', 'Odisha State & Bank Holiday'),
('2026-03-05', 2026, 'Panchayati Raj Divas', 'ପଞ୍ଚାୟତିରାଜ ଦିବସ', 'gazetted', 'Odisha State Govt Holiday'),
('2026-04-01', 2026, 'Utkal Divas (Odisha Day)', 'ଉତ୍କଳ ଦିବସ (ଓଡ଼ିଶା ଦିବସ)', 'gazetted', 'Odisha Foundation Day & Bank Annual Closing'),
('2026-04-14', 2026, 'Maha Vishuba Sankranti (Pana Sankranti) & Ambedkar Jayanti', 'ମହା ବିଷୁବ ସଂକ୍ରାନ୍ତି (ପଣା ସଂକ୍ରାନ୍ତି) ଓ ଆମ୍ବେଦକର ଜୟନ୍ତୀ', 'gazetted', 'Odia New Year & National Holiday'),
('2026-06-15', 2026, 'Raja Sankranti', 'ରଜ ସଂକ୍ରାନ୍ତି', 'gazetted', 'Odisha Cultural Festival Holiday'),
('2026-07-16', 2026, 'Ratha Yatra (Puri Gundicha)', 'ରଥଯାତ୍ରା (ଶ୍ରୀଗୁଣ୍ଡିଚା)', 'gazetted', 'Odisha State & Bank Holiday'),
('2026-08-15', 2026, 'Independence Day', 'ସ୍ୱାଧୀନତା ଦିବସ', 'gazetted', 'National & Bank Holiday'),
('2026-09-14', 2026, 'Ganesh Puja', 'ଗଣେଶ ପୂଜା', 'gazetted', 'Odisha State Govt Holiday'),
('2026-09-15', 2026, 'Nuakhai', 'ନୂଆଖାଇ', 'gazetted', 'Western Odisha Harvest Festival (State Holiday)'),
('2026-10-02', 2026, 'Gandhi Jayanti', 'ଗାନ୍ଧୀ ଜୟନ୍ତୀ', 'gazetted', 'National & Bank Holiday'),
('2026-10-19', 2026, 'Maha Ashtami / Durga Puja', 'ମହା ଅଷ୍ଟମୀ / ଦୁର୍ଗା ପୂଜା', 'gazetted', 'Odisha Govt Puja Vacation'),
('2026-10-20', 2026, 'Vijaya Dashami (Dussehra)', 'ବିଜୟା ଦଶମୀ (ଦଶହରା)', 'gazetted', 'Odisha State & Bank Holiday'),
('2026-10-25', 2026, 'Kumar Purnima', 'କୁମାର ପୂର୍ଣ୍ଣିମା', 'optional', 'Optional / Local Odisha Holiday'),
('2026-11-08', 2026, 'Diwali / Kali Puja', 'ଦୀପାବଳି / କାଳୀ ପୂଜା', 'gazetted', 'Odisha State & Bank Holiday'),
('2026-11-24', 2026, 'Rahas Purnima / Boita Bandana (Kartika Purnima)', 'କାର୍ତ୍ତିକ ପୂର୍ଣ୍ଣିମା (ବୋଇତ ବନ୍ଦାଣ)', 'gazetted', 'Odisha State & Bank Holiday'),
('2026-12-01', 2026, 'Prathamastami', 'ପ୍ରଥମାଷ୍ଟମୀ', 'optional', 'Odisha Optional Holiday'),
('2026-12-13', 2026, 'CBSE CTET December 2026 Exam Window', 'CBSE CTET ଡିସେମ୍ବର ୨୦୨୬ ପରୀକ୍ଷା', 'exam-window', 'Major National Teaching Eligibility Exam Window'),
('2026-12-25', 2026, 'Christmas Day', 'ବଡ଼ଦିନ', 'gazetted', 'National & Bank Holiday'),
('2027-01-26', 2027, 'Republic Day 2027', 'ସାଧାରଣତନ୍ତ୍ର ଦିବସ ୨୦୨୭', 'gazetted', 'National & Bank Holiday'),
('2027-02-20', 2027, 'BSE Odisha Class 10 & CHSE +2 Annual Board Window', 'BSE ଦଶମ ଓ CHSE +୨ ବାର୍ଷିକ ବୋର୍ଡ ପରୀକ୍ଷା', 'exam-window', 'Tentative Annual Odisha Board Examination Window'),
('2027-04-01', 2027, 'Utkal Divas 2027 (Odisha Day)', 'ଉତ୍କଳ ଦିବସ ୨୦୨୭', 'gazetted', 'Odisha State Foundation Day & Bank Holiday');
