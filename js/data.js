/* ==========================================================
   EDIT HERE — shop settings, drinks and beans.
   Prices are in Georgian lari (GEL) and are PLACEHOLDERS:
   replace them with your final costed prices.
   ========================================================== */

const CONFIG = {
  // WhatsApp number in international format, digits only (no +, no spaces).
  // PLACEHOLDER — replace with the shop's real number before going live.
  whatsapp: "995500000000",
  instagram: "https://instagram.com/",            // replace with your profile URL
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Tbilisi", // replace with your exact place link
  currency: "₾",
  defaultLang: "en",
  languages: ["en", "az", "ru", "ka"]
};

/* tag: black | milk | cold  (used by the menu filter) */
const DRINKS = [
  { id: "espresso", tag: "black", price: 6,
    name: { en: "Espresso", az: "Espresso", ru: "Эспрессо", ka: "ესპრესო" },
    desc: { en: "Double shot of today's house roast.",
            az: "Bugünkü ev qovurmasından ikiqat şot.",
            ru: "Двойной шот сегодняшней обжарки.",
            ka: "დღევანდელი სახლის მოხალული ყავის ორმაგი შოტი." } },
  { id: "americano", tag: "black", price: 7,
    name: { en: "Americano", az: "Amerikano", ru: "Американо", ka: "ამერიკანო" },
    desc: { en: "Espresso lengthened with hot water. Clean and bright.",
            az: "İsti su ilə uzadılmış espresso. Təmiz və parlaq.",
            ru: "Эспрессо с горячей водой. Чистый и яркий вкус.",
            ka: "ცხელი წყლით გაზავებული ესპრესო. სუფთა და ნათელი." } },
  { id: "cortado", tag: "milk", price: 8,
    name: { en: "Cortado", az: "Kortado", ru: "Кортадо", ka: "კორტადო" },
    desc: { en: "Espresso cut with a little warm milk.",
            az: "Az miqdarda isti süd ilə espresso.",
            ru: "Эспрессо с небольшим количеством тёплого молока.",
            ka: "ესპრესო ცოტაოდენი თბილი რძით." } },
  { id: "cappuccino", tag: "milk", price: 8,
    name: { en: "Cappuccino", az: "Kapuçino", ru: "Капучино", ka: "კაპუჩინო" },
    desc: { en: "Espresso, steamed milk and silky foam in equal parts.",
            az: "Espresso, isti süd və ipək kimi köpük bərabər hissələrdə.",
            ru: "Эспрессо, молоко и шелковистая пена в равных частях.",
            ka: "ესპრესო, ათქვეფილი რძე და ნაზი ქაფი თანაბრად." } },
  { id: "flatwhite", tag: "milk", price: 9,
    name: { en: "Flat white", az: "Flat white", ru: "Флэт уайт", ka: "ფლეტ უაითი" },
    desc: { en: "Double ristretto, thin velvet milk. Stronger than a latte.",
            az: "İkiqat ristretto, nazik məxməri süd. Lattedən güclü.",
            ru: "Двойной ристретто и тонкий слой бархатного молока. Крепче латте.",
            ka: "ორმაგი რისტრეტო, თხელი ხავერდოვანი რძე. ლატეზე ძლიერი." } },
  { id: "latte", tag: "milk", price: 9,
    name: { en: "Latte", az: "Latte", ru: "Латте", ka: "ლატე" },
    desc: { en: "Espresso with plenty of steamed milk. Soft and round.",
            az: "Bol isti süd ilə espresso. Yumşaq və dolğun.",
            ru: "Эспрессо с большим количеством молока. Мягкий и округлый.",
            ka: "ესპრესო უხვი ათქვეფილი რძით. რბილი და მრგვალი." } },
  { id: "v60", tag: "black", price: 10,
    name: { en: "V60 pour-over", az: "V60 filtr", ru: "Пуровер V60", ka: "V60 ფილტრი" },
    desc: { en: "Single origin, brewed by hand. Ask for today's bean.",
            az: "Tək mənşəli, əl ilə dəmlənir. Bugünkü dənəni soruşun.",
            ru: "Моносорт, заваренный вручную. Спросите о сегодняшнем зерне.",
            ka: "ერთი წარმოშობის, ხელით მოდუღებული. იკითხეთ დღევანდელი მარცვალი." } },
  { id: "coldbrew", tag: "cold", price: 10,
    name: { en: "Cold brew", az: "Soyuq dəmləmə", ru: "Колд брю", ka: "ცივი მოდუღება" },
    desc: { en: "Steeped 18 hours. Smooth, chocolatey, served over ice.",
            az: "18 saat dəmlənir. Hamar, şokoladlı, buzla təqdim olunur.",
            ru: "Настаивается 18 часов. Мягкий, шоколадный, со льдом.",
            ka: "18 საათის დაყენებული. რბილი, შოკოლადისებრი, ყინულით." } },
  { id: "icedlatte", tag: "cold", price: 10,
    name: { en: "Iced latte", az: "Buzlu latte", ru: "Айс латте", ka: "ცივი ლატე" },
    desc: { en: "Espresso and cold milk over ice.",
            az: "Buz üzərində espresso və soyuq süd.",
            ru: "Эспрессо и холодное молоко со льдом.",
            ka: "ესპრესო და ცივი რძე ყინულზე." } }
];

