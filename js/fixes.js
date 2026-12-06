/* Imhotep · إمحتب — تصحيحات المفاتيح الجديدة (طبقة فوق الداتا).
   ملفات الأسئلة الأصلية في subjects/ بتفضل زي ما هي بالبايت (tools/verify_data.py بيثبت ده)،
   والتصحيحات اللي حصلت بعد كده بتتسجّل هنا. كل مدخل:
     k   المفتاح الصحيح (حرف، أو حروف مفصولة بفاصلة لو أكتر من إجابة مقبولة)
     fx  سبب التصحيح، بيظهر للطالب تحت السؤال وفي صفحة «تصحيحات المفاتيح»
     on  تاريخ التصحيح
     off لو true: السؤال مكسور في الملف الأصلي فبيتوقّف من التقييم والاختبارات (rv = السبب)
     rvw لو موجودة: المفتاح اتصحّح بس السؤال لسه قيد المراجعة مع الدكتور
     IM.GONE: أسئلة اتشالت من الموقع (ملغية أو معيبة) · IM.REVIEW: أسئلة اتعلّمت «قيد المراجعة» ومفتاحها المطبوع زي ما هو
   المفتاح المطبوع في الملزمة بيتاخد تلقائيًا من الداتا (data-k) ويتحفظ كـ «القديم».
   أي سؤال اتصحّح جوه الداتا نفسها (data-bk) اتراجع مع الدكتور قبل كده ومش بيتلمس هنا. */
