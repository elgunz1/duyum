# Duyum: ayrıca demo mühiti

1. Yeni Supabase layihəsində `supabase/migrations/20261209082000_duyum_initial.sql` migrasiyasını tətbiq edin. Mövcud Duyum layihəsinin məlumatlarını bu bazaya köçürməyin.
2. Yeni Supabase URL və **publishable** açarı Netlify-da `NEXT_PUBLIC_SUPABASE_URL` və `NEXT_PUBLIC_SUPABASE_ANON_KEY` kimi həm build, həm funksiyalar üçün seçin. Demo bildirişi üçün `NEXT_PUBLIC_DUYUM_DEMO_MODE=1` istifadə edin. Heç bir gizli açar bu dəyişənlərdə olmamalıdır.
3. Yalnız etibarlı, təsdiqlənmiş hesablar üçün Supabase Authentication istifadəçisi yaradın. Bazanın idarəetmə rolundan həmin istifadəçinin UUID və e-poçtunu `public.admins` cədvəlinə yazın. Admin hesabı ilk girişdə autentifikator tətbiqi ilə 2FA qurur. Adi istifadəçi özü admin ola bilməz.
4. Mütəxəssis şəkilləri üçün `specialists` adlı açıq anbar yaradılır; bu anbarda yalnız sayt üçün təsdiqlənmiş ictimai şəkillər olmalıdır. Fayl əlavə etmək və silmək üçün admin və 2FA lazımdır.
5. Təzə baza boşdur. Admin paneldən sınaq mütəxəssisi əlavə edib sonra silin. Ziyarətçilər formaları göndərə bilər, amma qəbul, mesaj və test məlumatlarını oxuya bilməzlər. Demo saytında yalnız uydurma test məlumatından istifadə edin.

Son yoxlama: əsas səhifə, AZ/RU və Uşaq/Valideyn keçidləri, formaların sınaq qeydləri, `/admin` yönləndirməsi, 2FA ilə idarəetmə və mütəxəssis fotosu.
