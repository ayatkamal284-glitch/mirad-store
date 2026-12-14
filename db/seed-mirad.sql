-- ============================================================
-- Seed Data for Mirad — Neon Postgres
-- نسخة Postgres من db/seed-mirad.sqlite.sql (نفس البيانات).
-- قابل لإعادة التشغيل عبر ON CONFLICT على المفاتيح الطبيعية.
-- ============================================================

BEGIN;

-- ============================================================
-- Seed Data for Mirad (مِيرَاد) — الكتالوج المعتمد (13 عنصراً)
-- 9 منتجات فردية + 4 باكدجات مستقلة، والأسعار بالجنيه المصري (ج).
-- جميع السجلات تحمل brand_id = 'mirad' لعزلها عن DrEyYoO.
-- يُشغّل بعد db/schema.sql على قاعدة بيانات جديدة.
-- ============================================================

-- Ensure mirad brand exists
INSERT INTO brands (name_ar, name_en, logo_url, description_ar, brand_id, sort_order)
VALUES ('مِيرَاد', 'Mirad', '/images/mirad/logo-mirad.jpg',
        'متجر مِيرَاد للعناية الطبيعية: سدر، حناء، مشاط، أعشاب، زيوت وباكدجات للشعر والبشرة والجسم.',
        'mirad', 1)
ON CONFLICT (brand_id) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, logo_url = EXCLUDED.logo_url, description_ar = EXCLUDED.description_ar, sort_order = EXCLUDED.sort_order;

-- Ensure dreyyoo brand exists (كتالوجه يُدار من اللوحة)
INSERT INTO brands (name_ar, name_en, logo_url, description_ar, brand_id, sort_order)
VALUES ('DrEyYoO', 'DrEyYoO', '/images/dreyyoo/logo-dreyyoo.jpeg',
        'المشروبات العشبية والعناية الصحية.',
        'dreyyoo', 2)
ON CONFLICT (brand_id) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, logo_url = EXCLUDED.logo_url, description_ar = EXCLUDED.description_ar, sort_order = EXCLUDED.sort_order;

-- إزالة بيانات الكتالوج التجريبية القديمة (SKUs القديمة فقط)
DELETE FROM catalog_items
WHERE brand_id = 'mirad'
  AND sku IN (
    'MIRAD-JODOUR-001', 'MIRAD-SIDR-001', 'MIRAD-MASHAT-001', 'MIRAD-SIFLA-001',
    'MIRAD-ZAIT-001', 'MIRAD-HENNA-001', 'MIRAD-PKG-HAIR-001', 'MIRAD-PKG-BRIDE-001'
  );

-- ============================================================
-- قسم العناية بالشعر — 7 منتجات
-- ============================================================
INSERT INTO catalog_items
  (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price,
   compare_at_price, sku, stock_quantity, is_available, is_featured, image_url,
   metadata_json, sort_order)