(function(){
'use strict';
var IM=window.IM;

IM.FIXES={
  'b05-036':{k:'a',on:'2026-11-06',
    fx:'الـmyoglobin وسلاسل الـhemoglobin لهم نفس الطيّة الكروية (globin fold)، أي tertiary structure متشابه، لكن تتابع الأحماض الأمينية (primary structure) مختلف. والـmyoglobin سلسلة واحدة فمفيش له quaternary structure. فالصحيح a، والمطبوع b بيقول إن الـtertiary مختلف وده عكس الحقيقة.'},
  'b08-033':{k:'d',on:'2026-11-06',
    fx:'الـnucleotide يتكوّن من قاعدة نيتروجينية + سكر خماسي (pentose) + فوسفات، كما في كتاب د. هشام. أما قاعدة + سكر فهي الـnucleoside (الاختيار b).'},
  'b08-034':{k:'b',on:'2026-11-06',
    fx:'الـS-adenosyl methionine (SAM) هو الـactive methionine والمانح الرئيسي لمجموعة الميثيل في التفاعلات الحيوية، كما في كتاب د. هشام. أما FAD وNAD فهما ناقلان للإلكترونات وليسا مانحين للميثيل.'},
  'b08-035':{k:'d',on:'2026-11-06',
    fx:'الـuridine هو قاعدة اليوراسيل (pyrimidine) متصلة بالـribose، أي nucleoside. ولو أُضيفت له فوسفات يصير nucleotide وهو UMP.'},
  'b08-036':{k:'d',on:'2026-11-06',
    fx:'الـnucleoside (قاعدة + pentose) يتحوّل إلى nucleotide بإضافة فوسفات، كما في كتاب د. هشام. أما الـpentose فهو موجود فيه أصلًا.'},
  'b08-037':{k:'d',on:'2026-11-06',
    fx:'الـGMP (guanosine monophosphate) هو nucleotide: قاعدة guanine + ribose + فوسفات واحدة، وهو مذكور ضمن الـnucleotides في كتاب د. هشام. أما القاعدة وحدها فهي guanine، والـnucleoside هو guanosine.'},
  'g2_cubital-9':{off:true,on:'2026-11-06',
    rv:'نص الاختيار a مقطوع في الملف الأصلي (بينتهي عند «the brachialis and» من غير الباقي، والمعروف إن أرضية الحفرة المرفقية هي الـbrachialis والـsupinator). واختيارات b وc وd كلها صحيحة تشريحيًا، فالسؤال بالشكل ده له أكثر من إجابة صحيحة. أُوقف من التقييم والاختبارات لحد ما نعيده بنصه الصحيح. لو عندك صفحته الأصلية ابعتها.'},

  /* ===== مراجعة 20 نوفمبر 2026 (ملفات «Corrected Key» للتشريح 101 والكيمياء الحيوية 102 + البنكين). rvw = لسه قيد المراجعة مع الدكتور ===== */
  'b05-006':{k:'c',on:'2026-11-20',
    fx:'الـHb C سببه استبدال الـglutamic acid في الموضع 6 من سلسلة β بـlysine (اختيار c). الاستبدال بـvaline ده الـHb S (أنيميا الخلية المنجلية)، والمطبوع d بيوصفه.'},
  'b05-009':{k:'c',on:'2026-11-20',
    fx:'الـHbA1c هيموجلوبين ارتبط به جلوكوز تساهميًا بشكل غير إنزيمي (اختيار c)، وبيعكس متوسط السكر في آخر 2–3 شهور مش أسابيع، وموجود بنسبة صغيرة عند الأصحاء. المطبوع d غلط.'},
  'b05-046':{k:'d',on:'2026-11-20',
    fx:'الـproximal histidine هو His F8 (المرتبط مباشرة بذرة الحديد في الـheme)، والـdistal histidine هو His E7. المطبوع b (F6) غلط.'},
  'b05-084':{k:'a,c',on:'2026-11-20',rvw:1,
    fx:'الـHbF يتكوّن من سلسلتين α وسلسلتين γ (α2γ2) فالاختيار c صحيح، وبيظهر في الحياة الجنينية مش بعد الولادة (d غلط) وأفته للأكسجين أعلى مش أقل (b غلط). والاختيار a (أبطأ من الـHbA في الـelectrophoresis) صحيح كمان بحسب معلومة س3 في نفس الفصل، فالاتنين مقبولين لحد ما الدكتور يراجع السؤال.'},
  'b07-031':{k:'c',on:'2026-11-20',
    fx:'الإنزيم بيتعرّف على الـsubstrate (المادة المتفاعلة) وبيتفاعل معاها (اختيار c). الـcofactor عامل مساعد للإنزيم مش هو اللي بيتعرّف عليه، والمطبوع a غلط.'},
  'b14-014':{k:'b',on:'2026-11-20',
    fx:'الـcaspases إنزيمات بروتيازية من نوع الـcysteine proteases (الـcysteine في موقعها النشط وبتقطع بعد الـaspartate). الاختيار b مكتوب «Cystine» والمقصود Cysteine. المطبوع c (Aspartate proteases) غلط.'},
  'b10-046':{k:'c',on:'2026-11-20',
    fx:'الـDNA polymerase ε هو المسؤول عن بناء الـleading strand في الـeukaryotes بحسب المرجع، أما الـδ فللـlagging strand. المطبوع b (δ) غلط.'},
  'b10-077':{k:'a',on:'2026-11-20',
    fx:'الـtelomerase إنزيم reverse transcriptase (بيحمل RNA template جواه) وبيطوّل أطراف الكروموسوم مش بيقصّرها. المطبوع d غلط.'},
  'b12-075':{k:'c',on:'2026-11-20',
    fx:'التسلسل المكمّل المضاد في الاتجاه (antiparallel) لـ5\'TGGCAGCCT3\' بيتكتب 5\'→3\' كده: 5\'AGG CTG CCA3\' (اختيار c). الاختيار a هو المكمّل من غير عكس الاتجاه.'},
  'b04-046':{k:'a',on:'2026-11-20',rvw:1,
    fx:'الـcholesteryl esters بتتصنّف ضمن الـwaxes، وده متسق مع س45 في نفس الفصل (الـwax = cholesteryl esters)، فالإجابة a. المطبوع d (derived lipids) بيخص نواتج التحلّل زي الكوليسترول نفسه. السؤال قيد المراجعة مع الدكتور.'},
  'b08-024':{k:'c',on:'2026-11-20',rvw:1,
    fx:'الـpyrimidine nucleotide المذكور في مراجع القسم كمركّب وسيط عالي الطاقة (activated precursor) هو الـUDP-glucose، والمراجع مبتذكرش UTP بالوصف ده. المطبوع b (UTP). السؤال قيد المراجعة مع الدكتور.'},
  'b09-055':{k:'b',on:'2026-11-20',rvw:1,
    fx:'سبب ثبات الـdouble helix الأساسي هو الـbase stacking (قوى van der Waals والتفاعلات الهيدروفوبية بين القواعد المتراصة)، أما الروابط الهيدروجينية فبتدّي تخصص تزاوج القواعد. المطبوع d (الروابط الهيدروجينية). السؤال قيد المراجعة مع الدكتور.'},
  'g2_hand-8':{k:'c',on:'2026-11-20',
    fx:'محتويات الـmid-palmar space: أوتار الـflexors الطويلة للأصابع 3 و4 و5 + الـlumbricals (2 و3 و4) + أوعية وأعصاب الأصابع. الـulnar synovial bursa مش من محتوياتها. المطبوع b غلط.'},
  'g2_hand-31':{k:'c',on:'2026-11-20',
    fx:'الـlumbricals بتنشأ من أوتار الـflexor digitorum profundus (مش superficialis)، وبتعمل flexion للـMCP وextension للـIP، واتنين منها بس (الإنسيين) بالـulnar nerve مش كلها median. المطبوع a غلط.'},
  'g3_fetmem-1':{k:'a',on:'2026-11-21',src:'ISK 101 · ص109',
    fx:'الـsecondary (definitive) yolk sac بيتكوّن في اليوم الـ13 من الحمل، يعني في الأسبوع التاني، لما خلايا جديدة من الـhypoblast تبطّن الـprimary yolk sac وجزء منه ينضغط (كتاب القسم ISK 101 ص109). في الأسبوع الرابع الـyolk sac بيتضغط بالـfolding ويبقى الـvitelline duct، مش ده وقت تكوّنه. المطبوع c غلط.'},
  'g2_frontfore-8':{k:'c',on:'2026-11-21',rvw:true,src:'ISK 101 · ص209–210',
    fx:'الـmedian nerve بيعدّي بين راسَي الـpronator teres (مش الـFDS)، وبعدين بينزل تحت الـflexor digitorum superficialis بينه وبين الـprofundus (كتاب القسم ISK 101 ص209–210)، فالاختيار d (المطبوع) مش صحيح. الاختيار c هو الصح في المراجع العامة: بطن الـFDS الخاص بالسبّابة بينفصل بدري في الساعد وده اللي بيدّي السبّابة حركة مستقلة. السؤال قيد المراجعة مع الدكتور.'},
  'g2_hand-13':{k:'a',on:'2026-11-28',back:true,src:'ISK 101 · ص225',
    fx:'قمة الـpalmar aponeurosis بتتلحم بالـflexor retinaculum وبتستقبل insertion وتر الـpalmaris longus (كتاب القسم ISK 101 ص225)، فالاختيار a هو المقصود، وكلمة «origin» فيه في الملزمة معناها «insertion» (حسب قائمة تصحيحات الملزمة). باقي الاختيارات غلط: الـlumbricals بتنشأ من أوتار الـflexor digitorum profundus، والـopponens pollicis بيطلع من الـflexor retinaculum، والـadductor pollicis مش بيتغرس في الـaponeurosis. المطبوع d غلط. السؤال كان اتشال في المراجعة اللي فاتت ورجع بالمفتاح ده.'},
  'g2_radfore-1':{k:'c',on:'2026-11-28',rvw:true,src:'ISK 101 · ص257 وص278',
    fx:'الـradial nerve بيغذّي الـextensors بتوع الصوابع، فشلله بيعمل «finger drop» يعني مفيش extension في الـMCP joints (ISK 101 ص257). لكن extension الـinterphalangeal joints (PIP وDIP) بتشتغل كمان بالـlumbricals والـinterossei (ص278)، واللي بتتغذّى من الـmedian والـulnar مش الـradial. فالإجابة c: عدم القدرة على extension الـMCP بس، والمطبوع d غلط. السؤال قيد المراجعة مع الدكتور.'},
  'g2_radioulnar-10':{k:'a,d',on:'2026-11-28',rvw:true,src:'ISK 101 · ص269',
    fx:'كتاب القسم (ISK 101 ص269) بيقول إن الـannular ligament حوالي 3/4 دايرة، متثبّتة في الحافتين الأمامية والخلفية للـradial notch في الـulna وبتحيط براس الـradius، يعني الاختيار a منصوص عليه حرفيًا. والاختيار d (الحافة العليا بتلتحم بكبسولة وأربطة الـelbow) هو المطبوع ومعروف تشريحيًا. فالاتنين بيتحسبوا صح. السؤال قيد المراجعة مع الدكتور.'},
  'g2_medulnar-39':{k:'a',on:'2026-11-29',src:'ISK 101 · ص210',
    fx:'كتاب القسم (ISK 101 ص210): الـmedian nerve فوق الرسغ مباشرة بيبقى سطحي بين وتر الـFCR (من الجنب) وأوتار الـFDS (من الإنسية)، وبيدخل الكف من تحت الـflexor retinaculum وبينتهي في الـcarpal tunnel، فالاختيار a هو المنصوص عليه. الاختيار c بيقول «بين الـpalmaris longus والـFCR» والكتاب بيقول FCR وFDS، والاختيار b بيقول subcutaneous والكتاب بيقول superficial بس. فالإجابة a، والمطبوع d (All of the above) غلط. التصحيح بطلب من د. سيف.'},
  'ph2m-076':{k:'d',on:'2026-11-28',src:'INT 102 · ص180',
    fx:'الـα1 receptors هي اللي بتعمل vasoconstriction (INT 102 ص180)، فحجبها بيوسّع الأوعية ويقلّل الـtotal peripheral resistance وضغط الدم الشرياني، والاختيار d هو الصح. توسيع القصبات الهوائية شغل الـβ2 مش الـα (نفس الصفحة)، فحجب α مش بيضيّق القصبات، والمطبوع B (قطر القصبات) غلط. ومعدل القلب مش بينقص، بالعكس بيزيد تعويضيًا.'},
  'g2_radulnart-14':{k:'a,c',on:'2026-11-29',rvw:true,src:'ISK 101 · ص220–221',
    fx:'المطبوع c. كتاب القسم (ISK 101 ص220–221): الـulnar artery في الثلثين السفليين من الساعد بتنزل رأسيًا على الجانب الإنسي، وعند الرسغ بتبقى في الجنب الوحشي للـulnar nerve، فالاختيار a منصوص عليه. وبتنتهي في الكف كـsuperficial palmar arch فالاختيار c صح كمان. الاختيار b غلط لأنها بتدخل اليد قدّام الـflexor retinaculum مش تحته. فالاتنين a وc بيتحسبوا صح والسؤال قيد المراجعة مع الدكتور.'}
};

/* مفاتيح مضافة لأسئلة الملزمة اللي ماكانش ليها مفتاح مطبوع (غير الأسئلة اللي اتصحّح مفتاحها فوق).
   المفتاح هنا بيتاخد من كتاب القسم نفسه (ISK 101 · التشريح) ومكتوب مصدره (src) وبيظهر للطالب تحت السؤال.
   السؤال اللي ليه مفتاح مطبوع ما بيتلمسش هنا. وأي سؤال مضاف مش بيدخل في مؤشر الطالب إلا بعد ما يجاوبه (علشان مؤشر حد ما ينزلش بسبب الإضافة).
     k   المفتاح الصحيح      src  مكانه في الكتاب      fx  شرح مختصر بيظهر للطالب      on  تاريخ الإضافة
     dr  1 = الإجابة النموذجية للدكتور أحمد جلال («Axilla MCQs – Model Answer») بتطابق المفتاح ده (اتراجعت 15 نوفمبر 2026)
     dm  ملاحظة بتتكتب بدل الجملة الافتتاحية لما في تفصيلة تتقال صراحة (سؤال 9) */
IM.ADDKEYS={
  'g2_axilla-1':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الجدار الجانبي (Humeral) للإبط: الأخدود ثنائي الرأس في عظمة العضد + الرأس القصير للـbiceps + الـcoracobrachialis. الـsubclavius من الجدار الأمامي، والرأس الطويل للـbiceps ما بيشاركش.'},
  'g2_axilla-2':{k:'b',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الثنية الأمامية للإبط (Anterior axillary fold) = الحافة السفلية للـpectoralis major، والـpectoralis minor أعمق منها.'},
  'g2_axilla-3':{k:'b',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الجدار الخلفي (Subscapular): الـsubscapularis (الجزء الجانبي) + الـteres major + الـlatissimus dorsi.'},
  'g2_axilla-4':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 + ص171',
    fx:'محتويات الإبط: الشريان والوريد الإبطي، حبال (cords) الضفيرة العضدية وفروعها، الغدد الليمفاوية، الدهون، وذيل الثدي. أما الـtrunks فبتقع في الرقبة فوق الترقوة.'},
  'g2_axilla-5':{k:'b',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الجدار الأمامي: pectoralis major + (subclavius وclavipectoral fascia وpectoralis minor). الـteres major من الجدار الخلفي.'},
  'g2_axilla-6':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص150',
    fx:'الـclavipectoral fascia بتغلّف الـpectoralis minor، والغشاء اللي بيغطيه بيكمل لتحت كـsuspensory ligament للـaxillary fascia (أرضية الإبط).'},
  'g2_axilla-7':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص161 (deltoid) + ص173',
    fx:'الألياف الوسطى للـdeltoid بتبعّد الذراع من 15 لـ90 درجة، وعصبها الـaxillary (circumflex) nerve (C5, 6).'},
  'g2_axilla-8':{k:'a',on:'2026-11-13',dr:1,src:'ISK 101 · ص166',
    fx:'الفراغ المثلثي العلوي (Upper triangular space): فوق بالـteres minor (من الخلف) والـsubscapularis (من الأمام)، وتحت بالـteres major، وجانبيًا بالرأس الطويل للـtriceps، ويعدّي منه الـcircumflex scapular artery بس. أما الـaxillary nerve فبيعدّي من الـquadrangular space.'},
  'g2_axilla-9':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    dm:'المفتاح ده (c) مطابق للإجابة النموذجية للدكتور أحمد جلال: النص المكتوب عنده «Pectoralis major and minor share in the formation of its anterior wall» وده الاختيار c في الموقع (الجدول عنده كاتب الحرف A لكن النص اللي جنبه بيطابق c)، وكتاب القسم (ISK 101 · ص169 جدول 4.1) بيأكده.',
    fx:'الجدار الأمامي فيه الـpectoralis major (طبقة سطحية) والـpectoralis minor (ضمن الـaxillary septum العميق). الخلفي: subscapularis وteres major وlatissimus dorsi (مش teres minor)، والأضيق هو الجانبي مش الإنسي.'},
  'g2_axilla-10':{k:'b',on:'2026-11-13',dr:1,src:'ISK 101 · ص170-171',
    fx:'نص الكتاب بيسمّي قمة الإبط «cervico-axillary canal» وحدودها في شكل 4.1 (مش مكتوبة في النص). المفتاح هنا بالاستبعاد من نص الكتاب: الشريان الإبطي بيبدأ عند الحافة الخارجية للضلع الأول (فاختيار a غلط)، والـroots في الرقبة والـdivisions بس في قمة الإبط (فاختيار c غلط)، واللي بيعدّي القناة هو الأوعية الإبطية (فاختيار d غلط). والمعروف في التشريح إن حدودها الخلفية هي الحافة العلوية للـscapula (b)، والدكتور أحمد جلال أكّد (b) في الإجابة النموذجية.'},
  'g2_axilla-11':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 + ص150',
    fx:'الـaxillary septum (الطبقة العميقة من الجدار الأمامي) = subclavius + clavipectoral fascia + pectoralis minor + suspensory ligament. الـaxillary sheath مش منه.'},
  'g2_axilla-12':{k:'a',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الجدار الإنسي (Costal): الأضلاع الأربعة العليا بعضلاتها الوربية + الجزء العلوي من الـserratus anterior.'},
  'g2_axilla-13':{k:'b',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الـsubscapularis من الجدار الخلفي للإبط، مش الأمامي.'},
  'g2_axilla-14':{k:'b',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 + ص171-172',
    fx:'الـroots بتقع في الرقبة، ومحتويات الإبط فيها الـcords بس. باقي العبارات صح: الجدار الخلفي (subscapularis وteres major وlatissimus dorsi)، والاتصال بالرقبة بالـcervico-axillary canal، والـserratus anterior في الجدار الإنسي.'},
  'g2_axilla-15':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 + ص171-172',
    fx:'الـtrunks في الرقبة فوق الترقوة والـdivisions في قمة الإبط خلف الترقوة، أما اللي جوه الإبط فهي الـcords وفروعها (ومنها الـaxillary nerve).'},
  'g2_axilla-16':{k:'c',on:'2026-11-13',dr:1,src:'ISK 101 · ص169 جدول 4.1',
    fx:'الإبط بيتصل بالرقبة عن طريق الـcervico-axillary canal (قمته). الـpectoralis major وminor في الجدار الأمامي مش الإنسي، والخلفي مش subscapularis لوحده، والـroots في الرقبة.'}
};

/* أسئلة اتشالت من الموقع بعد المراجعة (ملغية، أو اختياراتها/صياغتها غلط). السؤال بيفضل في الذاكرة بس (علشان أي لفافة أو علامة محفوظة قديمة ما تقعش)
   لكن مش بيظهر في أي قايمة ولا لفافة ولا اختبار ومش بيتحسب. why = السبب، بيظهر في صفحة «تصحيحات المفاتيح». */
IM.GONE={
  'b01-076':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b04-029':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b05-039':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b06-006':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b10-005':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b10-020':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b10-065':{on:'2026-11-20',why:'سؤال ملغي في الملزمة.'},
  'b04-072':{on:'2026-11-20',why:'فيه 3 اختيارات صح (arachidonic وoleic وpalmitoleic كلها unsaturated).'},
  'b11-027':{on:'2026-11-20',why:'الإجابة الصحيحة (CAUCUAG) مش موجودة بين الاختيارات.'},
  'g1_artic-21':{on:'2026-11-20',why:'الاختيارات أنواع مفاصل ومالهاش علاقة بالسؤال.'},
  'g1_cvs-4':{on:'2026-11-20',why:'فيه إجابتين صح: الـaorta والـcoronary arteries الاتنين جزء من الدورة الجهازية.'},
  'g2_cubital-7':{on:'2026-11-20',why:'مفيش اختيار صحيح بين الاختيارات (سقف الحفرة المرفقية: الجلد والـfascia والـbicipital aponeurosis والـmedian cubital vein).'},
  'g2_medulnar-78':{on:'2026-11-20',why:'صياغة السؤال غلط: الـulnar nerve بيدخل الساعد (مش اليد) بين رأسَي الـflexor carpi ulnaris، والاختيارات نفس اختيارات سؤال 76.'},
  'g2_bpinj-3':{on:'2026-11-20',why:'الاختيارات مش مطابقة للسؤال (منقولة من سؤال تاني).'},
  'g2_lymph-11':{on:'2026-11-20',why:'الاختيارات مش مطابقة للسؤال (منقولة من أسئلة الأوردة).'},
  'g3_fetmem-2':{on:'2026-11-20',why:'فيه إجابتين صح: الـamniochorionic membrane والـallantois الاتنين extraembryonic membranes.'},
  'g3_fetmem-7':{on:'2026-11-20',why:'الاختيارات مش مطابقة للسؤال (منقولة من سؤال تاني).'},
  'g2_axart-14':{on:'2026-11-21',why:'مفيش اختيار صح حسب كتاب القسم (ISK 101 ص175، وكتاب د. جلال ص44): الـsuperior thoracic artery بتخرج من الجزء الأول للـaxillary artery وبتغذّي الـsubclavius وبتتصل بالـintercostals بس. اللي بتخرم الـclavipectoral fascia وبتوصّل للثدي هي الـacromio-thoracic (والـlateral thoracic للثدي كمان)، فلا c ولا d صح.'},
  'g2_medulnar-22':{on:'2026-11-21',why:'السؤال مش متماسك: نص الاختيار b مقطوع من الملزمة («…on lateral part of the») فمش ينفع نحكم عليه، والاختيار d (ضعف الـabduction) كمان صح مع إصابة الـulnar nerve لأن الـinterossei بتعمل abduction وadduction للأصابع.'},
  'g3_w1-7':{on:'2026-11-29',why:'نسخة مكررة من سؤال 6: نفس النص «Phase II of fertilization» ونفس الاختيارات بالظبط، والمفتاح المطبوع c (penetration of cell membrane of ovum) بتاع الـphase III مش الـphase II، فمش مطابق للنص. سؤال 6 بيغطي نفس المعلومة بمفتاحه الصح (d: penetration of zona pellucida).'},
  'g3_organ-10':{on:'2026-11-30',why:'السؤال بيسأل عن وقت تكوّن الـdefinitive yolk sac، والإجابة الصح الأسبوع التاني (يوم 13): كتاب القسم (ISK 101 ص109) وكتاب د. جلال حسب ملف مراجعة الإمبريو (ص31 وص38). الأسبوع التاني مش بين الاختيارات، والمفتاح المطبوع c (الأسبوع الرابع) غلط. نفس المعلومة موجودة في سؤال Fetal Membranes رقم 1 بعد تصحيحه (الإجابة a: Second week).'},
  'g3_w2-9':{on:'2026-11-30',why:'اتشال من الموقع بقرار مسؤول الموقع بعد بلاغ من طالب وملف مراجعة الإمبريو (اللي شكّ في نص السؤال). المفتاح المطبوع كان c (Lungs)، وكتاب القسم (ISK 101 ص80) كان متسق معاه. سؤال g3_w2-6 بيغطي موقع الانغراس الشائع.'},
  'ph2n-235':{on:'2026-12-05',why:'سؤال ملغي في الملزمة (ملزمة الجهاز العصبي اللاإرادي، د. محمد ماهر).'},
  'ph2n-236':{on:'2026-12-05',why:'سؤال ملغي في الملزمة (ملزمة الجهاز العصبي اللاإرادي، د. محمد ماهر).'}
};
/* أسئلة مفتاحها المطبوع فضل زي ما هو بس اتعلّمت «قيد المراجعة» (why بيظهر تحت السؤال). */
IM.REVIEW={
  'g2_hand-12':{on:'2026-11-20',why:'مراجع القسم بتذكر محتويات الـmid-palmar space كأوتار الـflexors الطويلة للأصابع 3–5 والـlumbricals (2 و3 و4) وأوعية وأعصاب الأصابع، ومبتذكرش الـsuperficial palmar arch صراحةً. المفتاح المطبوع c.'},
  'b15-013':{on:'2026-11-28',why:'الـNa والـK ذرتين فلزّيتين بيفقدوا إلكترون ويبقوا كاتيونين، فمفيش جذب أيوني بينهم (الجذب الأيوني بين شحنتين مختلفتين زي COO⁻ وNH₃⁺ في سؤال 12). الأقرب إن التفاعل بين ذرتين متعادلتين على مسافة 0.3 nm هو الـVan der Waals (B). المفتاح المطبوع C (ionic).'},
  'c1z-244':{on:'2026-11-29',why:'الاختيار c المطبوع («Mainly stored in the liver cells») فيه لبس: كتاب القسم (ISK 101 ص23) بيقول إن الدهون بتتخزّن في الـfat cells كقطرات كبيرة، وفي الخلايا الكبدية كقطرات صغيرة، فكلمة «mainly» مش دقيقة. باقي الاختيارات غلط أكتر (الدهون مش بتتصبغ بالـPAS ومش بتتخزّن أساسًا في العضلات)، فالمفتاح المطبوع فضل c لحد ما الدكتور يأكّد.'},
  'g2_frontfore-9':{on:'2026-11-29',why:'السؤال بيسأل عن الجملة اللي مش صح، والمفتاح المطبوع a («synergist during wrist extension»). الاختيار b («Inserts into base of fifth metacarpal»): كتاب القسم (ISK 101 ص197) بيقول إن الـFCU بتنتهي في الـpisiform وبعدها الـ5th metacarpal والـhamate، يعني b صح مش غلط. جدول د. جلال (ص62) كاتب «base of 1st metacarpal» وده غالبًا غلطة طباعة لأن الـFCU مش بتتثبّت في الـ1st metacarpal. فالمفتاح فضل a والسؤال قيد المراجعة مع الدكتور.'},
  'g2_axart-12':{on:'2026-11-30',why:'المفتاح المطبوع c («Anastomoses with intercostal arteries»). كتاب القسم (ISK 101 ص175–176): الـlateral thoracic بتخرج من الجزء التاني للـaxillary وبتجري على الحافة السفلية للـpectoralis minor وبتغذّي الجزء الوحشي من الثدي، يعني الاختيارات a وb وd غلط. أما الاتصال بالـintercostal arteries فالكتاب بينسبه للـsuperior thoracic artery مش للـlateral. فمفيش اختيار مسنود بالكتاب بالكامل، والمفتاح فضل c والسؤال قيد المراجعة.'},
  'g3_organ-6':{on:'2026-11-30',why:'المفتاح المطبوع c (Grey matter of the spinal cord) صح: الجهاز العصبي المركزي بيتكوّن من الـneural tube مش الـneural crest. لكن الاختيار d (Enamel of teeth) كمان مش من مشتقات الـneural crest في المراجع العامة (الـenamel من الـoral ectoderm، والـneural crest بتكوّن الـdentin والـpulp)، وكتاب القسم (ISK 101 ص91) مفيهوش تفاصيل الأسنان. فالمفتاح فضل c والسؤال قيد المراجعة لحد ما الدكتور يحسم قبول c وd.'},
  'c3e-005':{on:'2026-11-30',why:'المفتاح المطبوع b (Ligaments). كتاب القسم (ISK 101 ص61) بيحط الـtendons والـligaments والـcornea مع الـregular white fibrous C.T.، والـumbilical cord من الـmucoid C.T. (ص58)، يعني مفيش اختيار منهم irregular حسب الكتاب. السؤال عليه علامة شك في الملزمة نفسها، فالمفتاح المطبوع فضل زي ما هو والسؤال قيد المراجعة.'},
  'c1z-267':{on:'2026-11-30',why:'المفتاح المطبوع b («Non membranous cylindrical structure fits the pores»). كتاب القسم (ISK 101 ص25) بيوصف الـnuclear pore complex إنه فتحات دايرية عند التقاء الغشاءين الداخلي والخارجي للغلاف النووي، ومبنية من حوالي 30 بروتين nucleoporin بيكوّنوا octagonal ring. مفيش عبارة صريحة تطابق b ولا c («Rim of the nuclear pores»)، وفي بلاغ بيقترح c، فالمفتاح فضل زي ما هو والسؤال قيد المراجعة.'},
  'b11-055':{on:'2026-11-30',why:'المفتاح المطبوع b (Variability of mRNA)، وفي بلاغ بيقترح d (a وb). مفيش كتاب كيمياء حيوية معانا يحسم إن الاختيار a («Decrease incidence of mutation») من فوايد الـsplicing المعتمدة، فالمفتاح المطبوع فضل زي ما هو والسؤال قيد المراجعة.'},
  'b02-062':{on:'2026-11-30',why:'الملزمة بتقبل إجابتين: a (Tryptophan) وb (Proline). الـproline هو الحمض الأميني الكلاسيكي اللي بيكسر الـalpha helix، ومفيش كتاب كيمياء حيوية معانا يسند قبول الـtryptophan، فالمفتاحين فضلوا زي ما هم والسؤال قيد المراجعة.'}
};

/* أسئلة بتعتمد على حالة/سؤال قبلها (بتتسحب لوحدها في الاختبارات فبتضيع الحالة)، أو في نصها لبس. بيتحط سطر توضيح قبل نص السؤال
   (نص السؤال الأصلي في الداتا ما بيتلمسش). pre = السطر (بالإنجليزي زي السؤال)، fx = ملاحظة بتظهر تحت السؤال بعد الإجابة، on = تاريخ الإضافة. */
var CASE44='A child arrived at the pediatric outpatient clinic complaining of bleeding gums, falling of teeth and persistent non-healing wounds. The attending resident suspected a disease related to connective tissue.';
var CASE47='A skin biopsy from an individual suffering from severe itching will demonstrate excessive increase in the number of certain connective tissue cell.';
IM.STEMX={
  'g1_lymph-2':{on:'2026-11-28',pre:'(The right lymphatic duct is meant here.)',
    fx:'في الملزمة اتكتب «right thoracic duct» والمقصود الـright lymphatic duct. بيصرّف الجانب الأيمن من الرأس والرقبة، ونص الصدر الأيمن، والطرف العلوي الأيمن (ISK 101 ص140).'},
  'c3d-045':{on:'2026-11-28',pre:'(Case of the previous question: '+CASE44+')'},
  'c3d-046':{on:'2026-11-28',pre:'(Case of the previous questions: '+CASE44+')'},
  'c3d-048':{on:'2026-11-28',pre:'(Case of the previous question: '+CASE47+')'},
  'c3d-049':{on:'2026-11-28',pre:'(Case of the previous questions: '+CASE47+')'},
  'c3d-050':{on:'2026-11-29',pre:'(Case of the previous questions: '+CASE47+')',
    fx:'الـmast cell هي الخلية اللي بتزيد في الحالة دي (الحكّة الشديدة)، وبتتكوّن من الـUMC (ISK 101 ص54).'}
};

/* أسئلة مضافة من الموقع (مش من الملزمة): بتتحط في آخر لوح (sec) في bank.js. المفتاح والمصدر من كتب القسم، وبتظهر للطالب إنها مضافة.
   sec لوحها · stem · opts بالترتيب a,b,c… · k المفتاح · src مصدره · fx شرح قصير · on تاريخ الإضافة.
   السؤال المضاف مش بيدخل في مؤشر الطالب إلا بعد ما يجاوبه (زي الأسئلة اللي اتضاف لها مفتاح). */
IM.EXTRAQ={
  'g2_axart-s1':{sec:'g2_axart',on:'2026-11-28',k:'d',src:'ISK 101 · ص175 وكتاب د. جلال ص44',
    stem:'The superior thoracic artery, choose the correct answer:',
    opts:['Arises from the 2nd part of axillary artery.','Pierces the clavipectoral fascia.','Runs along the lower border of pectoralis minor.','Supplies the subclavius muscle and anastomoses with intercostal arteries.'],
    fx:'الـsuperior thoracic artery هي الفرع الوحيد للجزء الأول من الـaxillary artery، بتطلع عند الحافة السفلية للـsubclavius وبتغذّيه وبتتصل (anastomoses) بالـintercostal arteries. اللي بتخرم الـclavipectoral fascia هي الـacromio-thoracic، واللي بتمشي على الحافة السفلية للـpectoralis minor هي الـlateral thoracic.'}
};
IM.extraFor=function(secId){
  var out=[]; Object.keys(IM.EXTRAQ).forEach(function(id){
    var E=IM.EXTRAQ[id]; if(E.sec!==secId) return;
    out.push({id:id,n:'',stem:E.stem,opts:E.opts.map(function(t,i){ return {o:'abcdefgh'.charAt(i),t:t}; }),keys:[E.k],bk:'',
      fx:'سؤال مضاف من إمحتب (مش في الملزمة)، ومفتاحه من كتاب القسم ('+E.src+'). '+E.fx,alt:'',canc:false,rv:'',review:false,fix:false,fig:'',tags:[],warns:[],
      added:true,late:E.on,extra:true});
  });
  return out;
};

/* بتتنادى من bank.js قبل ما السؤال يتسجّل (قبل حساب «بيتحسب»). بتتجاهل أي سؤال اتصحّح في الداتا نفسها أو ملغي. */
IM.applyFix=function(Q){
  var X=IM.STEMX[Q.id];
  if(X){ Q.stem=X.pre+' '+Q.stem; Q.stemx=X.on; if(X.fx&&!Q.fx) Q.fx=X.fx; }
  var A=IM.ADDKEYS[Q.id];
  if(A&&!Q.keys.length&&!Q.canc&&!(IM.FIXES[Q.id]&&IM.FIXES[Q.id].off)){
    Q.keys=[A.k]; Q.alt=''; Q.added=true; Q.late=A.on;
    Q.fx=(A.dm||(A.dr?'المفتاح ده متطابق بين كتاب القسم ('+A.src+') والإجابة النموذجية للدكتور أحمد جلال (Axilla MCQs).':'المفتاح ده مأخوذ من كتاب القسم ('+A.src+') لأن الملزمة ماطبعتش له مفتاح.'))+' '+A.fx;
    return Q;
  }
  var G=IM.GONE[Q.id];
  if(G){ Q.gone=true; Q.goneKeys=Q.keys.slice(); Q.keys=[]; Q.alt=''; Q.review=false; Q.fix=false; Q.canc=false; Q.late=G.on; Q.goneWhy=G.why; Q.rv='السؤال ده اتشال من الموقع بعد المراجعة. '+G.why; return Q; }
  var R=IM.REVIEW[Q.id];
  if(R&&!Q.bk&&!Q.canc){ Q.review=true; Q.rvwhy=R.why; Q.late=R.on; }
  var F=IM.FIXES[Q.id]; if(!F||Q.bk||Q.canc) return Q;
  if(F.off){ Q.keys=[]; Q.alt=''; Q.rv=F.rv||'السؤال موقوف لحد المراجعة.'; Q.late=F.on; return Q; }
  if(!Q.keys.length) return Q;
  Q.bk=Q.keys.join(','); Q.keys=String(F.k).split(',').map(function(x){return x.trim()}).filter(Boolean);
  Q.fx=F.fx||''; Q.fix=true; Q.alt=''; Q.late=F.on; Q.review=!!F.rvw; if(F.back) Q.added=true;      /* اتصحّح بتأكيد المراجعة: علامة «قيد المراجعة» القديمة بتتشال، إلا لو rvw */
  return Q;
};
})();
