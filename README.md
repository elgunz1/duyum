# Duyum · Uşaq inkişaf mərkəzi

Code Academy «Agentlik Günü», Sifariş №1. Agentlik: **Duyum**.

**[Canlı Netlify demosu](https://duyum-elgun.netlify.app/)** · [Orijinal demo](https://duyum-az.netlify.app/) · [Mənbə repo](https://github.com/HemidHesenli/duyum) · **Brend pasportu:** [BREND-PASPORTU.md](BREND-PASPORTU.md)

Valideyn saytda həm əyləncə, həm güvən görsün: sayt iki gözlə açılır.
**Uşaq gözü:** böyüdücü ilə gizli dostlar, Kəşf oyunları, möhürlər.
**Valideyn gözü:** xidmətlər, mütəxəssislər, inkişaf testi, qəbula yazılma.

## Öz kompüterində işə salmaq

Lazımdır: [Node.js](https://nodejs.org) 20 və ya daha yeni.

```bash
git clone https://github.com/HemidHesenli/duyum.git
cd duyum
npm install
cp .env.example .env.local     # Windows PowerShell: copy .env.example .env.local
npm run dev
```

Sonra brauzerdə: http://localhost:3000

## Nə haradadır

| Yer | Nə var |
|---|---|
| `app/(site)/` | Public səhifələr (ana səhifə, xidmətlər, mütəxəssislər, oyunlar, qəbul, əlaqə) |
| `app/admin/` | Admin panel (email + parol + 2FA ilə giriş) |
| `components/` | Səhifə hissələri (header, hero, oyunlar, formalar) |
| `lib/mock/` | Xidmətlər, rəylər, oyunlar (kodda saxlanan mətnlər) |
| `lib/data.ts` | Sayt datanı buradan alır; mütəxəssislər Supabase bazasından gəlir |
| `app/(site)/actions.ts` | Qəbul, əlaqə və test formalarının bazaya yazılması |
| `public/img/` | Şəkillər |

## Texnologiya

Next.js 16 (App Router) · Tailwind CSS 4 · Supabase (baza, giriş, foto anbarı) · Netlify (deploy).
Şriftlər: Baloo 2 (başlıqlar), Poppins (mətn), Nunito (rus dili).

## Təhlükəsizlik

- Admin yolu `/admin` gizli deyil, qoruma girişdədir: sessiya + 2FA + `admins` siyahısı, bazada isə hər cədvəldə RLS qaydaları.
- Repoda yalnız public açar var. `service_role` və digər gizli açarlar heç vaxt koda yazılmır.
- Ziyarətçilərin göndərdiyi məlumatları (ad, telefon) yalnız admin görür.