VALUES
  ('mirad',
   'السدر', 'Sidr',
   'سدر مصري مطحون ناعم، يُستخدم لغسيل الشعر وتنظيف فروة الرأس بعمق دون مواد كيميائية قاسية. يمنح الشعر لمعاناً طبيعياً ويخفف الدهون والتراكمات، ويُعد بديلاً طبيعياً لطيفاً للشامبو.',
   'Fine Egyptian sidr powder for deep scalp cleansing and natural hair shine.',
   'product', 0.125, 185.00, NULL, 'MIRAD-SIDR', 135, 1, 1,
   '/images/mirad/sidr.jpg',
   '{"section":"hair","availability":"available","tagline":"نعومة من الطبيعة لفروة صحية وشعر أقوى","suitable_for":"جميع أنواع الشعر، وخاصة الشعر الدهني والذي يعاني من التساقط أو القشرة أو فقدان الحيوية.","ingredients":["أوراق السدر المصرية المطحونة"],"benefits":["ينظّف فروة الرأس بعمق ويزيل التراكمات والدهون","يقوّي بصيلات الشعر ويقلل التساقط","يمنح الشعر نعومة ولمعاناً طبيعياً","يخفف القشرة والحكة ويهدّئ الفروة"],"features":["طحن ناعم سهل الاستخدام","بدون إضافات كيميائية","مناسب للاستخدام الأسبوعي"],"usage":["خذي 3–4 ملاعق من السدر في وعاء مناسب.","أضيفي الماء الدافئ تدريجياً واخلطي حتى تتكوّن عجينة ناعمة كالزبادي.","أضيفي ملعقة صغيرة من زيت جوز الهند أو الزيتون للترطيب (اختياري).","وزّعي الخليط على فروة الرأس والشعر من الجذور حتى الأطراف.","اتركيه 30–45 دقيقة، ثم اغسليه بالماء الفاتر.","كرّري مرة واحدة أسبوعياً للحصول على أفضل نتيجة."],"usage_card":["الكمية: 3–4 ملاعق لكل استخدام.","الماء: دافئ وليس مغلياً.","المدة: 30–45 دقيقة على الشعر.","التكرار: مرة أسبوعياً."],"variants":[{"id":"sidr-125","label":"125 جم","price":185,"compare_at_price":null,"stock_quantity":60,"sku":"MIRAD-SIDR-125"},{"id":"sidr-200","label":"200 جم","price":300,"compare_at_price":null,"stock_quantity":45,"sku":"MIRAD-SIDR-200"},{"id":"sidr-300","label":"300 جم","price":450,"compare_at_price":null,"stock_quantity":30,"sku":"MIRAD-SIDR-300"}]}',
   1),

  ('mirad',
   'الحناء الطبيعية', 'Natural Henna',
   'حناء طبيعية ناعمة خالية من الإضافات الكيميائية، تمنح الشعر لوناً بنياً دافئاً متجانساً مع تغذية عميقة للفروة. تُستخدم أيضاً لتقوية الشعر وتقليل التقصف ومنحه كثافة ولمعاناً.',
   'Natural soft henna for warm brown color and deep hair nourishment.',
   'product', 0.125, 125.00, NULL, 'MIRAD-HENNA', 180, 1, 1,
   '/images/mirad/logo-mirad.jpg',
   '{"section":"hair","availability":"available","tagline":"لون دافئ وتغذية عميقة من الطبيعة","suitable_for":"جميع أنواع الشعر، ولمن ترغب في لون طبيعي أو تغذية إضافية للشعر.","ingredients":["مسحوق أوراق الحناء الطبيعية"],"benefits":["تلوّن الشعر بلون بني طبيعي متجانس","تقوّي الشعر وتقلل التقصف","تغذّي الفروة وتهدّئها","بديل طبيعي لطيف للصبغات الكيميائية"],"features":["لون طبيعي متجانس","طحن ناعم وسهل الخلط","مناسبة للشعر والجسم"],"usage":["اخلطي الحناء مع ماء دافئ أو منقوع أعشاب حتى تصبح عجينة ناعمة.","أضيفي ملعقة زيت للترطيب واتركي الخليط 30 دقيقة قبل الاستخدام.","وزّعي على الشعر الجاف أو الرطب وغطّيه بالكامل.","اتركي الخليط 1–3 ساعات حسب درجة اللون المطلوبة.","اغسلي الشعر جيداً بالبلسم والماء الفاتر."],"usage_card":["الخلط: ماء دافئ أو منقوع أعشاب.","التحضير: اتركي العجينة 30 دقيقة.","المدة: 1–3 ساعات حسب اللون.","الغسل: بلسم ثم ماء فاتر."],"variants":[{"id":"henna-125","label":"125 جم","price":125,"compare_at_price":null,"stock_quantity":80,"sku":"MIRAD-HENNA-125"},{"id":"henna-200","label":"200 جم","price":200,"compare_at_price":null,"stock_quantity":60,"sku":"MIRAD-HENNA-200"},{"id":"henna-300","label":"300 جم","price":300,"compare_at_price":null,"stock_quantity":40,"sku":"MIRAD-HENNA-300"}]}',
   2),

  ('mirad',
   'المشاط البني', 'Brown Mashat',
   'مشاط بني مطحون من أعشاب مختارة، يساعد على تنعيم الشعر وتغذية فروة الرأس وتقليل التساقط. يُستخدم كحمام زيت أو كخلطة غسيل أسبوعية ضمن الروتين الطبيعي.',
   'Ground brown mashat herbal blend for smoothing, nourishment and reduced shedding.',
   'product', 0.125, 280.00, NULL, 'MIRAD-MASHAT-BROWN', 105, 1, 1,
   '/images/mirad/logo-mirad.jpg',
   '{"section":"hair","availability":"available","tagline":"خلطة أعشاب لتنعيم الشعر ودعم كثافته","suitable_for":"الشعر الجاف والمتشابك، والشعر الذي يحتاج إلى تنعيم وتغذية إضافية.","ingredients":["المشاط البني المطحون","أعشاب طبيعية مختارة"],"benefits":["ينعّم الشعر ويقلل التشابك","يغذّي الفروة ويقوّي الجذور","يقلل التساقط ويدعم كثافة الشعر","رائحة أعشاب طبيعية مهدئة"],"features":["خلطة أعشاب متوازنة","مناسبة للاستخدام الأسبوعي","طحن ناعم"],"usage":["اخلطي المشاط مع ماء دافئ لعمل عجينة ناعمة.","أضيفي القليل من الزيت الدافئ واخلطي جيداً.","طبّقي على الشعر من الجذور حتى الأطراف.","غطّي الشعر واتركي الخليط 45–60 دقيقة.","اغسلي بالماء الفاتر ثم الشامبو الطبيعي."],"usage_card":["الخلط: ماء دافئ + زيت دافئ.","المدة: 45–60 دقيقة.","التكرار: مرة أسبوعياً.","الغسل: ماء فاتر وشامبو طبيعي."],"variants":[{"id":"mashat-brown-125","label":"125 جم","price":280,"compare_at_price":null,"stock_quantity":50,"sku":"MIRAD-MASHAT-BROWN-125"},{"id":"mashat-brown-200","label":"200 جم","price":450,"compare_at_price":null,"stock_quantity":35,"sku":"MIRAD-MASHAT-BROWN-200"},{"id":"mashat-brown-300","label":"300 جم","price":675,"compare_at_price":null,"stock_quantity":20,"sku":"MIRAD-MASHAT-BROWN-300"}]}',
   3),

  ('mirad',
   'المشاط الأخضر', 'Green Mashat',
   'مشاط أخضر مطحون، خلطة أعشاب غنية بالعناصر الطبيعية التي تنظّف الفروة وتغذّي الشعر وتمنحه كثافة ولمعاناً. خيار مثالي لروتين طبيعي متكامل.',
   'Green mashat herbal blend for scalp cleansing, density and natural shine.',
   'product', 0.300, 380.00, 450.00, 'MIRAD-MASHAT-GREEN', 25, 1, 0,
   '/images/mirad/mashat-green.webp',
   '{"section":"hair","availability":"available","tagline":"أعشاب غنية لكثافة ولمعان طبيعي","suitable_for":"الشعر الدهني والمتوسط الكثافة، ولمن تبحث عن لمعان وقوة طبيعية.","ingredients":["المشاط الأخضر المطحون","أعشاب طبيعية"],"benefits":["ينظّف الفروة ويقلل الدهون","يدعم كثافة الشعر","يقلل القشرة والحكة","يمنح لمعاناً طبيعياً"],"features":["عرض خاص بخصم 15%","عبوة 300 جم","خلطة أعشاب مركزة"],"usage":["اخلطي كمية مناسبة من المشاط الأخضر مع ماء دافئ.","أضيفي زيتاً مناسباً واتركي الخليط 15 دقيقة.","وزّعي على الشعر وغطّيه لمدة 45 دقيقة.","اغسلي جيداً بالماء الفاتر."],"usage_card":["المدة: 45 دقيقة.","الخلط: ماء دافئ + زيت.","العرض: خصم 15% على عبوة 300 جم."],"variants":[{"id":"mashat-green-300","label":"300 جم","price":380,"compare_at_price":450,"stock_quantity":25,"sku":"MIRAD-MASHAT-GREEN-300"}]}',
   4),

  ('mirad',
   'تاج الأعشاب', 'Herb Crown',
   'خلطة أعشاب مركّزة للعناية بفروة الرأس، تُستخدم كحمام بخار أو منقوع أو خلطة زيت. تساعد على تحفيز الدورة الدموية ودعم نمو الشعر وتهدئة القشرة.',
   'Concentrated herbal blend for scalp stimulation, hair growth support and dandruff relief.',
   'product', 0.050, 90.00, NULL, 'MIRAD-HERB-CROWN', 120, 1, 0,
   '/images/mirad/logo-mirad.jpg',
   '{"section":"hair","availability":"available","tagline":"خلطة أعشاب مركّزة لتحفيز الفروة ودعم النمو","suitable_for":"فروة الرأس المجهدة، والشعر الذي يحتاج إلى تحفيز ودعم للنمو.","ingredients":["خلطة أعشاب مجففة مختارة"],"benefits":["تحفّز الدورة الدموية في الفروة","تدعم نمو الشعر وتقلل التساقط","تهدّئ القشرة والحكة","تمنح إحساساً بالانتعاش"],"features":["ثلاث طرق استخدام","مناسبة للفروة الحساسة","خلطة مركّزة"],"usage":["كحمام أعشاب: اغلي ملعقة كبيرة في لتر ماء، اتركيه يبرد قليلاً ثم اسكبي على الشعر بعد الغسل ودلّكي الفروة.","كمنقوع زيتي: انقعي ملعقتين في زيت دافئ لمدة 24 ساعة، صفّي، واستخدمي الزيت 2–3 مرات أسبوعياً.","كخلطة: اخلطي ملعقة مع ماء ورد أو زبادي، طبّقي على الفروة 30 دقيقة ثم اغسلي."],"usage_card":["الطريقة الأولى: حمام أعشاب دافئ على الفروة.","الطريقة الثانية: منقوع زيتي لمدة 24 ساعة.","الطريقة الثالثة: خلطة مع ماء ورد أو زبادي 30 دقيقة."],"variants":[{"id":"crown-50","label":"50 جم","price":90,"compare_at_price":null,"stock_quantity":70,"sku":"MIRAD-HERB-CROWN-50"},{"id":"crown-100","label":"100 جم","price":150,"compare_at_price":null,"stock_quantity":50,"sku":"MIRAD-HERB-CROWN-100"}]}',
   5),

  ('mirad',
   'زيت وهيبة', 'Wahiba Oil',
   'زيت طبيعي مركّز للعناية بالشعر، يغذّي البصيلات ويرطّب الأطراف ويمنح لمعاناً صحياً دون ثقل أو دهنية زائدة. مناسب للاستخدام قبل الغسل أو كحمام زيت مسائي.',
   'Concentrated natural oil that nourishes follicles, softens ends and adds healthy shine.',
   'product', 0.030, 150.00, NULL, 'MIRAD-WAHIBA-OIL', 90, 1, 1,
   '/images/mirad/zait.jpg',
   '{"section":"hair","availability":"available","tagline":"تغذية مركّزة ولمعان صحي دون ثقل","suitable_for":"جميع أنواع الشعر، وخاصة الأطراف الجافة والشعر الباهت.","ingredients":["زيوت طبيعية مركّزة"],"benefits":["يغذّي فروة الرأس والبصيلات","يرطّب الأطراف الجافة ويقلل التقصف","يدعم كثافة الشعر ولمعانه","خفيف وسهل الامتصاص"],"features":["عبوة 30 مل","قوام خفيف","رائحة طبيعية هادئة"],"usage":["ضعي بضع قطرات على فروة الرأس.","دلّكي بلطف بأطراف أصابعك لمدة 5 دقائق.","وزّعي الباقي على أطراف الشعر.","اتركيه ساعتين أو ليلة كاملة ثم اغسلي."],"usage_card":["الكمية: بضع قطرات.","التدليك: 5 دقائق على الفروة.","المدة: ساعتان أو ليلة كاملة."],"variants":[{"id":"oil-30","label":"30 مل","price":150,"compare_at_price":null,"stock_quantity":90,"sku":"MIRAD-WAHIBA-OIL-30"}]}',
   6),

  ('mirad',
   'جذور', 'Juzur',
   'أعشاب الجذور المصرية، خلطة تقليدية لدعم كثافة الشعر وتقليل التساقط. تُستخدم كغسول عشبي أو منقوع زيتي ضمن روتين العناية الأسبوعي.',
   'Traditional Egyptian root herbs to support hair density and reduce shedding.',
   'product', 0.010, 60.00, NULL, 'MIRAD-JUZUR', 100, 1, 0,
   '/images/mirad/jodour.jpg',
   '{"section":"hair","availability":"available","tagline":"خلطة الجذور المصرية لدعم الكثافة","suitable_for":"الشعر الخفيف والمتساقط، ولمن تبحث عن خلطة أعشاب تقليدية.","ingredients":["خلطة أعشاب الجذور المصرية"],"benefits":["تدعم كثافة الشعر","تقلل التساقط","تنشّط فروة الرأس","مناسبة للاستخدام الأسبوعي"],"features":["عبوة 10 جم","خلطة تقليدية","طريقتان للاستخدام"],"usage":["كغسول: انقعي ملعقة كبيرة في كوب ماء مغلي لمدة 15 دقيقة، صفّي، واستخدمي الماء على الشعر بعد الغسل مع تدليك الفروة.","كمنقوع زيتي: أضيفي ملعقة إلى زيت دافئ واتركيه 3 أيام، صفّي واستخدميه 2–3 مرات أسبوعياً."],"usage_card":["كغسول: منقوع 15 دقيقة.","كزيت: نقع 3 أيام ثم تصفية.","التكرار: 2–3 مرات أسبوعياً."],"variants":[{"id":"juzur-10","label":"10 جم","price":60,"compare_at_price":null,"stock_quantity":100,"sku":"MIRAD-JUZUR-10"}]}',
   7),

  -- ============================================================
  -- قسم العناية بالبشرة — منتج واحد
  -- ============================================================
  ('mirad',
   'جواشا للوجه', 'Face Gua Sha',
   'جواشا طبيعية للوجه، أداة تدليك تساعد على تنشيط الدورة الدموية وتخفيف الانتفاخ وتحسين مظهر البشرة. تُستخدم مع السيروم أو الزيت لتعزيز الامتصاص.',
   'Natural face gua sha tool for circulation, de-puffing and better serum absorption.',
   'product', NULL, 500.00, NULL, 'MIRAD-GUASHA', 0, 0, 0,
   '/images/mirad/logo-mirad.jpg',
   '{"section":"skin","availability":"out_of_stock","tagline":"تدليك لطيف لإشراقة وانتفاخ أقل","suitable_for":"جميع أنواع البشرة، ولمن ترغب في روتين تدليك منزلي بسيط.","ingredients":["حجر الجواشا الطبيعي"],"benefits":["تنشّط الدورة الدموية وتضفي إشراقة","تساعد على تخفيف الانتفاخ","تدعم امتصاص السيروم","مناسبة لجميع أنواع البشرة"],"features":["قطعة واحدة","سهلة التنظيف","مناسبة للاستخدام اليومي"],"usage":["نظّفي الوجه وضعي سيروم أو زيتاً خفيفاً.","ابدئي من منتصف الوجه للخارج بحركات لطيفة.","مرّري الأداة على الفك والوجنتين والجبهة.","استخدميها 5–10 دقائق ثم أزيلي البقايا."],"usage_card":["المدة: 5–10 دقائق.","الاتجاه: من المنتصف للخارج.","مع سيروم أو زيت خفيف."],"variants":[{"id":"guasha-1","label":"قطعة واحدة","price":500,"compare_at_price":null,"stock_quantity":0,"sku":"MIRAD-GUASHA-1"}]}',
   8),

  -- ============================================================
  -- قسم العناية بالجسم — منتج واحد
  -- ============================================================
  ('mirad',
   'الصقلة المصرية', 'Egyptian Sifla',
   'خلطة الصقلة المصرية التقليدية، مقشّر طبيعي للجسم بمكونات عشبية تمنح البشرة نظافة عميقة ونعومة ورائحة منعشة. مثالية للاستخدام قبل المناسبات أو ضمن روتين أسبوعي.',
   'Traditional Egyptian sifla scrub with herbal ingredients for deep cleansing and softness.',
   'product', 0.030, 70.00, NULL, 'MIRAD-SIFLA', 90, 1, 0,
   '/images/mirad/sigala.jpg',
   '{"section":"body","availability":"available","tagline":"تقشير طبيعي ونعومة برائحة منعشة","suitable_for":"جميع أنواع البشرة، وخاصة البشرة الباهتة أو الجافة.","ingredients":["الورد المجفف","الريحان","اليانسون","السوس","أعشاب طبيعية"],"benefits":["تقشّر خلايا الجلد الميتة","تمنح البشرة نعومة ونظافة عميقة","رائحة عشبية منعشة","تحضّر البشرة للترطيب"],"features":["مكونات عشبية","عبوتان 30/80 جم","مناسبة للاستخدام الأسبوعي"],"usage":["اخلطي كمية من الصقلة مع ماء دافئ حتى تصبح عجينة.","وزّعيها على الجسم بحركات دائرية لطيفة.","اتركيها 10–15 دقيقة.","اغسلي الجسم بالماء الفاتر ثم رطّبي."],"usage_card":["المدة: 10–15 دقيقة.","الحركة: دائرية لطيفة.","بعدها: غسل وترطيب."],"variants":[{"id":"sifla-30","label":"30 جم","price":70,"compare_at_price":null,"stock_quantity":55,"sku":"MIRAD-SIFLA-30"},{"id":"sifla-80","label":"80 جم","price":120,"compare_at_price":null,"stock_quantity":35,"sku":"MIRAD-SIFLA-80"}]}',
   9)
