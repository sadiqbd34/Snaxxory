import { Ingredient, MenuItem, OrderItem, RecipeItem } from '../types';

/**
 * Calculates the total cost of a recipe based on current raw material unit costs
 */
export function calculateRecipeCost(
  recipe: RecipeItem[],
  ingredients: Ingredient[]
): number {
  if (!recipe || recipe.length === 0) return 0;
  
  const ingredientMap = new Map<string, Ingredient>();
  ingredients.forEach(ing => ingredientMap.set(ing.id, ing));

  let totalCost = 0;
  for (const item of recipe) {
    const ing = ingredientMap.get(item.ingredientId);
    if (ing) {
      totalCost += ing.unitCost * item.amount;
    }
  }

  // Round to 2 decimal places
  return Math.round(totalCost * 100) / 100;
}

/**
 * Calculates profit and profit margin percentage
 */
export function calculateProfit(
  sellingPrice: number,
  cost: number
): { profit: number; marginPercent: number } {
  const profit = Math.round((sellingPrice - cost) * 100) / 100;
  const marginPercent = sellingPrice > 0 
    ? Math.round((profit / sellingPrice) * 100)
    : 0;
  return { profit, marginPercent };
}

/**
 * Calculates the maximum number of portions that can currently be prepared
 * based on raw material availability in stock.
 */
export function calculateMaxPortions(
  recipe: RecipeItem[],
  ingredients: Ingredient[]
): number {
  if (!recipe || recipe.length === 0) return 999;

  const ingredientMap = new Map<string, Ingredient>();
  ingredients.forEach(ing => ingredientMap.set(ing.id, ing));

  let minPortions = Infinity;

  for (const item of recipe) {
    if (item.amount <= 0) continue;
    const ing = ingredientMap.get(item.ingredientId);
    if (!ing) return 0;

    const portionsPossible = Math.floor(ing.currentStock / item.amount);
    if (portionsPossible < minPortions) {
      minPortions = portionsPossible;
    }
  }

  return minPortions === Infinity ? 0 : Math.max(0, minPortions);
}

/**
 * Deducts recipe ingredients from stock when an order is placed
 */
export function deductStockForOrder(
  currentIngredients: Ingredient[],
  orderItems: OrderItem[],
  menuItems: MenuItem[]
): {
  updatedIngredients: Ingredient[];
  insufficientIngredients: { name: string; required: number; available: number; unit: string }[];
} {
  const menuMap = new Map<string, MenuItem>();
  menuItems.forEach(m => menuMap.set(m.id, m));

  const totalDeductions = new Map<string, number>();

  for (const orderItem of orderItems) {
    const menuItem = menuMap.get(orderItem.itemId);
    if (!menuItem) continue;

    for (const r of menuItem.recipe) {
      const current = totalDeductions.get(r.ingredientId) || 0;
      totalDeductions.set(r.ingredientId, current + r.amount * orderItem.quantity);
    }
  }

  const insufficientIngredients: { name: string; required: number; available: number; unit: string }[] = [];

  const updatedIngredients = currentIngredients.map(ing => {
    const deductAmount = totalDeductions.get(ing.id) || 0;
    if (deductAmount > 0) {
      const newStock = Math.round((ing.currentStock - deductAmount) * 1000) / 1000;
      if (newStock < 0) {
        insufficientIngredients.push({
          name: ing.name,
          required: deductAmount,
          available: ing.currentStock,
          unit: ing.unit
        });
      }
      return {
        ...ing,
        currentStock: Math.max(0, newStock)
      };
    }
    return ing;
  });

  return { updatedIngredients, insufficientIngredients };
}

export function restoreStockForOrder(
  currentIngredients: Ingredient[],
  orderItems: OrderItem[],
  menuItems: MenuItem[]
): Ingredient[] {
  const menuMap = new Map<string, MenuItem>();
  menuItems.forEach(m => menuMap.set(m.id, m));

  const totalRestores = new Map<string, number>();

  for (const orderItem of orderItems) {
    const menuItem = menuMap.get(orderItem.itemId);
    if (!menuItem) continue;

    for (const r of menuItem.recipe) {
      const current = totalRestores.get(r.ingredientId) || 0;
      totalRestores.set(r.ingredientId, current + r.amount * orderItem.quantity);
    }
  }

  return currentIngredients.map(ing => {
    const restoreAmount = totalRestores.get(ing.id) || 0;
    if (restoreAmount > 0) {
      return {
        ...ing,
        currentStock: Math.round((ing.currentStock + restoreAmount) * 1000) / 1000
      };
    }
    return ing;
  });
}

export function getTodayStr(ts: number = Date.now()): string {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthStr(ts: number = Date.now()): string {
  return getTodayStr(ts).slice(0, 7);
}

export function getTicketDisplayNumber(order?: { id?: string; ticketNo?: string; orderNumber?: number } | null): string {
  if (!order) return '';
  if (order.ticketNo) return String(order.ticketNo);
  if (order.id && /^SNX-/i.test(order.id)) return order.id;
  if (order.orderNumber !== undefined) return `SNX-${String(order.orderNumber).padStart(4, '0')}`;
  return String(order.id || '');
}

export function isOrderSettled(order?: { isSettled?: boolean; status?: string } | null): boolean {
  return Boolean(order && (order.isSettled === true || order.status === 'settled_locked' || order.status === 'completed'));
}

export function isOrderVoided(order?: { status?: string } | null): boolean {
  return Boolean(order && (order.status === 'voided' || order.status === 'cancelled'));
}

export function getFinancialOrderDate(order?: { settledDateStr?: string; settledAt?: number; dateStr?: string; timestamp?: number } | null): string {
  if (!order) return getTodayStr();
  if (order.settledDateStr) return order.settledDateStr;
  if (order.settledAt) return getTodayStr(order.settledAt);
  if (order.dateStr) return order.dateStr;
  return getTodayStr(order.timestamp || Date.now());
}

/**
 * Format currency with Bengali Taka symbol
 */
export function formatCurrency(amount: number, symbol: string = '৳'): string {
  const rounded = Number(amount || 0).toFixed(2);
  return `${symbol} ${Number(rounded).toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(Number(rounded)) ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

/**
 * Plays a pleasant synthesizer audio feedback via Web Audio API (no external file needed)
 */
export function playTone(type: 'success' | 'alert' | 'click' | 'bell' = 'click') {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } else if (type === 'success') {
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);
        gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.08 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 0.2);
      });
    } else if (type === 'bell') {
      const notes = [880, 1174.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
        gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.14);
        osc.stop(ctx.currentTime + idx * 0.14 + 0.35);
      });
    } else if (type === 'alert') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    }
  } catch {
    // Audio might be blocked by browser autoplay policy until user gesture
  }
}