/* roast: 1 = light … 4 = dark   process: washed | natural
   prices: by bag size in grams */
const BEANS = [
  { id: "eth-yirg", no: "01", tone: "#b5532a", roast: 1, process: "washed",
    prices: { 250: 42, 1000: 145 },
    country: { en: "Ethiopia", az: "Efiopiya", ru: "Эфиопия", ka: "ეთიოპია" },
    region:  { en: "Yirgacheffe", az: "Yirgacheffe", ru: "Иргачефф", ka: "იირგაჩეფე" },
    notes: { en: ["Jasmine", "Bergamot", "Peach"],
             az: ["Yasəmən", "Berqamot", "Şaftalı"],
             ru: ["Жасмин", "Бергамот", "Персик"],
             ka: ["ჟასმინი", "ბერგამოტი", "ატამი"] } },
  { id: "col-huila", no: "02", tone: "#8a5a2b", roast: 2, process: "washed",
    prices: { 250: 36, 1000: 120 },
    country: { en: "Colombia", az: "Kolumbiya", ru: "Колумбия", ka: "კოლუმბია" },
    region:  { en: "Huila", az: "Huila", ru: "Уила", ka: "უილა" },
    notes: { en: ["Caramel", "Red apple", "Cocoa"],
             az: ["Karamel", "Qırmızı alma", "Kakao"],
             ru: ["Карамель", "Красное яблоко", "Какао"],
             ka: ["კარამელი", "წითელი ვაშლი", "კაკაო"] } },
  { id: "bra-cerr", no: "03", tone: "#55623f", roast: 3, process: "natural",
    prices: { 250: 32, 1000: 105 },
    country: { en: "Brazil", az: "Braziliya", ru: "Бразилия", ka: "ბრაზილია" },
    region:  { en: "Cerrado · house espresso", az: "Cerrado · ev espressosu", ru: "Серрадо · домашний эспрессо", ka: "სერადო · სახლის ესპრესო" },
    notes: { en: ["Hazelnut", "Milk chocolate", "Brown sugar"],
             az: ["Fındıq", "Südlü şokolad", "Qəhvəyi şəkər"],
             ru: ["Фундук", "Молочный шоколад", "Тростниковый сахар"],
             ka: ["თხილი", "რძიანი შოკოლადი", "ყავისფერი შაქარი"] } },
  { id: "ken-nyeri", no: "04", tone: "#7a2f3a", roast: 1, process: "washed",
    prices: { 250: 45, 1000: 155 },
    country: { en: "Kenya", az: "Keniya", ru: "Кения", ka: "კენია" },
    region:  { en: "Nyeri", az: "Nyeri", ru: "Ньери", ka: "ნიერი" },
    notes: { en: ["Blackcurrant", "Grapefruit", "Cane sugar"],
             az: ["Qara qarağat", "Qreypfrut", "Qamış şəkəri"],
             ru: ["Чёрная смородина", "Грейпфрут", "Тростниковый сахар"],
             ka: ["შავი მოცხარი", "გრეიპფრუტი", "ლერწმის შაქარი"] } }
];
