// Public settings. The Supabase publishable key is safe in the browser:
// what it can read and write is limited by Row Level Security in the database.
window.TESLI_CONFIG = {
  supabaseUrl: "https://plcxdfkpgeftnvmeadam.supabase.co",
  supabaseKey: "sb_publishable_CTIVQXdOnYKvE6kvCdcFig_sOgvl0yI",
  // Atmosphere photos from the Stitch design export. Replace with your own
  // photos (put them in an /img folder and write e.g. "img/hero.jpg").
  photos: {
    hero: "https://lh3.googleusercontent.com/aida-public/AB6AXuClLsnc0HX_BXNzOsjO5kL6Wsufxr7ZcvG8bev0fU3l2W9feMakDke58Q6S7EtOCFpEPFZeRxEcvOz62-uwgPzWAYLJX3D9mNp_4ZucYewau5USlJoK1zjE7p-BgIFrxu14CiVk-ohWJz5Yc03AQMh_rNAvk6LD7pAuYMN7m4N24OtWTpoxWZdxQCZfibhbx2e0lgHSNzLIIFLPntMq5Nx-WaDid3Z76IJZ6M2UT6o",
    cafe: "https://lh3.googleusercontent.com/aida-public/AB6AXuBcbYMp-Vn7uqrMWsyCO3H43vQJpCg2mLliT0fm20uRhs9egC2fHQHZ6ukQ55EnmtBksedx2XJXK1MsUG0M-syyY95pvy_I2zmAypDiucSyqSwJeOn0rIN8LKgMTF8K7hXnCw9OAPkLejjlfbbdcu6N95aaIVU52krYcDEtTpUh1WBFe7vLXPq5FzXCzis53-Ci5ffbDf2kqfRRTN2ozQZObpEwgcc_gXUyK2hr0LU",
    roaster: "https://lh3.googleusercontent.com/aida-public/AB6AXuD0w1PV1RvAiBzRYA1CFQuwI9t-imwUgsdnqPrWxbqo1OmYS19lIrjemueupIMHNAzRJRXQd9zauLc3Sz4W69-q_9UHvmm2VLOlkhp0PaTz_9Wrb4GgcBgX83F-Yzei_JWEzu7sWKD4e9QU53lwRxmSBivO_LRKaR7U9fyKkidcfVlAAOVkqkglSl_uES37veuZTf_BbTZfhmE1ITECVhy-g3TqhZyuYCcHtRVM_EY"
  },
  // Elastic gallery on the home page. "cap" is the caption's key in i18n.js.
  // Stock photos from Unsplash (free to use); swap in your own café photos any time.
  gallery: [
    {src: "https://lh3.googleusercontent.com/aida-public/AB6AXuD0w1PV1RvAiBzRYA1CFQuwI9t-imwUgsdnqPrWxbqo1OmYS19lIrjemueupIMHNAzRJRXQd9zauLc3Sz4W69-q_9UHvmm2VLOlkhp0PaTz_9Wrb4GgcBgX83F-Yzei_JWEzu7sWKD4e9QU53lwRxmSBivO_LRKaR7U9fyKkidcfVlAAOVkqkglSl_uES37veuZTf_BbTZfhmE1ITECVhy-g3TqhZyuYCcHtRVM_EY", cap: "gal1"},
    {src: "https://lh3.googleusercontent.com/aida-public/AB6AXuBcbYMp-Vn7uqrMWsyCO3H43vQJpCg2mLliT0fm20uRhs9egC2fHQHZ6ukQ55EnmtBksedx2XJXK1MsUG0M-syyY95pvy_I2zmAypDiucSyqSwJeOn0rIN8LKgMTF8K7hXnCw9OAPkLejjlfbbdcu6N95aaIVU52krYcDEtTpUh1WBFe7vLXPq5FzXCzis53-Ci5ffbDf2kqfRRTN2ozQZObpEwgcc_gXUyK2hr0LU", cap: "gal2"},
    {src: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=1200&q=70&auto=format&fit=crop", cap: "gal3"},
    {src: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=70&auto=format&fit=crop", cap: "gal4"},
    {src: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&q=70&auto=format&fit=crop", cap: "gal5"},
    {src: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=1200&q=70&auto=format&fit=crop", cap: "gal6"}
  ]
};