ON CONFLICT (brand_id, sku) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, description_ar = EXCLUDED.description_ar, description_en = EXCLUDED.description_en, type = EXCLUDED.type, weight = EXCLUDED.weight, price = EXCLUDED.price, compare_at_price = EXCLUDED.compare_at_price, stock_quantity = EXCLUDED.stock_quantity, is_available = EXCLUDED.is_available, is_featured = EXCLUDED.is_featured, image_url = EXCLUDED.image_url, package_items_json = EXCLUDED.package_items_json, metadata_json = EXCLUDED.metadata_json, sort_order = EXCLUDED.sort_order, updated_at = now();

-- ============================================================
-- الباكدجات — 4 باكدجات مستقلة عن المنتجات الفردية
-- ============================================================
INSERT INTO catalog_items
  (brand_id, name_ar, name_en, description_ar, description_en, type, weight, price,
   compare_at_price, sku, stock_quantity, is_available, is_featured, image_url,
   package_items_json, metadata_json, sort_order)
VALUES
  ('mirad',
   'باكدج نينو', 'Nino Bundle',
   'باكدج نينو للعناية الأولى بالشعر، يجمع أساسيات الروتين الطبيعي في مجموعة واحدة. مناسب لمن تبدأ رحلتها مع العناية الطبيعية وتريد خطة واضحة وبسيطة.',
   'Nino starter bundle with the essentials of a natural hair care routine.',
   'package', NULL, 635.00, NULL, 'MIRAD-PKG-NINO', 20, 1, 1,
   '/images/mirad/logo-mirad.jpg',
   '["سدر 125 جم","حناء 125 جم","زيت وهيبة 30 مل","كارت طريقة الاستخدام"]',
   '{"section":"package","availability":"available","tagline":"بداية مثالية لروتين شعر طبيعي","suitable_for":"المبتدئات في الروتين الطبيعي، والشعر الخفيف إلى المتوسط.","benefits":["روتين متكامل للمبتدئات","مكونات طبيعية مختارة","كارت استخدام واضح","قيمة أفضل من شراء المنتجات منفردة"],"features":["يشمل كارت طريقة الاستخدام","مناسب لشهر تقريباً","الشحن يُحسب عند الطلب"],"free_shipping":false,"package_contents":["سدر 125 جم","حناء 125 جم","زيت وهيبة 30 مل","كارت طريقة الاستخدام"],"usage":["ابدئي بغسيل الشعر بالسدر مرة أسبوعياً.","استخدمي الحناء كل 3–4 أسابيع للون والتغذية.","دلّكي زيت وهيبة على الفروة قبل الغسل.","تابعي النتيجة لمدة 6 أسابيع."],"usage_card":["الأسبوع 1–2: غسيل بالسدر مرة أسبوعياً.","الأسبوع 3: استخدام الحناء للون والتغذية.","قبل كل غسل: تدليك زيت وهيبة 30 دقيقة."],"follow_up_card":[],"discount_card":null,"gift":null,"variants":[{"id":"nino-bundle","label":"الباكدج كامل","price":635,"compare_at_price":null,"stock_quantity":20,"sku":"MIRAD-PKG-NINO"}]}',
   10),

  ('mirad',
   'باكدج الدلال', 'Dalal Bundle',
   'باكدج الدلال عناية متكاملة للشعر والبشرة، بمكونات مختارة تمنحك إحساساً بالدلال والاهتمام. مجموعة متوازنة تجمع أساسيات العناية الأسبوعية في باكدج واحد.',
   'Dalal bundle for complete hair and body care with selected natural ingredients.',
   'package', NULL, 1170.00, NULL, 'MIRAD-PKG-DALAL', 15, 1, 1,
   '/images/mirad/sigala.jpg',
   '["سدر 200 جم","مشاط بني 125 جم","زيت وهيبة 30 مل","الصقلة المصرية 30 جم","كارت طريقة الاستخدام","كارت المتابعة والنصائح"]',
   '{"section":"package","availability":"available","tagline":"عناية متكاملة للشعر والبشرة","suitable_for":"من تريد روتين عناية متكامل للشعر والبشرة في مجموعة واحدة.","benefits":["عناية متكاملة للشعر والبشرة","مكونات طبيعية مختارة","كروت استخدام ومتابعة","قيمة مميزة مقابل الشراء المنفرد"],"features":["يشمل كارت استخدام وكارت متابعة","مناسب لروتين أسبوعي","تغليف بعناية"],"free_shipping":false,"package_contents":["سدر 200 جم","مشاط بني 125 جم","زيت وهيبة 30 مل","الصقلة المصرية 30 جم","كارت طريقة الاستخدام","كارت المتابعة والنصائح"],"usage":["خصّصي يومين أسبوعياً للعناية بالشعر.","استخدمي السدر أو المشاط بالتناوب.","دلّكي زيت وهيبة قبل الغسل.","استخدمي الصقلة المصرية للجسم مرة أسبوعياً."],"usage_card":["الشعر: سدر أسبوعياً + مشاط كل أسبوعين.","الزيت: تدليك قبل الغسل.","الجسم: الصقلة مرة أسبوعياً."],"follow_up_card":["تابعي النتيجة كل أسبوعين.","قلّلي الحرارة والشد على الشعر.","اشربي ماء كافياً ونامي جيداً."],"discount_card":null,"gift":null,"variants":[{"id":"dalal-bundle","label":"الباكدج كامل","price":1170,"compare_at_price":null,"stock_quantity":15,"sku":"MIRAD-PKG-DALAL"}]}',
   11),

  ('mirad',
   'باكدج الفخامة', 'Fakhama Bundle',
   'باكدج الفخامة، تجربة عناية راقية تجمع أقوى منتجات مِيرَاد في مجموعة واحدة. يشمل شحناً مجانياً لأي مكان في مصر، وكارت خصم 10% على الطلب القادم، وهدية من اختيارك.',
   'Fakhama premium bundle with free shipping across Egypt, a 10% discount card and a gift.',
   'package', NULL, 1130.00, NULL, 'MIRAD-PKG-FAKHAMA', 10, 1, 1,
   '/images/mirad/logo-mirad.jpg',
   '["سدر 300 جم","مشاط بني 200 جم","زيت وهيبة 30 مل","جواشا للوجه","الصقلة المصرية 80 جم","كارت الاستخدام","كارت المتابعة والنصائح","كارت خصم 10% على الطلب القادم","هدية من اختيارك"]',
   '{"section":"package","availability":"available","tagline":"تجربة عناية راقية مع شحن مجاني وهدية","suitable_for":"من تريد تجربة العناية الكاملة بأفضل قيمة، وللإهداء أيضاً.","benefits":["أقوى منتجات مِيرَاد في باكدج واحد","شحن مجاني لأي مكان في مصر","خصم 10% على الطلب القادم","هدية من اختيارك"],"features":["شحن مجاني","كارت خصم 10%","هدية من اختيارك","كروت استخدام ومتابعة"],"free_shipping":true,"package_contents":["سدر 300 جم","مشاط بني 200 جم","زيت وهيبة 30 مل","جواشا للوجه","الصقلة المصرية 80 جم","كارت الاستخدام","كارت المتابعة والنصائح","كارت خصم 10% على الطلب القادم","هدية من اختيارك"],"usage":["ابدئي بالسدر لتنظيف الفروة أسبوعياً.","استخدمي المشاط البني كل أسبوعين للتنعيم.","دلّكي زيت وهيبة قبل الغسل.","استخدمي جواشا للوجه مع السيروم.","خصّصي جلسة صقلة للجسم أسبوعياً."],"usage_card":["الشعر: سدر أسبوعياً + مشاط كل أسبوعين.","الوجه: جواشا 5–10 دقائق مع السيروم.","الجسم: صقلة أسبوعياً ثم ترطيب."],"follow_up_card":["استخدمي كارت الخصم في طلبك القادم.","تابعي النتيجة شهراً كاملاً.","احفظي الهدية للاستخدام حسب تعليماتها."],"discount_card":"خصم 10% على الطلب القادم — الكود داخل الباكدج.","gift":"هدية من اختيارك داخل الباكدج.","variants":[{"id":"fakhama-bundle","label":"الباكدج كامل","price":1130,"compare_at_price":null,"stock_quantity":10,"sku":"MIRAD-PKG-FAKHAMA"}]}',
   12),

  ('mirad',
   'باكدج الملكة', 'Queen Bundle',
   'باكدج الملكة، أكبر مجموعة عناية من مِيرَاد، تجمع المنتجات الأساسية والرفاهية في تجربة واحدة. يشمل شحناً مجانياً، وكارت خصم 10%، وهدية من اختيارك.',
   'Queen bundle, the largest Mirad care collection with free shipping, a 10% card and a gift.',
   'package', NULL, 1665.00, NULL, 'MIRAD-PKG-QUEEN', 8, 1, 1,
   '/images/mirad/logo-mirad.jpg',
   '["سدر 300 جم","حناء 300 جم","مشاط بني 300 جم","زيت وهيبة 30 مل","جواشا للوجه","الصقلة المصرية 80 جم","كارت الاستخدام","كارت المتابعة والنصائح","كارت خصم 10% على الطلب القادم","هدية من اختيارك"]',
   '{"section":"package","availability":"available","tagline":"أقصى عناية… لأنك تستحقينها","suitable_for":"من تريد العناية القصوى لشعرها وبشرتها وجسمها في باكدج واحد.","benefits":["أكبر مجموعة عناية من مِيرَاد","شحن مجاني","خصم 10% على الطلب القادم","هدية من اختيارك"],"features":["شحن مجاني","كارت خصم 10%","هدية من اختيارك","كروت استخدام ومتابعة"],"free_shipping":true,"package_contents":["سدر 300 جم","حناء 300 جم","مشاط بني 300 جم","زيت وهيبة 30 مل","جواشا للوجه","الصقلة المصرية 80 جم","كارت الاستخدام","كارت المتابعة والنصائح","كارت خصم 10% على الطلب القادم","هدية من اختيارك"],"usage":["وزّعي روتين الشعر على أسبوعين بالتناوب بين السدر والمشاط.","استخدمي الحناء كل 3–4 أسابيع.","دلّكي زيت وهيبة قبل كل غسل.","استخدمي جواشا للوجه بانتظام.","خصّصي جلسة صقلة أسبوعياً للجسم."],"usage_card":["الشعر: سدر ومشاط بالتناوب أسبوعياً.","الحناء: كل 3–4 أسابيع.","الوجه: جواشا بانتظام.","الجسم: صقلة أسبوعياً."],"follow_up_card":["استخدمي كارت الخصم في طلبك القادم.","تابعي النتيجة شهرياً.","احفظي الهدية للاستخدام حسب تعليماتها."],"discount_card":"خصم 10% على الطلب القادم — الكود داخل الباكدج.","gift":"هدية من اختيارك داخل الباكدج.","variants":[{"id":"queen-bundle","label":"الباكدج كامل","price":1665,"compare_at_price":null,"stock_quantity":8,"sku":"MIRAD-PKG-QUEEN"}]}',
   13)
