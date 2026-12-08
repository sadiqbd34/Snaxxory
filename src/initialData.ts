import { AppSettings, CouponOffer, CustomerDueRecord, ExpenseRecord, Ingredient, MenuItem, RiderProfile, Supplier, WastageRecord, ActivityLog } from './types';

export const TABLE_LIST = [
  'Table 01', 'Table 02', 'Table 03', 'Table 04', 'Table 05',
  'Table 06', 'Table 07', 'Table 08', 'Table 09', 'Table 10'
] as const;

export const INITIAL_RIDERS: RiderProfile[] = [
  { id: 'rider_1', name: 'Tanvir Rider', phone: '01711-000111', pin: '3333', vehicle: 'Yamaha FZ • Dhaka Metro', branchName: 'Rupnagar Mirpur Main', active: true },
  { id: 'rider_2', name: 'Rafi Express', phone: '01811-000222', pin: '4444', vehicle: 'Honda Hornet • Dhaka Metro', branchName: 'Rupnagar Mirpur Main', active: true }
];

export const INITIAL_COUPONS: CouponOffer[] = [
  {
    id: 'cp_flame10',
    code: 'FLAME10',
    type: 'percent',
    value: 10,
    minimum: 150,
    from: '2026-01-01',
    until: '2028-12-31',
    status: 'Active',
    createdAt: Date.now()
  },
  {
    id: 'cp_snax50',
    code: 'SNAX50',
    type: 'flat',
    value: 50,
    minimum: 350,
    from: '2026-01-01',
    until: '2028-12-31',
    status: 'Active',
    createdAt: Date.now()
  }
];

export const SIGNATURE_COMBOS = [
  {
    id: 'combo_kabab_duo',
    tag: 'SOLO FEAST',
    title: 'Kabab & Naan Duo',
    desc: '1x Smoky Chicken Boti Kabab + 2x Butter Naan + Lemon Mint',
    price: 160,
    cost: 75,
    imageEmoji: '🍢',
    imageUrl: '/assets/aistudio/photos/smoky_boti.jpg'
  },
  {
    id: 'combo_full_leg_meal',
    tag: 'BBQ LOVER',
    title: 'Smoky Full Leg Meal',
    desc: '1x Smoky BBQ Full Leg + 1x Naan + French Fries 1:1',
    price: 260,
    cost: 120,
    imageEmoji: '🔥',
    imageUrl: '/assets/aistudio/photos/bbq_full_leg.jpg'
  },
  {
    id: 'combo_buddy_box',
    tag: 'BUDDY BOX',
    title: 'Crispy Burger & Meatbox',
    desc: '1x Crispy Patty Cheese Burger + 1x BBQ Cheese Meatbox + 2x Lemon Mint',
    price: 390,
    cost: 190,
    imageEmoji: '🍔',
    imageUrl: '/assets/aistudio/photos/crispy_patty_cheese_burger.jpg'
  }
];

