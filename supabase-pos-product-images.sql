-- ═══════════════════════════════════════════════════════════════════════
--  صور المنتجات داخل المنظومة — يعيد استخدام مخزن المتجر المشترك
--  (bucket: product-images) في نفس مشروع سوپابيز.
--
--  شغّل هذا الملف مرة واحدة في: Supabase ▸ SQL Editor  (بعد أخذ نسخة احتياطية).
--  آمن للتكرار (idempotent) — يمكن تشغيله أكثر من مرة بلا ضرر.
--
--  ماذا يفعل:
--   1) يضيف عمودين لجدول pos_products:  image_paths / thumbnail_paths  (مصفوفات نصية)
--   2) سياسات تخزين: يسمح للمستخدمين المسجّلين (authenticated) برفع/تعديل/حذف
--      الصور داخل bucket «product-images». القراءة عامة أصلاً (bucket عام).
--   3) استيراد لمرة واحدة: ينسخ صور المتجر الإلكتروني (web_products) الموجودة
--      للمنتجات المطابقة بالكود — بلا المساس بأي صور رفعتها داخل المنظومة.
-- ═══════════════════════════════════════════════════════════════════════

-- ── 1) الأعمدة ──────────────────────────────────────────────────────────
alter table public.pos_products
  add column if not exists image_paths     text[] not null default '{}',
  add column if not exists thumbnail_paths text[] not null default '{}';

-- ── 2) سياسات التخزين (bucket: product-images) ─────────────────────────────
-- (القراءة عامة لأن الـbucket عام؛ نضيف فقط صلاحيات الكتابة للمسجّلين)
drop policy if exists "product-images authenticated insert" on storage.objects;
create policy "product-images authenticated insert"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "product-images authenticated update" on storage.objects;
create policy "product-images authenticated update"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "product-images authenticated delete" on storage.objects;
create policy "product-images authenticated delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images');

-- ── 3) استيراد صور المتجر الموجودة (لمرة واحدة) ───────────────────────────
--   ينسخ فقط حين لا تكون للمنتج صورة داخل المنظومة بعد (لا يطمس عملك).
update public.pos_products p
set image_paths     = coalesce(w.image_paths, '{}'),
    thumbnail_paths = coalesce(w.thumbnail_paths, '{}')
from public.web_products w
where w.code = p.code
  and w.image_paths is not null
  and array_length(w.image_paths, 1) > 0
  and array_length(p.image_paths, 1) is null;   -- المنظومة ليس لها صورة بعد

-- تحقّق سريع (اختياري): كم منتج صار له صورة الآن؟
-- select count(*) from public.pos_products where array_length(image_paths,1) > 0;
