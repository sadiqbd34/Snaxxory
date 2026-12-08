/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ProductVisual {
  photoUrl: string;
  iconUrl: string;
  emoji: string;
}

// 1-to-1 exact photo mapping
const PHOTO_MAP: Record<string, string> = {
  // Fry items & Chicken Fry
  'item_french_fries': 'french_fries.jpg',
  'item_chicken_sausage': 'chicken_sausage.jpg',
  'item_chicken_meatball': 'chicken_meatball.jpg',
  'item_cf_leg': 'cf_leg.jpg',
  'item_cf_thigh': 'cf_thigh.jpg',
  'item_cf_strips_4': 'cf_strips_4.jpg',
  'item_cf_strips_6': 'cf_strips_6.jpg',

  // Burgers
  'item_mini_burger': 'mini_burger.jpg',
  'item_regular_burger': 'regular_burger.jpg',
  'item_regular_cheese_burger': 'regular_cheese_burger.jpg',
  'item_naga_burger': 'naga_burger.jpg',
  'item_crispy_patty_burger': 'crispy_patty_burger.jpg',
  'item_crispy_patty_cheese_burger': 'crispy_patty_cheese_burger.jpg',

  // Sandwiches
  'item_sub_sandwich': 'sub_sandwich.jpg',
  'item_sub_sandwich_cheese': 'sub_sandwich_cheese.jpg',
  'item_crispy_sub_sandwich': 'crispy_sub_sandwich.jpg',
  'item_crispy_cheese_sub': 'crispy_cheese_sub.jpg',

  // Shawarma & Wraps
  'item_shawarma': 'shawarma.jpg',
  'item_crispy_wrap': 'crispy_wrap.jpg',
  'item_snaxxory_special_wrap': 'snaxxory_special_wrap.jpg',

  // Kebabs & BBQ (Distinct authentic pieces)
  'item_smoky_boti': 'smoky_boti.jpg',
  'item_hariyali_kabab': 'hariyali_kabab.jpg',
  'item_reshmi_kabab': 'reshmi_kabab.jpg',
  'item_bbq_leg': 'bbq_leg.jpg',
  'item_bbq_thai': 'bbq_thai.jpg',
  'item_bbq_full_leg': 'bbq_full_leg.jpg',

  // Sides & Dessert
  'item_naan': 'naan.jpg',
  'item_pudding': 'pudding.jpg',

  // Pizzas
  'item_pizza_classic_6': 'pizza_classic.jpg',
  'item_pizza_classic_8': 'pizza_classic.jpg',
  'item_pizza_classic_10': 'pizza_classic.jpg',
  'item_pizza_bbq_6': 'pizza_bbq.jpg',
  'item_pizza_bbq_8': 'pizza_bbq.jpg',
  'item_pizza_bbq_10': 'pizza_bbq.jpg',
  'item_pizza_naga_6': 'pizza_naga.jpg',
  'item_pizza_naga_8': 'pizza_naga.jpg',
  'item_pizza_naga_10': 'pizza_naga.jpg',
  'item_pizza_sausage_6': 'pizza_sausage.jpg',
  'item_pizza_sausage_8': 'pizza_sausage.jpg',
  'item_pizza_sausage_10': 'pizza_sausage.jpg',
  'item_pizza_signature_10': 'pizza_signature.jpg',

  // Meatbox varieties
  'item_meatbox': 'meatbox_regular.jpg',
  'item_naga_meatbox': 'meatbox_naga.jpg',
  'item_magic_ball_meatbox': 'meatbox_magic_ball.jpg',
  'item_bbq_meatbox': 'meatbox_bbq.jpg',
  'item_special_large_meatbox': 'meatbox_special_large.jpg',
  'item_special_large_cheese_meatbox': 'meatbox_special_large_cheese.jpg',
  'item_bbq_cheese_meatbox': 'meatbox_bbq_cheese.jpg',

  // Pasta varieties
  'item_creamy_pasta': 'pasta_creamy.jpg',
  'item_cheesy_pasta': 'pasta_cheesy.jpg',
  'item_pizza_pasta': 'pasta_pizza.jpg',

  // Drinks
  'item_lemon_mint_250': 'drink_lemon_mint.jpg',
  'item_lemon_mint_350': 'drink_lemon_mint.jpg',
  'item_lassi_250': 'drink_lassi.jpg',
  'item_lassi_350': 'drink_lassi.jpg'
};