ON CONFLICT (brand_id, sku) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, description_ar = EXCLUDED.description_ar, description_en = EXCLUDED.description_en, type = EXCLUDED.type, weight = EXCLUDED.weight, price = EXCLUDED.price, compare_at_price = EXCLUDED.compare_at_price, stock_quantity = EXCLUDED.stock_quantity, is_available = EXCLUDED.is_available, is_featured = EXCLUDED.is_featured, image_url = EXCLUDED.image_url, package_items_json = EXCLUDED.package_items_json, metadata_json = EXCLUDED.metadata_json, sort_order = EXCLUDED.sort_order, updated_at = now();

-- ============================================================
-- الكوبونات (بالجنيه المصري)
-- ============================================================
DELETE FROM coupons WHERE brand_id = 'mirad' AND code IN ('WELCOME10', 'SAVE5');
INSERT INTO coupons
  (code, name_ar, name_en, type, value, min_order_amount, max_uses, is_active, brand_id)
VALUES
  ('WELCOME10', 'كوبون ترحيبي 10%', 'Welcome 10% Coupon', 'percentage', 10, 300.00, NULL, 1, 'mirad'),
  ('SAVE50', 'وفر 50 جنيهاً', 'Save 50 EGP', 'fixed', 50, 500.00, NULL, 1, 'mirad')
