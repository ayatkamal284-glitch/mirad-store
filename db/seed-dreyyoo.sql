-- DrEyYoO catalog seed (IDs 201-214)
INSERT OR REPLACE INTO catalog_items (
  id, brand_id, name_ar, description_ar, type, weight, price, compare_at_price,
  sku, stock_quantity, is_available, is_featured, image_url, metadata_json, sort_order, is_deleted
)
VALUES
  (201, 'dreyyoo', 'إقبال - التركيبة اليومية', 'باور، تركيز، وهضم 10/10.', 'product', NULL, 150, NULL, 'DREY-IQBAL', 50, 1, 1, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"iqbal","section":"herbal-blends"}', 1, 0),
  (202, 'dreyyoo', 'صفا - التركيبة المسائية', 'روقان، استرخاء، ونوم هادي.', 'product', NULL, 150, NULL, 'DREY-SAFA', 50, 1, 1, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"safa","section":"herbal-blends"}', 2, 0),
  (203, 'dreyyoo', 'Pinkie - وقت البريود', 'منقذ المغص والنفخة وقت البريود.', 'product', NULL, 150, NULL, 'DREY-PINKIE', 50, 1, 1, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"pinkie","section":"herbal-blends"}', 3, 0),
  (204, 'dreyyoo', 'تَعَافَى - للتعافي والمناعة', 'للتعافي والمناعة والهضم. للبرد والقولون والانتفاخ.', 'product', NULL, 150, NULL, 'DREY-TAAFA', 50, 1, 1, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"taafa","section":"herbal-blends"}', 4, 0),
  (205, 'dreyyoo', 'السَكِينَة - لهدوء الأعصاب', 'سكينة وهدوء، تخفيف التوتر والقلق، ومساعدة على نوم عميق.', 'product', NULL, 150, NULL, 'DREY-SAKINA', 50, 1, 1, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"sakina","section":"herbal-blends"}', 5, 0),
  (206, 'dreyyoo', 'بابونج', 'نوم واسترخاء وتهدئة المغص والقولون.', 'product', 50, 100, NULL, 'DREY-CHAMOMILE', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"chamomile","section":"single-herbs"}', 6, 0),
  (207, 'dreyyoo', 'ورد جوري', 'رفع المزاج، نضارة وتوريد البشرة، تخفيف آلام الدورة.', 'product', 20, 200, NULL, 'DREY-ROSE', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"rose","section":"single-herbs"}', 7, 0),
  (208, 'dreyyoo', 'بنوتة - 3 في 1', 'ميكس أعشاب طبيعي 100 بالمئة - 3 في 1.', 'product', 30, 50, NULL, 'DREY-BANOUTA', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"banouta-3in1","section":"care-snacks"}', 8, 0),
  (209, 'dreyyoo', 'جرانولا', 'سناك صحي، طاقة وشبع.', 'product', NULL, 100, NULL, 'DREY-GRANOLA', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"granola","section":"care-snacks"}', 9, 0),
  (210, 'dreyyoo', 'باكدج ورد جوري + بابونج', 'نوم وروقان + مزاج ونضارة.', 'package', NULL, 260, 300, 'DREY-PKG-ROSE-CHAM', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"pkg-rose-chamomile","section":"package"}', 10, 0),
  (211, 'dreyyoo', 'باكدج التوازن الأنثوي - النسخة المصغرة', 'لو محتارة تبدأي بإيه، جربيهم كلهم.', 'package', NULL, 225, NULL, 'DREY-PKG-BALANCE-MINI', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"pkg-balance-mini","section":"package"}', 11, 0),
  (212, 'dreyyoo', 'البرنامج المتكامل - تدريب + تغذية', 'برنامج 4 أسابيع أونلاين يجمع التدريب والتغذية.', 'package', NULL, 500, NULL, 'DREY-PROG-INTEGRATED', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"program-integrated","section":"online-programs","kind":"program"}', 12, 0),
  (213, 'dreyyoo', 'برنامج التدريب بس', 'برنامج تدريب 4 أسابيع أونلاين بمتابعة.', 'package', NULL, 400, NULL, 'DREY-PROG-TRAINING', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"program-training","section":"online-programs","kind":"program"}', 13, 0),
  (214, 'dreyyoo', 'برنامج التغذية بس', 'برنامج تغذية 4 أسابيع أونلاين بمتابعة.', 'package', NULL, 400, NULL, 'DREY-PROG-NUTRITION', 50, 1, 0, '/images/dreyyoo/logo-dreyyoo.jpeg', '{"slug":"program-nutrition","section":"online-programs","kind":"program"}', 14, 0);
