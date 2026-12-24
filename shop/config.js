// Public settings. The Supabase publishable key is safe in the browser:
// what it can read and write is limited by Row Level Security in the database.
window.TESLI_CONFIG = {
  supabaseUrl: "https://plcxdfkpgeftnvmeadam.supabase.co",
  supabaseKey: "sb_publishable_CTIVQXdOnYKvE6kvCdcFig_sOgvl0yI",
  // Atmosphere photos, all in the img folder. To use your own, replace a file and keep its name.
  photos: { hero: "img/hero.jpg", cafe: "img/cafe.jpg", roaster: "img/roaster.jpg" },
  // Elastic gallery on the shop's first page. "cap" is the caption's key in i18n.js.
  gallery: [
    {src: "img/roaster.jpg", cap: "gal1"},
    {src: "img/cafe.jpg", cap: "gal2"},
    {src: "img/beans.jpg", cap: "gal3"},
    {src: "img/cup.jpg", cap: "gal4"},
    {src: "img/pour.jpg", cap: "gal5"},
    {src: "img/bar.jpg", cap: "gal6"}
  ],
  // Product photos (upright, 960 x 1200). To use your own, replace a file and keep its name, or add a line for a
  // new product. The id is the product's id in the admin panel. A product without a line keeps its drawing.
  productPhotos: {
    "eth-yirg": "img/products/eth-yirg.jpg",
    "col-huila": "img/products/col-huila.jpg",
    "bra-cerr": "img/products/bra-cerr.jpg",
    "ken-nyeri": "img/products/ken-nyeri.jpg",
    "scale-timer": "img/products/scale-timer.jpg",
    "filters-02": "img/products/filters-02.jpg",
    "dripper-plastic": "img/products/dripper-plastic.jpg",
    "dripper-ceramic": "img/products/dripper-ceramic.jpg",
    "moka-pot": "img/products/moka-pot.jpg",
    "french-press": "img/products/french-press.jpg",
    "gooseneck-kettle": "img/products/gooseneck-kettle.jpg",
    "milk-jug": "img/products/milk-jug.jpg",
    "hand-grinder": "img/products/hand-grinder.jpg",
    "tamper-58": "img/products/tamper-58.jpg"
  },
  // These are stock photos, so product pages say "Photo for illustration".
  // When a product has a photo of the real item, take its id out of this list.
  stockPhotos: ["eth-yirg", "col-huila", "bra-cerr", "ken-nyeri", "scale-timer", "filters-02", "dripper-plastic", "dripper-ceramic", "moka-pot", "french-press", "gooseneck-kettle", "milk-jug", "hand-grinder", "tamper-58"]
};