ON CONFLICT (brand_id, code) DO UPDATE SET name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, type = EXCLUDED.type, value = EXCLUDED.value, min_order_amount = EXCLUDED.min_order_amount, max_uses = EXCLUDED.max_uses, is_active = EXCLUDED.is_active, updated_at = now();

-- ============================================================
-- الشحن حسب المحافظة — مصر
-- ============================================================
DELETE FROM shipping_rates WHERE brand_id = 'mirad';
-- أسعار الشحن المعتمدة للمحافظات الـ27 (بالجنيه المصري)، مطابقة لـ src/lib/shipping/egypt.ts
INSERT INTO shipping_rates
  (province, price, is_free, is_free_above_amount, brand_id, sort_order)
VALUES
  ('القاهرة', 112.00, 0, NULL, 'mirad', 1),
  ('الجيزة', 112.00, 0, NULL, 'mirad', 2),
  ('الإسكندرية', 117.00, 0, NULL, 'mirad', 3),
  ('القليوبية', 125.00, 0, NULL, 'mirad', 4),
  ('الدقهلية', 125.00, 0, NULL, 'mirad', 5),
  ('الشرقية', 125.00, 0, NULL, 'mirad', 6),
  ('الغربية', 125.00, 0, NULL, 'mirad', 7),
  ('المنوفية', 125.00, 0, NULL, 'mirad', 8),
  ('البحيرة', 125.00, 0, NULL, 'mirad', 9),
  ('كفر الشيخ', 125.00, 0, NULL, 'mirad', 10),
  ('دمياط', 125.00, 0, NULL, 'mirad', 11),
  ('بورسعيد', 125.00, 0, NULL, 'mirad', 12),
  ('الإسماعيلية', 125.00, 0, NULL, 'mirad', 13),
  ('السويس', 125.00, 0, NULL, 'mirad', 14),
  ('الفيوم', 155.00, 0, NULL, 'mirad', 15),
  ('بني سويف', 155.00, 0, NULL, 'mirad', 16),
  ('المنيا', 155.00, 0, NULL, 'mirad', 17),
  ('أسيوط', 155.00, 0, NULL, 'mirad', 18),
  ('سوهاج', 155.00, 0, NULL, 'mirad', 19),
  ('قنا', 155.00, 0, NULL, 'mirad', 20),
  ('الأقصر', 155.00, 0, NULL, 'mirad', 21),
  ('أسوان', 155.00, 0, NULL, 'mirad', 22),
  ('البحر الأحمر', 155.00, 0, NULL, 'mirad', 23),
  ('مطروح', 155.00, 0, NULL, 'mirad', 24),
  ('شمال سيناء', 300.00, 0, NULL, 'mirad', 25),
  ('جنوب سيناء', 300.00, 0, NULL, 'mirad', 26),
  ('الوادي الجديد', 300.00, 0, NULL, 'mirad', 27);

