/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // Images hébergées sur Supabase Storage (fonds + détourages)
      { protocol: "https", hostname: "**.supabase.co" },
      // Fonds de démonstration (seed)
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  experimental: {
    // @napi-rs/canvas est un module natif : il doit rester externe au bundle serveur
    serverComponentsExternalPackages: ["@napi-rs/canvas"],
  },
};

export default nextConfig;