export const INITIAL_INGREDIENTS: Ingredient[] = [
  { id: "ing_chicken_boneless", name: "চিকেন বোনলেস (Chicken boneless)", unit: "kg", currentStock: 15.0, minLevel: 3.0, unitCost: 300, supplierId: "sup_1" },
  { id: "ing_chicken_leg", name: "চিকেন লেগ পিস (Chicken leg piece)", unit: "pcs", currentStock: 50, minLevel: 10, unitCost: 45, supplierId: "sup_1" },
  { id: "ing_chicken_thigh", name: "চিকেন থাই পিস (Chicken thigh piece)", unit: "pcs", currentStock: 50, minLevel: 10, unitCost: 40, supplierId: "sup_1" },
  { id: "ing_kabab_marinade", name: "কাবাব ম্যারিনেড ও মশলা (Kabab marinade & spices)", unit: "kg", currentStock: 8.0, minLevel: 2.0, unitCost: 250, supplierId: "sup_2" },
  { id: "ing_cooking_oil", name: "রান্নার তেল (Cooking oil)", unit: "L", currentStock: 20.0, minLevel: 5.0, unitCost: 190, supplierId: "sup_2" },
  { id: "ing_skewer_stick", name: "শিক কাঠি (Skewer stick)", unit: "pcs", currentStock: 200, minLevel: 40, unitCost: 1, supplierId: "sup_3" },
  { id: "ing_naan", name: "নান (Naan bread)", unit: "pcs", currentStock: 80, minLevel: 20, unitCost: 8, supplierId: "sup_3" },
  { id: "ing_pudding_cup", name: "পুডিং কাপ (Pudding cup)", unit: "pcs", currentStock: 50, minLevel: 10, unitCost: 45, supplierId: "sup_3" },
  { id: "ing_pizza_dough", name: "পিজ্জা ডো ও সস (Pizza dough & sauce)", unit: "pcs", currentStock: 60, minLevel: 15, unitCost: 50, supplierId: "sup_3" },
  { id: "ing_mozzarella_cheese", name: "মোজারেলা চিজ (Mozzarella cheese)", unit: "kg", currentStock: 12.0, minLevel: 3.0, unitCost: 650, supplierId: "sup_1" },
  { id: "ing_french_fries", name: "ফ্রেন্স ফ্রাই পটেটো (French fries stock)", unit: "kg", currentStock: 15.0, minLevel: 4.0, unitCost: 180, supplierId: "sup_1" },
  { id: "ing_burger_bun", name: "বার্গার বান (Burger bun)", unit: "pcs", currentStock: 80, minLevel: 20, unitCost: 12, supplierId: "sup_3" },
  { id: "ing_pasta_raw", name: "পাস্তা কাঁচামাল (Raw pasta)", unit: "kg", currentStock: 10.0, minLevel: 2.0, unitCost: 220, supplierId: "sup_2" },
  { id: "ing_sausage", name: "চিকেন সসেজ (Chicken sausage)", unit: "pcs", currentStock: 60, minLevel: 15, unitCost: 18, supplierId: "sup_1" },
  { id: "ing_meatball", name: "চিকেন মিটবল (Chicken meatball)", unit: "pcs", currentStock: 80, minLevel: 20, unitCost: 15, supplierId: "sup_1" },
  { id: "ing_tortilla_wrap", name: "টরটিলা র‍্যাপ (Tortilla wrap)", unit: "pcs", currentStock: 60, minLevel: 15, unitCost: 14, supplierId: "sup_3" },
  { id: "ing_packaging_sauce", name: "বক্স, সস ও ফয়েল (Packaging & sauce)", unit: "pcs", currentStock: 400, minLevel: 80, unitCost: 6, supplierId: "sup_3" }
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  { id: "sup_1", name: "Bismillah Poultry & Meat House", phone: "+880 1811-998877", address: "Karwan Bazar, Dhaka", dueAmount: 4500, itemsSupplied: "Chicken, Cheese, Sausage, Meatball" },
  { id: "sup_2", name: "Al-Madina Spice & Oil Co.", phone: "+880 1722-334455", address: "Chawkbazar, Dhaka", dueAmount: 1200, itemsSupplied: "Marinade, Oil, Pasta" },
  { id: "sup_3", name: "Standard Packaging & Bakery", phone: "+880 1933-556677", address: "Elephant Road, Dhaka", dueAmount: 0, itemsSupplied: "Boxes, Skewers, Naan, Buns, Wraps" }
];

export const INITIAL_WASTAGE: WastageRecord[] = [
  { id: "w_1", timestamp: Date.now() - 86400000, itemName: "Chicken Boneless", quantity: 0.5, unit: "kg", costValue: 150, reason: "Over-marinated / Spoilage", recordedBy: "Sadiq (Owner)" }
];