-- ============================================================
-- محتوى الموقع
-- ============================================================
INSERT INTO site_content (key_name, value_ar, value_en, locale, brand_id, updated_at)
VALUES
  ('brand_name',
   'مِيرَاد', 'Mirad', 'ar', 'mirad', now()),
  ('welcome_message',
   'مرحباً بك في مِيرَاد — استمدي جمالك من قلب الطبيعة.', 'Welcome to Mirad.', 'ar', 'mirad', now()),
  ('about_us',
   'مِيرَاد اسم يعني العطاء والضيافة. بدأت الحكاية من الإيمان بأن الجمال الحقيقي يأتي من مكوّنات طبيعية صادقة وروتين بسيط يمكن الالتزام به. نقدّم السدر والحناء والمشاط والأعشاب والزيوت وباكدجات عناية جاهزة للشعر والبشرة والجسم، مع كروت استخدام ومتابعة تجعل التجربة أوضح وأسهل.',
   'Mirad is a natural care brand offering sidr, henna, herbal blends, oils and ready-made care bundles.',
   'ar', 'mirad', now()),
  ('contact_info',
   'واتساب مِيرَاد: +20 11 07125799 | إنستغرام: https://www.instagram.com/mirad___eg | فيسبوك: https://www.facebook.com/share/1AFgGSr8M8/',
   'Mirad WhatsApp: +20 11 07125799 | Instagram and Facebook available.',
   'ar', 'mirad', now()),
  ('shipping_policy',
   'نشحن إلى جميع محافظات مصر. تُحسب تكلفة الشحن حسب المحافظة وتظهر قبل تأكيد الطلب. المدة المتوقعة 2–5 أيام عمل. باكدج الفخامة وباكدج الملكة يشملان شحناً مجانياً لأي مكان في مصر.',
   'Shipping across Egypt, 2–5 business days. Free shipping for Fakhama and Queen bundles.',
   'ar', 'mirad', now()),
  ('return_policy',
   'يمكن مناقشة الاستبدال خلال 14 يوماً من الاستلام للمنتجات المغلقة وغير المستخدمة. المنتجات المفتوحة أو المستخدمة غير قابلة للإرجاع لأسباب صحية. في حال وجود خطأ من جهتنا أو منتج تالف، نتحمل تكلفة الاستبدال.',
   'Exchange within 14 days for unopened unused products. Opened natural products are non-returnable for hygiene reasons.',
   'ar', 'mirad', now()),
  ('faq',
   'كيف أختار الوزن المناسب؟ ابدئي بالوزن الأصغر للتجربة. كم يستغرق الشحن؟ 2–5 أيام عمل داخل مصر. هل يوجد شحن دولي؟ حالياً داخل مصر فقط. هل المنتجات مناسبة للحوامل؟ استشيري الطبيب قبل الاستخدام وقومي باختبار حساسية.',
   'FAQ: choose the smallest size first, shipping 2–5 business days within Egypt, consult a doctor during pregnancy.',
   'ar', 'mirad', now())
