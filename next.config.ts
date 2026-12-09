import type { NextConfig } from "next";

// Only allow photos from this deployment's Supabase bucket.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const storageHost = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;

const nextConfig: NextConfig = {
  // Rejim (Uşaq/Valideyn) və dil cookie-dən oxunur, səhifələr serverdə hər dəfə qurulur
  images: {
    // admin paneldən yüklənən mütəxəssis fotoları
    remotePatterns: storageHost ? [{ protocol: "https", hostname: storageHost, pathname: "/storage/v1/object/public/specialists/**" }] : [],
  },
};

export default nextConfig;