export const INITIAL_EXPENSES: ExpenseRecord[] = [
  { id: "exp_1", timestamp: Date.now() - 172800000, category: "Rent", amount: 15000, note: "Monthly Shop Rent (November)", recordedBy: "Sadiq (Owner)" },
  { id: "exp_2", timestamp: Date.now() - 86400000, category: "Utility", amount: 1800, note: "Electricity bill", recordedBy: "Manager" }
];

export const INITIAL_CUSTOMER_DUES: CustomerDueRecord[] = [
  { id: "due_1", customerName: "Rahim Ahmed", phone: "+880 1712-345678", totalDue: 650, paidAmount: 200, lastOrderDate: Date.now() - 43200000, status: "Partial" }
];

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  { id: "log_1", timestamp: Date.now() - 3600000, userName: "Sadiq (Owner)", role: "admin", action: "System Initialized", details: "Snaxxory POS ERP loaded successfully with all attached menu items." }
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // --- KABAB ---
  {
    id: "item_smoky_boti",
    name: "Smoky Chicken Boti Kabab",
    category: "Kabab",
    price: 100,
    wholesalePrice: 85,
    imageEmoji: "🍢",
    imageUrl: "/images/smoky_boti.jpg",
    recipe: [
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_kabab_marinade", amount: 0.015 },
      { ingredientId: "ing_skewer_stick", amount: 1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_hariyali_kabab",
    name: "Hariyali Chicken Kabab",
    category: "Kabab",
    price: 100,
    wholesalePrice: 85,
    imageEmoji: "🌿",
    imageUrl: "/images/hariyali.jpg",
    recipe: [
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_kabab_marinade", amount: 0.015 },
      { ingredientId: "ing_skewer_stick", amount: 1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_reshmi_kabab",
    name: "Mughlai Reshmi Kabab",
    category: "Kabab",
    price: 100,
    wholesalePrice: 85,
    imageEmoji: "✨",
    imageUrl: "/images/reshmi.jpg",
    recipe: [
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_kabab_marinade", amount: 0.015 },
      { ingredientId: "ing_skewer_stick", amount: 1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- BBQ ---
  {
    id: "item_bbq_leg",
    name: "BBQ Chicken Leg (1 pcs)",
    category: "BBQ",
    price: 90,
    wholesalePrice: 75,
    imageEmoji: "🍗",
    imageUrl: "/images/bbq_leg.jpg",
    recipe: [
      { ingredientId: "ing_chicken_leg", amount: 1 },
      { ingredientId: "ing_kabab_marinade", amount: 0.01 },
      { ingredientId: "ing_cooking_oil", amount: 0.02 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_bbq_thai",
    name: "BBQ Chicken Thai Piece (1 pcs)",
    category: "BBQ",
    price: 90,
    wholesalePrice: 75,
    imageEmoji: "🍖",
    imageUrl: "/images/bbq_thai.jpg",
    recipe: [
      { ingredientId: "ing_chicken_thigh", amount: 1 },
      { ingredientId: "ing_kabab_marinade", amount: 0.01 },
      { ingredientId: "ing_cooking_oil", amount: 0.02 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_bbq_full_leg",
    name: "Smoky BBQ Full Leg",
    category: "BBQ",
    price: 170,
    wholesalePrice: 145,
    imageEmoji: "🔥",
    imageUrl: "/images/bbq_full.jpg",
    recipe: [
      { ingredientId: "ing_chicken_leg", amount: 1 },
      { ingredientId: "ing_chicken_thigh", amount: 1 },
      { ingredientId: "ing_kabab_marinade", amount: 0.02 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- PIZZA ---
  {
    id: "item_pizza_classic_6",
    name: "Classic Chicken Pizza (6 Inch)",
    category: "Pizza",
    price: 180,
    wholesalePrice: 140,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_classic.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.08 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.08 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_classic_8",
    name: "Classic Chicken Pizza (8 Inch)",
    category: "Pizza",
    price: 280,
    wholesalePrice: 220,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_classic.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.2 },
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.13 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_classic_10",
    name: "Classic Chicken Pizza (10 Inch)",
    category: "Pizza",
    price: 360,
    wholesalePrice: 290,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_classic.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.5 },
      { ingredientId: "ing_chicken_boneless", amount: 0.18 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.18 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_bbq_6",
    name: "BBQ Chicken Pizza (6 Inch)",
    category: "Pizza",
    price: 200,
    wholesalePrice: 155,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_bbq.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.08 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.08 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_bbq_8",
    name: "BBQ Chicken Pizza (8 Inch)",
    category: "Pizza",
    price: 290,
    wholesalePrice: 230,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_bbq.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.2 },
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.13 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_bbq_10",
    name: "BBQ Chicken Pizza (10 Inch)",
    category: "Pizza",
    price: 380,
    wholesalePrice: 300,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_bbq.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.5 },
      { ingredientId: "ing_chicken_boneless", amount: 0.18 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.18 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_naga_6",
    name: "Naga Blast Pizza (6 Inch)",
    category: "Pizza",
    price: 200,
    wholesalePrice: 155,
    imageEmoji: "🌶️",
    imageUrl: "/images/pizza_naga.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.08 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.08 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_naga_8",
    name: "Naga Blast Pizza (8 Inch)",
    category: "Pizza",
    price: 290,
    wholesalePrice: 230,
    imageEmoji: "🌶️",
    imageUrl: "/images/pizza_naga.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.2 },
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.13 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_naga_10",
    name: "Naga Blast Pizza (10 Inch)",
    category: "Pizza",
    price: 380,
    wholesalePrice: 300,
    imageEmoji: "🌶️",
    imageUrl: "/images/pizza_naga.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.5 },
      { ingredientId: "ing_chicken_boneless", amount: 0.18 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.18 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_sausage_6",
    name: "Sausage Delight Pizza (6 Inch)",
    category: "Pizza",
    price: 200,
    wholesalePrice: 155,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_sausage.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1 },
      { ingredientId: "ing_sausage", amount: 3 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.08 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_sausage_8",
    name: "Sausage Delight Pizza (8 Inch)",
    category: "Pizza",
    price: 290,
    wholesalePrice: 230,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_sausage.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.2 },
      { ingredientId: "ing_sausage", amount: 5 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.13 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_sausage_10",
    name: "Sausage Delight Pizza (10 Inch)",
    category: "Pizza",
    price: 370,
    wholesalePrice: 295,
    imageEmoji: "🍕",
    imageUrl: "/images/pizza_sausage.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.5 },
      { ingredientId: "ing_sausage", amount: 7 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.18 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_signature_10",
    name: "SNAXXORY Signature Pizza (10 Inch)",
    category: "Pizza",
    price: 400,
    wholesalePrice: 320,
    imageEmoji: "👑",
    imageUrl: "/images/pizza_signature.jpg",
    recipe: [
      { ingredientId: "ing_pizza_dough", amount: 1.5 },
      { ingredientId: "ing_chicken_boneless", amount: 0.15 },
      { ingredientId: "ing_chicken_leg", amount: 1 },
      { ingredientId: "ing_sausage", amount: 4 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.2 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- MEATBOX ---
  {
    id: "item_meatbox",
    name: "Meatbox",
    category: "Meatbox",
    price: 150,
    wholesalePrice: 120,
    imageEmoji: "📦",
    imageUrl: "/images/meatbox.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.12 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_naga_meatbox",
    name: "Naga Meatbox",
    category: "Meatbox",
    price: 170,
    wholesalePrice: 135,
    imageEmoji: "🌶️",
    imageUrl: "/images/meatbox_naga.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.12 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_kabab_marinade", amount: 0.02 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_magic_ball_meatbox",
    name: "Magic Ball Meatbox",
    category: "Meatbox",
    price: 170,
    wholesalePrice: 135,
    imageEmoji: "🧆",
    imageUrl: "/images/meatbox_ball.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.12 },
      { ingredientId: "ing_meatball", amount: 4 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_bbq_meatbox",
    name: "BBQ Meatbox",
    category: "Meatbox",
    price: 170,
    wholesalePrice: 135,
    imageEmoji: "🍗",
    imageUrl: "/images/meatbox_bbq.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.12 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_cooking_oil", amount: 0.02 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_special_large_meatbox",
    name: "Special Large Meatbox",
    category: "Meatbox",
    price: 200,
    wholesalePrice: 160,
    imageEmoji: "🌟",
    imageUrl: "/images/meatbox_large.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.18 },
      { ingredientId: "ing_chicken_boneless", amount: 0.16 },
      { ingredientId: "ing_meatball", amount: 3 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_special_large_cheese_meatbox",
    name: "Special Large Cheese Meatbox",
    category: "Meatbox",
    price: 230,
    wholesalePrice: 185,
    imageEmoji: "🧀",
    imageUrl: "/images/meatbox_cheese.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.18 },
      { ingredientId: "ing_chicken_boneless", amount: 0.16 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.08 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_bbq_cheese_meatbox",
    name: "BBQ Cheese Meatbox",
    category: "Meatbox",
    price: 250,
    wholesalePrice: 200,
    imageEmoji: "🔥",
    imageUrl: "/images/meatbox_bbq_cheese.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.18 },
      { ingredientId: "ing_chicken_boneless", amount: 0.16 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.08 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- PASTA ---
  {
    id: "item_creamy_pasta",
    name: "Creamy Pasta",
    category: "Pasta",
    price: 160,
    wholesalePrice: 130,
    imageEmoji: "🍝",
    imageUrl: "/images/pasta_creamy.jpg",
    recipe: [
      { ingredientId: "ing_pasta_raw", amount: 0.12 },
      { ingredientId: "ing_chicken_boneless", amount: 0.08 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_cheesy_pasta",
    name: "Cheesy Pasta",
    category: "Pasta",
    price: 220,
    wholesalePrice: 175,
    imageEmoji: "🧀",
    imageUrl: "/images/pasta_cheesy.jpg",
    recipe: [
      { ingredientId: "ing_pasta_raw", amount: 0.12 },
      { ingredientId: "ing_chicken_boneless", amount: 0.08 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_pizza_pasta",
    name: "Pizza Pasta",
    category: "Pasta",
    price: 250,
    wholesalePrice: 200,
    imageEmoji: "🍕",
    imageUrl: "/images/pasta_pizza.jpg",
    recipe: [
      { ingredientId: "ing_pasta_raw", amount: 0.15 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_sausage", amount: 3 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.12 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- FRY ITEMS ---
  {
    id: "item_french_fries",
    name: "French Fries 1:1 (150g)",
    category: "Fry Items",
    price: 100,
    wholesalePrice: 75,
    imageEmoji: "🍟",
    imageUrl: "/images/fries.jpg",
    recipe: [
      { ingredientId: "ing_french_fries", amount: 0.15 },
      { ingredientId: "ing_cooking_oil", amount: 0.05 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_chicken_sausage",
    name: "Chicken Sausage (1 pc)",
    category: "Fry Items",
    price: 30,
    wholesalePrice: 22,
    imageEmoji: "🌭",
    imageUrl: "/images/sausage.jpg",
    recipe: [
      { ingredientId: "ing_sausage", amount: 1 },
      { ingredientId: "ing_cooking_oil", amount: 0.01 }
    ]
  },
  {
    id: "item_chicken_meatball",
    name: "Chicken Meatball (1 Stick)",
    category: "Fry Items",
    price: 30,
    wholesalePrice: 20,
    imageEmoji: "🍡",
    imageUrl: "/images/meatball_stick.jpg",
    recipe: [
      { ingredientId: "ing_meatball", amount: 3 },
      { ingredientId: "ing_skewer_stick", amount: 1 },
      { ingredientId: "ing_cooking_oil", amount: 0.01 }
    ]
  },

  // --- CHICKEN FRY ---
  {
    id: "item_cf_leg",
    name: "Leg Piece",
    category: "Chicken Fry",
    price: 90,
    wholesalePrice: 70,
    imageEmoji: "🍗",
    imageUrl: "/images/cf_leg.jpg",
    recipe: [
      { ingredientId: "ing_chicken_leg", amount: 1 },
      { ingredientId: "ing_cooking_oil", amount: 0.05 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_cf_thigh",
    name: "Thigh Piece",
    category: "Chicken Fry",
    price: 90,
    wholesalePrice: 70,
    imageEmoji: "🍗",
    imageUrl: "/images/cf_thigh.jpg",
    recipe: [
      { ingredientId: "ing_chicken_thigh", amount: 1 },
      { ingredientId: "ing_cooking_oil", amount: 0.05 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_cf_strips_4",
    name: "Chicken Strips (4 pcs)",
    category: "Chicken Fry",
    price: 160,
    wholesalePrice: 125,
    imageEmoji: "🍟",
    imageUrl: "/images/cf_strips4.jpg",
    recipe: [
      { ingredientId: "ing_chicken_boneless", amount: 0.18 },
      { ingredientId: "ing_cooking_oil", amount: 0.05 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_cf_strips_6",
    name: "Chicken Strips (6 pcs)",
    category: "Chicken Fry",
    price: 220,
    wholesalePrice: 175,
    imageEmoji: "🍟",
    imageUrl: "/images/cf_strips6.jpg",
    recipe: [
      { ingredientId: "ing_chicken_boneless", amount: 0.25 },
      { ingredientId: "ing_cooking_oil", amount: 0.07 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- BURGERS ---
  {
    id: "item_mini_burger",
    name: "Mini Burger",
    category: "Burgers",
    price: 70,
    wholesalePrice: 50,
    imageEmoji: "🍔",
    imageUrl: "/images/burger_mini.jpg",
    recipe: [
      { ingredientId: "ing_burger_bun", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.06 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_regular_burger",
    name: "Regular Burger",
    category: "Burgers",
    price: 100,
    wholesalePrice: 75,
    imageEmoji: "🍔",
    imageUrl: "/images/burger_regular.jpg",
    recipe: [
      { ingredientId: "ing_burger_bun", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_regular_cheese_burger",
    name: "Regular Cheese Burger",
    category: "Burgers",
    price: 130,
    wholesalePrice: 100,
    imageEmoji: "🍔",
    imageUrl: "/images/burger_cheese.jpg",
    recipe: [
      { ingredientId: "ing_burger_bun", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.05 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_naga_burger",
    name: "Naga Burger",
    category: "Burgers",
    price: 120,
    wholesalePrice: 90,
    imageEmoji: "🌶️",
    imageUrl: "/images/burger_naga.jpg",
    recipe: [
      { ingredientId: "ing_burger_bun", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_kabab_marinade", amount: 0.02 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_crispy_patty_burger",
    name: "Crispy Patty Burger",
    category: "Burgers",
    price: 160,
    wholesalePrice: 125,
    imageEmoji: "🍔",
    imageUrl: "/images/burger_crispy.jpg",
    recipe: [
      { ingredientId: "ing_burger_bun", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.14 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_crispy_patty_cheese_burger",
    name: "Crispy Patty Cheese Burger",
    category: "Burgers",
    price: 180,
    wholesalePrice: 140,
    imageEmoji: "🧀",
    imageUrl: "/images/burger_crispy_cheese.jpg",
    recipe: [
      { ingredientId: "ing_burger_bun", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.14 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.06 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- SANDWICH ---
  {
    id: "item_sub_sandwich",
    name: "Sub Sandwich",
    category: "Sandwich",
    price: 130,
    wholesalePrice: 100,
    imageEmoji: "🥪",
    imageUrl: "/images/sandwich_sub.jpg",
    recipe: [
      { ingredientId: "ing_naan", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_sub_sandwich_cheese",
    name: "Sub Sandwich with Cheese",
    category: "Sandwich",
    price: 160,
    wholesalePrice: 125,
    imageEmoji: "🥪",
    imageUrl: "/images/sandwich_cheese.jpg",
    recipe: [
      { ingredientId: "ing_naan", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.1 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.06 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_crispy_sub_sandwich",
    name: "Crispy Sub Sandwich",
    category: "Sandwich",
    price: 150,
    wholesalePrice: 115,
    imageEmoji: "🥪",
    imageUrl: "/images/sandwich_crispy.jpg",
    recipe: [
      { ingredientId: "ing_naan", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_crispy_cheese_sub",
    name: "Crispy Cheese Sub Sandwich",
    category: "Sandwich",
    price: 180,
    wholesalePrice: 140,
    imageEmoji: "🧀",
    imageUrl: "/images/sandwich_crispy_cheese.jpg",
    recipe: [
      { ingredientId: "ing_naan", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.06 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- SHAWARMA & WRAP ---
  {
    id: "item_shawarma",
    name: "Shawarma",
    category: "Shawarma & Wrap",
    price: 100,
    wholesalePrice: 75,
    imageEmoji: "🌯",
    imageUrl: "/images/shawarma.jpg",
    recipe: [
      { ingredientId: "ing_tortilla_wrap", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.08 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_crispy_wrap",
    name: "Crispy Wrap",
    category: "Shawarma & Wrap",
    price: 150,
    wholesalePrice: 115,
    imageEmoji: "🌯",
    imageUrl: "/images/wrap_crispy.jpg",
    recipe: [
      { ingredientId: "ing_tortilla_wrap", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.12 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_snaxxory_special_wrap",
    name: "SNAXXORY Special Wrap",
    category: "Shawarma & Wrap",
    price: 180,
    wholesalePrice: 140,
    imageEmoji: "👑",
    imageUrl: "/images/wrap_special.jpg",
    recipe: [
      { ingredientId: "ing_tortilla_wrap", amount: 1 },
      { ingredientId: "ing_chicken_boneless", amount: 0.15 },
      { ingredientId: "ing_mozzarella_cheese", amount: 0.05 },
      { ingredientId: "ing_cooking_oil", amount: 0.03 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },

  // --- DRINKS & DESSERT ---
  {
    id: "item_lemon_mint_250",
    name: "Lemon Mint (250ml)",
    category: "Drinks & Dessert",
    price: 40,
    wholesalePrice: 25,
    imageEmoji: "🍋",
    imageUrl: "/images/lemon_mint.jpg",
    recipe: [
      { ingredientId: "ing_lemon_mint", amount: 0.25 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_lemon_mint_350",
    name: "Lemon Mint (350ml)",
    category: "Drinks & Dessert",
    price: 60,
    wholesalePrice: 38,
    imageEmoji: "🍋",
    imageUrl: "/images/lemon_mint.jpg",
    recipe: [
      { ingredientId: "ing_lemon_mint", amount: 0.35 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_lassi_250",
    name: "Lassi (250ml)",
    category: "Drinks & Dessert",
    price: 70,
    wholesalePrice: 45,
    imageEmoji: "🥛",
    imageUrl: "/images/lassi.jpg",
    recipe: [
      { ingredientId: "ing_yogurt_lassi", amount: 0.25 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_lassi_350",
    name: "Lassi (350ml)",
    category: "Drinks & Dessert",
    price: 100,
    wholesalePrice: 65,
    imageEmoji: "🥛",
    imageUrl: "/images/lassi.jpg",
    recipe: [
      { ingredientId: "ing_yogurt_lassi", amount: 0.35 },
      { ingredientId: "ing_packaging_sauce", amount: 1 }
    ]
  },
  {
    id: "item_naan",
    name: "Naan (1 pcs)",
    category: "Sides & Dessert",
    price: 20,
    wholesalePrice: 16,
    imageEmoji: "🫓",
    imageUrl: "/images/naan.svg",
    recipe: [
      { ingredientId: "ing_naan", amount: 1 }
    ]
  },
  {
    id: "item_pudding",
    name: "Pudding",
    category: "Sides & Dessert",
    price: 50,
    wholesalePrice: 35,
    imageEmoji: "🍮",
    imageUrl: "/images/pudding.svg",
    recipe: [
      { ingredientId: "ing_pudding_cup", amount: 1 }
    ]
  }
];

export const INITIAL_SETTINGS: AppSettings = {
  adminPin: "1234",
  managerPin: "2026",
  cashierPin: "1111",
  restaurantName: "SNAXXORY",
  restaurantSubtitle: "KABAB & BBQ",
  tagline: "Where Every Bite Sparks A Flame",
  ownerEmail: "sadiq.affirmbs@gmail.com",
  assignedUsers: [
    {
      id: "usr_admin",
      name: "Sadiq (Owner)",
      email: "sadiq.affirmbs@gmail.com",
      role: "admin",
      pin: "1234",
      branch: "Rupnagar Mirpur Main",
      active: true,
      avatarColor: "bg-amber-500"
    },
    {
      id: "usr_mgr",
      name: "Shop Manager",
      email: "manager@snaxxory.com",
      role: "manager",
      pin: "2026",
      branch: "Rupnagar Mirpur Main",
      active: true,
      avatarColor: "bg-purple-500"
    },
    {
      id: "usr_cashier1",
      name: "Cashier Terminal 1",
      email: "cashier1@snaxxory.com",
      role: "cashier",
      pin: "1111",
      branch: "Rupnagar Mirpur Main",
      active: true,
      avatarColor: "bg-blue-500"
    },
    {
      id: "usr_kitchen",
      name: "Kitchen Display (Chef)",
      email: "kitchen@snaxxory.com",
      role: "kitchen",
      pin: "2222",
      branch: "Rupnagar Mirpur Main",
      active: true,
      avatarColor: "bg-emerald-500"
    },
    {
      id: "usr_rider1",
      name: "Tanvir Rider",
      email: "rider@snaxxory.com",
      role: "rider",
      pin: "3333",
      branch: "Rupnagar Mirpur Main",
      active: true,
      avatarColor: "bg-teal-600"
    }
  ],
  activeUserId: "usr_admin",
  restaurantPhone: "+880 1576-977309",
  banglaQrPhone: "01636-029429",
  whatsappPhone: "+880 1576-977309",
  restaurantEmail: "snaxxory@gmail.com",
  restaurantAddress: "Plot 37, Road N 2/1, Block J, Eastern Housing, Rupnagar, Near Grameen Society Masjid, Mirpur, Dhaka 1216",
  facebookUrl: "https://www.facebook.com/snaxxory/",
  mapsUrl: "https://maps.app.goo.gl/o8V1gWPLdDeVKpGz8",
  gasUrl: "",
  branches: ["Rupnagar Mirpur Main", "Dhanmondi", "Uttara"],
  activeBranch: "Rupnagar Mirpur Main",
  deliveryFee: 50,
  vatRegNo: "BIN-123456789-01",
  taxRatePercent: 0,
  currencySymbol: "৳",
  language: "bn",
  darkMode: true,
  autoDriveSync: true,
  openingCashDrawer: 5000,
  dailyOpenings: {},
  lastBackupTimestamp: Date.now(),
  posVisualMode: "photo",
  soundEnabled: true
};