ON CONFLICT (brand_id, key_name) DO UPDATE SET value_ar = EXCLUDED.value_ar, value_en = EXCLUDED.value_en, locale = EXCLUDED.locale, updated_at = now();

-- ============================================================
-- المستخدمون (الحساب الأساسي + عميلات + حسابات صاحبات التقييمات)
-- لا تُخزَّن كلمات مرور نصية إطلاقاً. الحساب الأساسي يُعيَّن عند أول دخول
-- من الواجهة كتجزئة PBKDF2-SHA256 (password_hash + salt + iterations).
-- ============================================================
DELETE FROM users
  WHERE brand_id = 'mirad' AND email IN ('admin@mirad.eg', 'moderator@mirad.eg');

INSERT INTO users
  (full_name_ar, full_name_en, email, password_hash, password_salt,
   password_iterations, password_set_at, phone, role, is_email_verified, brand_id)
VALUES
  ('آيات كمال', 'Ayat Kamal', 'ayatkamal284@gmail.com', NULL, NULL,
   NULL, NULL, '+201107125799', 'super_admin', 1, 'mirad') ON CONFLICT (brand_id, email) DO NOTHING;

INSERT INTO users
  (full_name_ar, full_name_en, email, password_hash, phone, role, is_email_verified, brand_id)