// 1-to-1 glossy gold-rimmed icon badges
const ICON_MAP: Record<string, string> = {
  // Kebabs
  'item_smoky_boti': 'kabab.png',
  'item_hariyali_kabab': 'kabab.png',
  'item_reshmi_kabab': 'kabab.png',

  // BBQ
  'item_bbq_leg': 'bbq.png',
  'item_bbq_thai': 'bbq.png',
  'item_bbq_full_leg': 'bbq.png',
  'item_cf_leg': 'bbq.png',
  'item_cf_thigh': 'bbq.png',
  'item_chicken_sausage': 'bbq.png',

  // Pizzas
  'item_pizza_classic_6': 'pizza.png',
  'item_pizza_classic_8': 'pizza.png',
  'item_pizza_classic_10': 'pizza.png',
  'item_pizza_bbq_6': 'pizza.png',
  'item_pizza_bbq_8': 'pizza.png',
  'item_pizza_bbq_10': 'pizza.png',
  'item_pizza_naga_6': 'pizza.png',
  'item_pizza_naga_8': 'pizza.png',
  'item_pizza_naga_10': 'pizza.png',
  'item_pizza_sausage_6': 'pizza.png',
  'item_pizza_sausage_8': 'pizza.png',
  'item_pizza_sausage_10': 'pizza.png',
  'item_pizza_signature_10': 'pizza.png',

  // Burgers & Strips
  'item_mini_burger': 'burger.png',
  'item_regular_burger': 'burger.png',
  'item_regular_cheese_burger': 'burger.png',
  'item_naga_burger': 'burger.png',
  'item_crispy_patty_burger': 'burger.png',
  'item_crispy_patty_cheese_burger': 'burger.png',
  'item_cf_strips_4': 'burger.png',
  'item_cf_strips_6': 'burger.png',

  // Sandwiches
  'item_sub_sandwich': 'sandwich.png',
  'item_sub_sandwich_cheese': 'sandwich.png',
  'item_crispy_sub_sandwich': 'sandwich.png',
  'item_crispy_cheese_sub': 'sandwich.png',

  // Shawarma & Wraps
  'item_shawarma': 'shawarma.png',
  'item_crispy_wrap': 'wrap.png',
  'item_snaxxory_special_wrap': 'wrap.png',

  // Meatboxes
  'item_meatbox': 'meatbox.png',
  'item_naga_meatbox': 'naga_meatbox.png',
  'item_magic_ball_meatbox': 'magic_ball_meatbox.png',
  'item_bbq_meatbox': 'bbq_meatbox.png',
  'item_special_large_meatbox': 'special_large_meatbox.png',
  'item_special_large_cheese_meatbox': 'special_large_cheese_meatbox.png',
  'item_bbq_cheese_meatbox': 'bbq_cheese_meatbox.png',
  'item_chicken_meatball': 'magic_ball_meatbox.png',
  'item_french_fries': 'meatbox.png',

  // Pastas
  'item_creamy_pasta': 'creamy_pasta.png',
  'item_cheesy_pasta': 'cheesy_pasta.png',
  'item_pizza_pasta': 'pizza_pasta.png',

  // Drinks & Dessert
  'item_lemon_mint_250': 'drinks.png',
  'item_lemon_mint_350': 'drinks.png',
  'item_lassi_250': 'drinks.png',
  'item_lassi_350': 'drinks.png',
  'item_pudding': 'drinks.png',
  'item_naan': 'sandwich.png'
};

const CATEGORY_ICON_FALLBACK: Record<string, string> = {
  'Kabab': 'kabab.png',
  'BBQ': 'bbq.png',
  'Pizza': 'pizza.png',
  'Burgers': 'burger.png',
  'Sandwich': 'sandwich.png',
  'Shawarma & Wrap': 'shawarma.png',
  'Meatbox': 'meatbox.png',
  'Pasta': 'pasta.png',
  'Drinks & Dessert': 'drinks.png',
  'Sides & Dessert': 'kabab.png',
  'Fry Items': 'meatbox.png',
  'Chicken Fry': 'bbq.png'
};

export const getProductPhotoFile = (itemId?: string): string => {
  if (itemId && PHOTO_MAP[itemId]) {
    return `/assets/aistudio/photos/${PHOTO_MAP[itemId]}`;
  }
  return `/assets/aistudio/photos/smoky_boti.jpg`;
};

export const getProductIconFile = (itemId?: string, category?: string): string => {
  if (itemId && ICON_MAP[itemId]) {
    return `/assets/aistudio/icons/${ICON_MAP[itemId]}`;
  }
  if (category && CATEGORY_ICON_FALLBACK[category]) {
    return `/assets/aistudio/icons/${CATEGORY_ICON_FALLBACK[category]}`;
  }
  return `/assets/aistudio/icons/logo.png`;
};

// Legacy compatibility helper
export const getProductImageFile = (itemId?: string): string => {
  return getProductPhotoFile(itemId);
};
