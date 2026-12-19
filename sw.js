/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "784d8c4561b4";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/epics.html", "subjects/geography.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/medicine.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/traditional-medicine.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-darsana-3/lib-rvjt-brahmasutrasankarabhashyaenglishtranslationpart-1-kmbanerji-1-text", "rare-darsana-3/lib-siddhantamala-vyutpattivada-granthasangraha-kotilingapura-godavarm-text", "rare-darsana-3/lib-dakshinamurti-stotra-of-sri-sankaracharya-with-commentaries-text", "rare-darsana-3/lib-thesikhreligionitsgurussacredwritingsandauthorsvoliii-text", "rare-darsana-3/lib-0077-prabuddha-bharata-007-1902-december-mayavati-text", "rare-darsana-3/lib-0103-prabuddha-bharata-010-1905-february-mayavati-text", "rare-darsana-3/lib-0075-prabuddha-bharata-007-1902-october-mayavati-text", "rare-darsana-3/lib-0028-prabuddha-bharata-003-1898-movember-almora-text", "rare-darsana-3/lib-0037-prabuddha-bharata-004-1899-august-mayavati-text", "rare-darsana-3/lib-0073-prabuddha-bharata-007-1902-august-mayavati-text", "rare-darsana-3/lib-0084-prabuddha-bharata-008-1903-july-mayavati-text", "rare-darsana-3/lib-wood-ernest-practical-yoga-ancient-and-modern-text", "rare-darsana-3/lib-sivananda-brahma-sutras-text-and-commentary-text", "rare-darsana-3/lib-dialogues-from-the-upanishads-2210202583-text", "rare-darsana-3/lib-the-philosophies-and-religions-of-india-text", "rare-darsana-3/lib-concentration-and-meditation-2210202582-text", "rare-darsana-3/lib-ksu-brnri-8170-sripurushattvapr0000uppu-text", "rare-darsana-3/lib-shiva-yoga-saramu-telugu-part-1-by-1927-text", "rare-darsana-3/lib-patanjal-darshan-kalibar-vedantabagish-text", "rare-darsana-3/lib-the-pancaratra-raksa-of-vedanta-desika-text", "rare-darsana-3/lib-ksu-002068-srimadbhagavadgi0000srik-text", "rare-darsana-3/lib-vadanakshatramala-by-appaya-dikhita-text", "rare-darsana-3/lib-ksu-g1193-purvamimamsadars0000amah-text", "rare-darsana-3/lib-ksu-l1937-vedantavadavalis0000sriu-text", "rare-darsana-3/lib-ksu-r3544-dakshinamurtisto0000amah-text", "rare-darsana-3/lib-ksu-1196-purvamimamsadars0000amah-text", "rare-darsana-3/lib-the-nrisimha-prasada-sraddha-sara-text", "rare-darsana-3/lib-andhrikruthanyayadarshanamuparti-text", "rare-darsana-3/lib-vedanta-ratnamala-with-chandrika-text", "rare-darsana-3/lib-patanjaladarsanamwithmaniprabha-text", "rare-darsana-3/lib-brahmasutra-sribhashya-vol-2-text", "rare-darsana-3/lib-f10atasahastrikpr01pratuoft-text", "rare-darsana-3/lib-f12atasahastrikpr01pratuoft-text", "rare-darsana-3/lib-f18atasahastrikpr01pratuoft-text", "rare-darsana-3/lib-chaitanyaslifean00kaviuoft-text", "rare-darsana-3/lib-hindufeastsfasts00sastuoft-text", "rare-darsana-3/lib-nyyavrttikamedit05uddyuoft-text", "rare-darsana-3/lib-nyyavrttikamedit06uddyuoft-text", "rare-darsana-3/lib-nyyavrttikamedit07uddyuoft-text", "rare-darsana-3/lib-prolegomenatohis00barurich-text", "rare-darsana-3/lib-suddhadvaitamart00giriuoft-text", "rare-darsana-3/lib-svanubhavadarsah00madhuoft-text", "rare-darsana-3/lib-thesikhreligioni05macauoft-text", "rare-darsana-3/lib-thesikhreligioni06macauoft-text", "rare-darsana-3/lib-indianwisdomore00willgoog-text", "rare-darsana-3/lib-pathdevotionwit00paragoog-text", "rare-darsana-3/lib-philosophyqabba00fluegoog-text", "rare-darsana-3/lib-rajayogabeingat00dvivgoog-text", "rare-darsana-3/lib-secondorlastele00changoog-text", "rare-darsana-3/lib-snkhyaaphorisms00bhikgoog-text", "rare-darsana-3/lib-threelectureson01britgoog-text", "rare-darsana-3/lib-vedantaphilosop02abhegoog-text", "rare-darsana-3/lib-vedantaphilosop04abhegoog-text", "rare-darsana-3/lib-yogasastrayogas00indigoog-text", "rare-darsana-3/lib-the-vedanta-criminal-case-text", "rare-darsana-3/lib-in-ernet-dli-2015-283885-text", "rare-darsana-3/lib-in-ernet-dli-2015-351440-text", "rare-darsana-3/lib-in-ernet-dli-2015-469906-text", "rare-darsana-3/lib-in-ernet-dli-2015-102305-text", "rare-darsana-3/lib-in-ernet-dli-2015-281065-text", "rare-darsana-3/lib-in-ernet-dli-2015-289418-text", "rare-darsana-3/lib-in-ernet-dli-2015-290982-text", "rare-darsana-3/lib-in-ernet-dli-2015-311724-text", "rare-darsana-3/lib-in-ernet-dli-2015-313062-text", "rare-darsana-3/lib-in-ernet-dli-2015-321432-text", "rare-darsana-3/lib-in-ernet-dli-2015-322347-text", "rare-darsana-3/lib-in-ernet-dli-2015-322390-text", "rare-darsana-3/lib-in-ernet-dli-2015-326326-text", "rare-darsana-3/lib-in-ernet-dli-2015-326473-text", "rare-darsana-3/lib-in-ernet-dli-2015-326580-text", "rare-darsana-3/lib-in-ernet-dli-2015-329568-text", "rare-darsana-3/lib-in-ernet-dli-2015-333401-text", "rare-darsana-3/lib-in-ernet-dli-2015-336084-text", "rare-darsana-3/lib-in-ernet-dli-2015-337171-text", "rare-darsana-3/lib-in-ernet-dli-2015-337223-text", "rare-darsana-3/lib-in-ernet-dli-2015-337964-text", "rare-darsana-3/lib-in-ernet-dli-2015-338834-text", "rare-darsana-3/lib-in-ernet-dli-2015-340045-text", "rare-darsana-3/lib-in-ernet-dli-2015-340094-text", "rare-darsana-3/lib-in-ernet-dli-2015-341085-text", "rare-darsana-3/lib-in-ernet-dli-2015-344873-text", "rare-darsana-3/lib-in-ernet-dli-2015-345077-text", "rare-darsana-3/lib-in-ernet-dli-2015-345181-text", "rare-darsana-3/lib-in-ernet-dli-2015-345215-text", "rare-darsana-3/lib-in-ernet-dli-2015-345253-text", "rare-darsana-3/lib-in-ernet-dli-2015-345353-text", "rare-darsana-3/lib-in-ernet-dli-2015-354555-text", "rare-darsana-3/lib-in-ernet-dli-2015-354560-text", "rare-darsana-3/lib-in-ernet-dli-2015-365702-text", "rare-darsana-3/lib-in-ernet-dli-2015-368821-text", "rare-darsana-3/lib-in-ernet-dli-2015-371058-text", "rare-darsana-3/lib-in-ernet-dli-2015-372911-text", "rare-darsana-3/lib-in-ernet-dli-2015-382798-text", "rare-darsana-3/lib-in-ernet-dli-2015-383209-text", "rare-darsana-3/lib-in-ernet-dli-2015-383302-text", "rare-darsana-3/lib-in-ernet-dli-2015-383341-text", "rare-darsana-3/lib-in-ernet-dli-2015-383342-text", "rare-darsana-3/lib-in-ernet-dli-2015-383361-text", "rare-darsana-3/lib-in-ernet-dli-2015-383832-text", "rare-darsana-3/lib-in-ernet-dli-2015-391509-text", "rare-darsana-3/lib-in-ernet-dli-2015-479388-text", "rare-darsana-3/lib-in-ernet-dli-2015-481794-text", "rare-darsana-3/lib-in-ernet-dli-2015-483477-text", "rare-darsana-3/lib-in-ernet-dli-2015-486388-text", "rare-darsana-3/lib-in-ernet-dli-2015-486949-text", "rare-darsana-3/lib-in-ernet-dli-2015-486954-text", "rare-darsana-3/lib-in-ernet-dli-2015-486994-text", "rare-darsana-3/lib-in-ernet-dli-2015-494940-text", "rare-darsana-3/lib-in-ernet-dli-2015-541596-text", "rare-darsana-3/lib-in-ernet-dli-2015-553659-text", "rare-darsana-3/lib-in-ernet-dli-2015-553841-text", "rare-darsana-3/lib-vedntaratnamaju00bhagoog-text", "rare-darsana-3/lib-vyasasidhanta-marthandam-text", "rare-darsana-3/lib-in-ernet-dli-2015-43848-text", "rare-darsana-3/lib-in-ernet-dli-2015-54321-text", "rare-darsana-3/lib-in-ernet-dli-2015-63697-text", "rare-darsana-3/lib-in-ernet-dli-2015-77997-text", "rare-darsana-3/lib-in-ernet-dli-2015-78809-text", "rare-darsana-3/lib-in-ernet-dli-2015-78833-text", "rare-darsana-3/lib-in-ernet-dli-2015-81982-text", "rare-darsana-3/lib-threelectureson02mlgoog-text", "rare-darsana-3/lib-vedntaphilosoph00swgoog-text", "rare-darsana-3/lib-yogacintamani-sivananda-text", "rare-darsana-3/lib-kirnavaliwithcom01uday-text", "rare-darsana-3/lib-mysticsasceticss00oman-text", "rare-darsana-3/lib-nyyabodhintreati00strs-text", "rare-darsana-3/lib-omenssuperstitio00thur-text", "rare-darsana-3/lib-sacredchankofind00horn-text", "rare-darsana-3/lib-sandhybhshyasamu00sand-text", "rare-darsana-3/lib-vivaranopanyasah00rama-text", "rare-darsana-3/lib-bange-samskrita-carca-text", "rare-darsana-3/lib-dli-bengal-10689-2289-text", "rare-darsana-3/lib-dli-bengal-10689-2316-text", "rare-darsana-3/lib-dli-bengal-10689-3566-text", "rare-darsana-3/lib-dli-bengal-10689-3859-text", "rare-darsana-3/lib-dli-bengal-10689-5663-text", "rare-darsana-3/lib-dli-bengal-10689-6265-text", "rare-darsana-3/lib-dli-bengal-10689-7687-text", "rare-darsana-3/lib-upanishads00paragoog-text", "rare-darsana-3/lib-nyayabindu00dharuoft-text", "rare-darsana-3/lib-pacapdikvivara03prak-text", "rare-darsana-3/lib-pt01pacapadika02padm-text", "rare-darsana-3/lib-thesikhreligionvolii-text", "rare-darsana-3/lib-vedantaratnama00puru-text", "rare-darsana-3/lib-in-gov-ignca-10599-text", "rare-darsana-3/lib-in-gov-ignca-11591-text", "rare-darsana-3/lib-in-gov-ignca-13434-text", "rare-darsana-3/lib-in-gov-ignca-13980-text", "rare-darsana-3/lib-in-gov-ignca-14674-text", "rare-darsana-3/lib-in-gov-ignca-15902-text", "rare-darsana-3/lib-in-gov-ignca-17060-text", "rare-darsana-3/lib-in-gov-ignca-17061-text", "rare-darsana-3/lib-in-gov-ignca-17062-text", "rare-darsana-3/lib-in-gov-ignca-17063-text", "rare-darsana-3/lib-in-gov-ignca-17066-text", "rare-darsana-3/lib-in-gov-ignca-17067-text", "rare-darsana-3/lib-in-gov-ignca-17068-text", "rare-darsana-3/lib-in-gov-ignca-17069-text", "rare-darsana-3/lib-in-gov-ignca-17261-text", "rare-darsana-3/lib-in-gov-ignca-19613-text", "rare-darsana-3/lib-in-gov-ignca-19625-text", "rare-darsana-3/lib-in-gov-ignca-19644-text", "rare-darsana-3/lib-in-gov-ignca-19658-text", "rare-darsana-3/lib-in-gov-ignca-20161-text", "rare-darsana-3/lib-in-gov-ignca-20170-text", "rare-darsana-3/lib-in-gov-ignca-20171-text", "rare-darsana-3/lib-in-gov-ignca-20522-text", "rare-darsana-3/lib-in-gov-ignca-20523-text", "rare-darsana-3/lib-in-gov-ignca-20524-text", "rare-darsana-3/lib-in-gov-ignca-20555-text", "rare-darsana-3/lib-in-gov-ignca-20718-text", "rare-darsana-3/lib-in-gov-ignca-20919-text", "rare-darsana-3/lib-in-gov-ignca-20922-text", "rare-darsana-3/lib-in-gov-ignca-20923-text", "rare-darsana-3/lib-in-gov-ignca-20927-text", "rare-darsana-3/lib-in-gov-ignca-20930-text", "rare-darsana-3/lib-in-gov-ignca-20935-text", "rare-darsana-3/lib-in-gov-ignca-20936-text", "rare-darsana-3/lib-in-gov-ignca-20942-text", "rare-darsana-3/lib-in-gov-ignca-20965-text", "rare-darsana-3/lib-in-gov-ignca-20986-text", "rare-darsana-3/lib-in-gov-ignca-20987-text", "rare-darsana-3/lib-in-gov-ignca-21002-text", "rare-darsana-3/lib-in-gov-ignca-21022-text", "rare-darsana-3/lib-in-gov-ignca-21029-text", "rare-darsana-3/lib-in-gov-ignca-21046-text", "rare-darsana-3/lib-in-gov-ignca-27914-text", "rare-darsana-3/lib-in-gov-ignca-31553-text", "rare-darsana-3/lib-in-gov-ignca-31554-text", "rare-darsana-3/lib-in-gov-ignca-31556-text", "rare-darsana-3/lib-in-gov-ignca-31557-text", "rare-darsana-3/lib-in-gov-ignca-31558-text", "rare-darsana-3/lib-in-gov-ignca-31560-text", "rare-darsana-3/lib-in-gov-ignca-31563-text", "rare-darsana-3/lib-in-gov-ignca-31565-text", "rare-darsana-3/lib-in-gov-ignca-31566-text", "rare-darsana-3/lib-in-gov-ignca-31567-text", "rare-darsana-3/lib-in-gov-ignca-31569-text", "rare-darsana-3/lib-in-gov-ignca-31570-text", "rare-darsana-3/lib-in-gov-ignca-31572-text", "rare-darsana-3/lib-in-gov-ignca-31573-text", "rare-darsana-3/lib-indianwisdom00moni-text", "rare-darsana-3/lib-dli-ministry-26006-text", "rare-darsana-3/lib-dli-ministry-27524-text", "rare-darsana-3/lib-dli-ministry-27870-text", "rare-darsana-3/lib-dli-ministry-30307-text", "rare-darsana-3/lib-in-gov-ignca-34301-text", "rare-darsana-3/lib-in-gov-ignca-34650-text", "rare-darsana-3/lib-in-gov-ignca-35752-text", "rare-darsana-3/lib-rbhyamrm00rmnuuoft-text", "rare-darsana-3/lib-srautasutram03saty-text", "rare-darsana-3/lib-srautasutram05saty-text", "rare-darsana-3/lib-vedanta-saram-1862-text", "rare-darsana-3/lib-vedantadipah02bdar-text", "rare-darsana-3/lib-in-gov-ignca-2031-text", "rare-darsana-3/lib-in-gov-ignca-2859-text", "rare-darsana-3/lib-in-gov-ignca-2974-text", "rare-darsana-3/lib-in-gov-ignca-3217-text", "rare-darsana-3/lib-in-gov-ignca-5346-text", "rare-darsana-3/lib-in-gov-ignca-7249-text", "rare-darsana-3/lib-in-gov-ignca-7250-text", "rare-darsana-3/lib-in-gov-ignca-7252-text", "rare-darsana-3/lib-in-gov-ignca-7280-text", "rare-darsana-3/lib-in-gov-ignca-7364-text", "rare-darsana-3/lib-in-gov-ignca-8600-text", "rare-darsana-3/lib-in-gov-ignca-8889-text", "rare-darsana-3/lib-in-gov-ignca-8908-text", "rare-darsana-3/lib-in-gov-ignca-9142-text", "rare-darsana-3/lib-in-gov-ignca-9547-text", "rare-darsana-3/lib-in-gov-ignca-8588-text", "rare-darsana-3/lib-vadanakshatramala-text", "rare-darsana-3/lib-valmikibhavadeepa-text", "rare-darsana-3/lib-in-gov-ignca-762-text", "rare-darsana-3/lib-in-gov-ignca-763-text", "rare-darsana-3/lib-cu31924023004801-text", "rare-darsana-3/lib-dli-ernet-242102-text", "rare-darsana-3/lib-dli-ernet-473156-text", "rare-darsana-3/lib-nandalahar00appa-text", "rare-darsana-3/lib-sriramanujacampu-text", "rare-darsana-3/lib-vedanta-ilakanam-text", "rare-darsana-3/lib-yellow-caitanya-text", "rare-darsana-3/lib-vedanta-thelivu-text", "rare-darsana-3/lib-lights-on-yoga-text", "rare-darsana-3/lib-tamilyogaasana-text", "rare-darsana-3/lib-vrttidipika-text", "rare-darsana-3/lib-ic-2564507-text", "rare-darsana-3/lib-ic-2567314-text", "rare-darsana-3/lib-ic-2671846-text", "rare-darsana-3/lib-ic-2671917-text", "rare-darsana-3/lib-ic-2672007-text", "rare-darsana-3/lib-ic-2672012-text", "rare-darsana-3/lib-ic-2672014-text", "rare-darsana-3/lib-ic-2672078-text", "rare-darsana-3/lib-ic-2672091-text", "rare-darsana-3/lib-ic-2672096-text", "rare-darsana-3/lib-ic-2672161-text", "rare-darsana-3/lib-ic-2672249-text", "rare-darsana-3/lib-ic-2672250-text", "rare-darsana-3/lib-ic-2672258-text", "rare-darsana-3/lib-ic-2806486-text", "rare-darsana-3/lib-ic-2999759-text", "rare-darsana-3/lib-ic-2999825-text", "rare-darsana-3/lib-ic-2999879-text", "rare-darsana-3/lib-ic-3032835-text", "rare-darsana-3/lib-ic-3045043-text", "rare-darsana-3/lib-b30094422-text", "rare-darsana-3/lib-wg1024-text", "rare-darsana-3/lib-wg1060-text", "rare-darsana-3/lib-wg1066-text", "rare-darsana-3/lib-wg1081-text", "rare-darsana-3/lib-wg910-text", "rare-darsana-3/lib-wg159-text", "rare-darsana-3/lib-wg169-text", "rare-darsana-3/lib-wg175-text", "rare-darsana-3/lib-wg178-text", "rare-darsana-3/lib-wg232-text", "rare-darsana-3/lib-wg233-text", "rare-darsana-3/lib-wg247-text", "rare-darsana-3/lib-wg252-text", "rare-darsana-3/lib-wg262-text", "rare-darsana-3/lib-wg268-text", "rare-darsana-3/lib-wg282-text", "rare-darsana-3/lib-wg329-text", "rare-darsana-3/lib-wg387-text", "rare-darsana-3/lib-wg388-text", "rare-darsana-3/lib-wg393-text", "rare-darsana-3/lib-wg406-text", "rare-darsana-3/lib-wg444-text", "rare-darsana-3/lib-wg646-text", "rare-darsana-3/lib-wg688-text", "rare-darsana-3/lib-wg830-text", "rare-darsana-3/lib-wg897-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