VALUES
  ('عميلة تجريبية', 'Test Customer', 'customer@mirad.eg', NULL, '+201107125799', 'customer', 1, 'mirad'),
  ('سارة', 'Sara', 'sara@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('منى', 'Mona', 'mona@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('هبة', 'Heba', 'heba@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('نور', 'Noor', 'noor@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('ريم', 'Reem', 'reem@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('ياسمين', 'Yasmin', 'yasmin@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('أمل', 'Amal', 'amal@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('دينا', 'Dina', 'dina@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('سلمى', 'Salma', 'salma@mirad.eg', NULL, NULL, 'customer', 1, 'mirad'),
  ('مي', 'Mai', 'mai@mirad.eg', NULL, NULL, 'customer', 1, 'mirad') ON CONFLICT (brand_id, email) DO NOTHING;

-- ============================================================
-- تقييمات معتمدة — تطابق الآراء المعروضة في الواجهة
-- ============================================================
DELETE FROM reviews WHERE brand_id = 'mirad' AND source = 'seed';
INSERT INTO reviews
  (brand_id, catalog_item_id, user_id, rating, title_ar, title_en, comment_ar, comment_en,
   is_approved, is_featured, created_at)
VALUES
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-SIDR'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'sara@mirad.eg'),
   5, 'تجربة رائعة', 'Great experience',
   'السدر غيّر شعري تماماً، أصبح أنعم وأقل تساقطاً من أول شهر.',
   NULL, 1, 1, '2026-11-28'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-MASHAT-BROWN'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'mona@mirad.eg'),
   5, 'تنعيم واضح', 'Noticeable smoothing',
   'المشاط البني رائحته جميلة ونتيجته واضحة على تنعيم الشعر.',
   NULL, 1, 1, '2026-11-22'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-PKG-FAKHAMA'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'heba@mirad.eg'),
   5, 'يستاهل', 'Worth it',
   'باكدج الفخامة يستاهل كل جنيه، التغليف راقي والهدية لمسة جميلة.',
   NULL, 1, 1, '2026-11-19'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-HENNA'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'noor@mirad.eg'),
   4, 'لون طبيعي', 'Natural color',
   'الحناء لونها طبيعي وثابت، وتركت شعري ناعماً. أنصح بتجربتها.',
   NULL, 1, 0, '2026-11-15'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-WAHIBA-OIL'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'reem@mirad.eg'),
   5, 'خفيف ومريح', 'Light and comfortable',
   'زيت وهيبة خفيف ومش تقيل، وريحة الشعر بتفضل حلوة.',
   NULL, 1, 0, '2026-11-11'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-HERB-CROWN'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'yasmin@mirad.eg'),
   4, 'راحة للفروة', 'Scalp relief',
   'تاج الأعشاب استخدمته كمنقوع زيتي، فروة رأسي ارتاحت جداً.',
   NULL, 1, 0, '2026-11-06'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-SIFLA'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'amal@mirad.eg'),
   5, 'نعومة فورية', 'Instant softness',
   'الصقلة المصرية ريحتها تحفة وبشرة جسمي بقت ناعمة جداً.',
   NULL, 1, 1, '2026-11-02'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-PKG-NINO'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'dina@mirad.eg'),
   5, 'بداية مثالية', 'Perfect start',
   'باكدج نينو مثالي للبداية، الكروت سهّلت عليّ الالتزام بالروتين.',
   NULL, 1, 0, '2026-10-29'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-JUZUR'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'salma@mirad.eg'),
   4, 'نتيجة مرضية', 'Satisfying result',
   'الجذور كغسول عشبي خفيف على الفروة ونتيجته مرضية.',
   NULL, 1, 0, '2026-10-24'),
  ('mirad',
   (SELECT id FROM catalog_items WHERE brand_id = 'mirad' AND sku = 'MIRAD-PKG-QUEEN'),
   (SELECT id FROM users WHERE brand_id = 'mirad' AND email = 'mai@mirad.eg'),
   5, 'هدية لنفسي', 'A gift to myself',
   'باكدج الملكة هدية لنفسي، كل حاجة فيه ممتازة والشحن كان سريع.',
   NULL, 1, 0, '2026-10-18');

-- لا توجد اشتراكات «أعلمني عند التوفر» مبدئياً؛ تُنشأ من الواجهة.

-- التقييمات المبذورة منشورة ومصدرها seed (لا تدخل طابور المراجعة).
UPDATE reviews SET status = 'approved', source = 'seed' WHERE brand_id = 'mirad';

COMMIT;
