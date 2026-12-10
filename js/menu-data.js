/*
 * Backup menu for CoreWebAI Restaurant (demo).
 * Shown when the live menu (Google Sheet via Apps Script) cannot be loaded,
 * so the menu page is never empty. The same rows are written to the Sheet by
 * setupSheet() in apps-script/Code.gs.
 *
 * Fields: category | name | description | price | veg | available | tag | image
 *   veg       "yes" / "no"
 *   available "yes" / "no"
 *   tag       "" (none) / "best" (Bestseller) / "chef" (Chef's Special)
 *   image     file name inside assets/images/dishes/
 */
window.BACKUP_MENU = [
  { category: "Parathas", name: "Aloo Paratha", description: "Tawa-roasted whole-wheat paratha stuffed with spiced potato, served with white butter, curd and achaar.", price: 129, veg: "yes", available: "yes", tag: "best", image: "aloo-paratha.webp" },
  { category: "Parathas", name: "Gobi Paratha", description: "Grated cauliflower, ginger and green chilli folded into a crisp, ghee-brushed paratha.", price: 139, veg: "yes", available: "yes", tag: "", image: "gobi-paratha.webp" },
  { category: "Parathas", name: "Paneer Paratha", description: "Fresh malai paneer with coriander and ajwain, roasted golden on the tawa.", price: 169, veg: "yes", available: "yes", tag: "chef", image: "paneer-paratha.webp" },
  { category: "Parathas", name: "Lachha Paratha", description: "Flaky, many-layered paratha from the tandoor, finished with desi ghee.", price: 79, veg: "yes", available: "yes", tag: "", image: "lachha-paratha.webp" },

  { category: "Chole Bhature & Specials", name: "Chole Bhature", description: "Two fluffy bhature with slow-cooked Pindi chole, pickled onion and green chilli.", price: 179, veg: "yes", available: "yes", tag: "best", image: "chole-bhature.webp" },
  { category: "Chole Bhature & Specials", name: "Amritsari Kulcha with Chole", description: "Crisp stuffed kulcha from the tandoor, topped with butter, served with chole and chutney.", price: 199, veg: "yes", available: "yes", tag: "chef", image: "amritsari-kulcha.webp" },
  { category: "Chole Bhature & Specials", name: "Rajma Chawal", description: "Home-style Jammu rajma simmered for hours, with steamed basmati rice.", price: 189, veg: "yes", available: "yes", tag: "", image: "rajma-chawal.webp" },
  { category: "Chole Bhature & Specials", name: "Sarson da Saag & Makki di Roti", description: "Winter classic: mustard-greens saag with white butter and two makki di roti.", price: 249, veg: "yes", available: "yes", tag: "chef", image: "sarson-da-saag.webp" },

  { category: "Starters", name: "Paneer Tikka", description: "Paneer, capsicum and onion marinated in hung curd and spices, charred in the tandoor.", price: 289, veg: "yes", available: "yes", tag: "best", image: "paneer-tikka.webp" },
  { category: "Starters", name: "Hara Bhara Kabab", description: "Spinach, green peas and potato patties with cashew, served with mint chutney.", price: 229, veg: "yes", available: "yes", tag: "", image: "hara-bhara-kabab.webp" },
  { category: "Starters", name: "Chicken Tikka", description: "Boneless chicken in a smoky kashmiri-chilli marinade, cooked on skewers in the tandoor.", price: 329, veg: "no", available: "yes", tag: "best", image: "chicken-tikka.webp" },
  { category: "Starters", name: "Tandoori Chicken (Half)", description: "Bone-in chicken marinated overnight, roasted over charcoal and finished with lemon and chaat masala.", price: 349, veg: "no", available: "yes", tag: "", image: "tandoori-chicken.webp" },
  { category: "Starters", name: "Amritsari Fish", description: "Basa fillets in a spiced besan and ajwain batter, fried crisp, with onion rings and lemon.", price: 379, veg: "no", available: "yes", tag: "chef", image: "amritsari-fish.webp" },

  { category: "Main Course (Veg)", name: "Dal Makhani", description: "Black urad and rajma slow-cooked overnight on the tandoor, finished with butter and cream.", price: 249, veg: "yes", available: "yes", tag: "best", image: "dal-makhani.webp" },
  { category: "Main Course (Veg)", name: "Paneer Butter Masala", description: "Soft paneer cubes in a rich tomato, cashew and butter gravy with kasuri methi.", price: 279, veg: "yes", available: "yes", tag: "", image: "paneer-butter-masala.webp" },
  { category: "Main Course (Veg)", name: "Kadai Paneer", description: "Paneer tossed with capsicum, onion and freshly pounded kadai masala.", price: 289, veg: "yes", available: "yes", tag: "", image: "kadai-paneer.webp" },

  { category: "Main Course (Non-Veg)", name: "Butter Chicken", description: "Tandoori chicken simmered in a velvety tomato-butter makhani gravy. Our most-loved curry.", price: 359, veg: "no", available: "yes", tag: "best", image: "butter-chicken.webp" },
  { category: "Main Course (Non-Veg)", name: "Dhaba Chicken Curry", description: "Bone-in chicken cooked the highway-dhaba way with onion, tomato and whole spices.", price: 329, veg: "no", available: "yes", tag: "", image: "dhaba-chicken.webp" },
  { category: "Main Course (Non-Veg)", name: "Mutton Rogan Josh", description: "Tender mutton slow-braised with kashmiri chilli, fennel and dry ginger.", price: 449, veg: "no", available: "yes", tag: "chef", image: "mutton-rogan-josh.webp" },

  { category: "Rice & Biryani", name: "Jeera Rice", description: "Long-grain basmati tempered with cumin and ghee.", price: 149, veg: "yes", available: "yes", tag: "", image: "jeera-rice.webp" },
  { category: "Rice & Biryani", name: "Veg Dum Biryani", description: "Basmati layered with vegetables, saffron and fried onions, sealed and cooked on dum. With raita.", price: 249, veg: "yes", available: "yes", tag: "", image: "veg-biryani.webp" },
  { category: "Rice & Biryani", name: "Chicken Dum Biryani", description: "Handi-cooked chicken biryani with saffron, mint and caramelised onions. With raita.", price: 329, veg: "no", available: "yes", tag: "best", image: "chicken-biryani.webp" },

  { category: "Breads", name: "Tandoori Roti", description: "Whole-wheat roti baked on the walls of our clay tandoor.", price: 30, veg: "yes", available: "yes", tag: "", image: "tandoori-roti.webp" },
  { category: "Breads", name: "Butter Naan", description: "Soft leavened naan, brushed with butter straight from the tandoor.", price: 60, veg: "yes", available: "yes", tag: "best", image: "butter-naan.webp" },
  { category: "Breads", name: "Garlic Naan", description: "Naan topped with chopped garlic and fresh coriander.", price: 75, veg: "yes", available: "yes", tag: "", image: "garlic-naan.webp" },

  { category: "Thalis", name: "Mini Thali", description: "Dal, one seasonal sabzi, two rotis, rice, salad and papad. Perfect for lunch.", price: 219, veg: "yes", available: "yes", tag: "", image: "mini-thali.webp" },
  { category: "Thalis", name: "Punjabi Veg Thali", description: "Dal makhani, paneer sabzi, chole, jeera rice, lachha paratha, raita, salad and a sweet.", price: 299, veg: "yes", available: "yes", tag: "best", image: "veg-thali.webp" },
  { category: "Thalis", name: "Maharaja Family Thali (serves 4)", description: "A grand platter: two starters, four curries, biryani, assorted breads, raita and dessert for the whole family.", price: 1250, veg: "yes", available: "yes", tag: "chef", image: "maharaja-thali.webp" },

  { category: "Desserts", name: "Gulab Jamun (2 pcs)", description: "Warm khoya dumplings soaked in cardamom-rose syrup.", price: 89, veg: "yes", available: "yes", tag: "", image: "gulab-jamun.webp" },
  { category: "Desserts", name: "Gajar ka Halwa", description: "Slow-cooked red carrots with milk, ghee and dry fruits. Seasonal favourite.", price: 129, veg: "yes", available: "yes", tag: "best", image: "gajar-halwa.webp" },
  { category: "Desserts", name: "Kesar Phirni", description: "Chilled ground-rice pudding with saffron and pistachio, set in a clay kulhad.", price: 109, veg: "yes", available: "yes", tag: "", image: "phirni.webp" },

  { category: "Drinks", name: "Punjabi Lassi", description: "Thick, chilled lassi churned fresh, served in a kulhad. Sweet or salted.", price: 99, veg: "yes", available: "yes", tag: "best", image: "lassi.webp" },
  { category: "Drinks", name: "Masala Chai", description: "Strong tea brewed with ginger, cardamom and milk.", price: 39, veg: "yes", available: "yes", tag: "", image: "masala-chai.webp" },
  { category: "Drinks", name: "Masala Shikanji", description: "Fresh lime with roasted cumin, black salt and mint.", price: 69, veg: "yes", available: "yes", tag: "", image: "masala-shikanji.webp" }
];

/* Image files the admin panel can choose from (assets/images/dishes/). */
window.MENU_IMAGES = [
  "aloo-paratha.webp", "amritsari-fish.webp", "amritsari-kulcha.webp", "butter-chicken.webp",
  "butter-naan.webp", "chicken-biryani.webp", "chicken-tikka.webp", "chole-bhature.webp",
  "dal-makhani.webp", "dhaba-chicken.webp", "gajar-halwa.webp", "garlic-naan.webp",
  "gobi-paratha.webp", "gulab-jamun.webp", "hara-bhara-kabab.webp", "jeera-rice.webp",
  "kadai-paneer.webp", "lachha-paratha.webp", "lassi.webp", "maharaja-thali.webp",
  "masala-chai.webp", "masala-shikanji.webp", "mini-thali.webp", "mutton-rogan-josh.webp",
  "paneer-butter-masala.webp", "paneer-paratha.webp", "paneer-tikka.webp", "phirni.webp",
  "rajma-chawal.webp", "sarson-da-saag.webp", "tandoori-chicken.webp", "tandoori-roti.webp",
  "veg-biryani.webp", "veg-thali.webp", "placeholder.webp"
];
