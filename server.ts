/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

app.use(express.json({ limit: '1mb' }));

// Lazy-init Gemini server client using process.env.GEMINI_API_KEY
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
};

// In-memory / persistent database state store for Snaxxory ERP Backend API
const backendStore = {
  restaurantName: 'SNAXXORY',
  restaurantSubtitle: 'KABAB & BBQ',
  syncQueue: [] as string[],
  sales: [] as Record<string, unknown>[],
  inventory: [
    { id: 'ing_chicken_boneless', name: 'চিকেন বোনলেস (Chicken boneless)', unit: 'kg', currentStock: 12.0, minLevel: 2.5, unitCost: 300 },
    { id: 'ing_chicken_leg', name: 'চিকেন লেগ পিস (Chicken leg piece)', unit: 'pcs', currentStock: 45, minLevel: 10, unitCost: 45 },
    { id: 'ing_chicken_thigh', name: 'চিকেন থাই পিস (Chicken thigh piece)', unit: 'pcs', currentStock: 40, minLevel: 10, unitCost: 40 },
    { id: 'ing_kabab_marinade', name: 'কাবাব ম্যারিনেড ও মশলা (Kabab marinade & spices)', unit: 'kg', currentStock: 6.5, minLevel: 1.5, unitCost: 250 },
    { id: 'ing_cooking_oil', name: 'রান্নার তেল (Cooking oil)', unit: 'L', currentStock: 15.0, minLevel: 3.0, unitCost: 190 },
    { id: 'ing_skewer_stick', name: 'শিক কাঠি (Skewer stick)', unit: 'pcs', currentStock: 150, minLevel: 30, unitCost: 1 },
    { id: 'ing_naan', name: 'নান (Naan bread)', unit: 'pcs', currentStock: 60, minLevel: 15, unitCost: 8 },
    { id: 'ing_pudding_cup', name: 'পুডিং কাপ (Pudding cup)', unit: 'pcs', currentStock: 35, minLevel: 8, unitCost: 45 },
    { id: 'ing_packaging_sauce', name: 'বক্স, সস ও ফয়েল (Packaging & sauce)', unit: 'pcs', currentStock: 250, minLevel: 50, unitCost: 6 }
  ],
  auditLogs: [] as Record<string, unknown>[]
};

// AI Customer Storefront Chat Helper (Server-Side Gemini API)
app.post('/api/chat', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY কনফিগার করা নেই। AI Studio-এর Settings > Secrets প্যানেল থেকে GEMINI_API_KEY সেট করুন।'
      });
    }

    const body = (req.body || {}) as {
      message?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
      context?: {
        restaurantName?: string;
        activeBranch?: string;
        address?: string;
        phone?: string;
        banglaQrPhone?: string;
        deliveryFee?: number;
        vatPercent?: number;
        orderType?: string;
        menuSummary?: string;
        combosSummary?: string;
        promosSummary?: string;
      };
    };

    const userMessage = String(body.message || '').trim();
    if (!userMessage) {
      return res.status(400).json({ error: 'অনুগ্রহ করে আপনার প্রশ্নটি লিখুন।' });
    }

    const ctx = body.context || {};
    const systemInstruction = `You are the friendly, knowledgeable AI Food Assistant & Concierge for "${ctx.restaurantName || 'SNAXXORY'}" (Where Every Bite Sparks A Flame — Charcoal Kabab, BBQ, Burgers, Meatboxes, Wood-fired Pizzas & Drinks).
Respond naturally in the same language the customer uses (Bengali, Banglish, or English). Keep responses helpful, appetizing, warm, concise (under 140 words unless asked for a detailed list), and easy to scan.

Live Storefront Details:
- Active Branch: ${ctx.activeBranch || 'Rupnagar Mirpur Main'}
- Address: ${ctx.address || 'Plot 37, Road N 2/1, Block J, Eastern Housing, Rupnagar, Mirpur, Dhaka 1216'}
- Support / WhatsApp: ${ctx.phone || '+880 1576-977309'}
- Bangla QR / bKash / Nagad Merchant: ${ctx.banglaQrPhone || '01636-029429'}
- Current Customer Order Mode: ${ctx.orderType || 'Delivery'}
- Delivery Charge: ৳${ctx.deliveryFee ?? 50} (Free for Takeaway & Dine-In QR Table 01-10)
- VAT: ${ctx.vatPercent ?? 0}%
- Active Promos: ${ctx.promosSummary || 'FLAME10 (10% off)'}
- VIP Loyalty Program: Order 8 times with your mobile number to unlock a FREE Signature Platter!
- Payment Methods: Cash on Delivery / Pay at Counter, Bangla QR / bKash Prepaid, Nagad Prepaid (enter sender phone & TrxID).

Signature Combos:
${ctx.combosSummary || 'Kabab & Naan Duo (৳160), Smoky Full Leg Meal (৳260), Crispy Burger & Meatbox (৳390)'}

Live Menu Items & Prices:
${ctx.menuSummary || 'Charcoal Kababs, BBQ Platter, Pizza, Burgers, Meatbox, Drinks'}

Guidelines:
- Recommend specific dishes and combos with exact ৳ prices from the live menu above based on the customer's taste, budget, spice preference, or group size.
- Explain clearly how to add items to the Tray, apply promo codes, choose Delivery/Takeaway/Dine-In Table, track orders by SNX ticket or phone, and check VIP stamps.
- Never invent menu items or prices not listed above.`;

    const recentHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const contents = [
      ...recentHistory
        .filter(m => m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string' && m.text.trim())
        .map(m => ({
          role: m.role,
          parts: [{ text: m.text.trim() }]
        })),
      {
        role: 'user' as const,
        parts: [{ text: userMessage }]
      }
    ];

    const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
    let reply = '';
    let lastError: unknown = null;

    for (const modelName of modelsToTry) {
      try {
        const config =
          modelName === 'gemini-4-hydrogen'
            ? { systemInstruction, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : { systemInstruction };
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config
        });
        reply = (response.text || '').trim();
        if (reply) break;
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (!msg.includes('503') && !msg.includes('UNAVAILABLE')) {
          throw err;
        }
      }
    }

    if (!reply) {
      if (lastError) throw lastError;
      return res.status(502).json({ error: 'AI উত্তর তৈরি করতে পারেনি, আবার চেষ্টা করুন।' });
    }

    return res.json({ reply });
  } catch (err: unknown) {
    console.error('Gemini /api/chat error:', err);
    const rawMsg = err instanceof Error ? err.message : 'AI service error';
    const friendlyMsg =
      rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')
        ? 'AI সার্ভার এখন কিছুটা ব্যস্ত আছে, অনুগ্রহ করে কয়েক সেকেন্ড পর আবার চেষ্টা করুন।'
        : rawMsg;
    return res.status(500).json({
      error: friendlyMsg
    });
  }
});

// API Health Check
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'online',
    app: 'Snaxxory POS ERP Backend',
    version: '5.5.0',
    timestamp: Date.now(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY)
  });
});

// Offline Synchronization endpoint with Idempotency Key validation
app.post('/api/v1/sync', (req, res) => {
  const { deviceId, idempotencyKey, sales, inventoryUpdates } = req.body as {
    deviceId?: string;
    idempotencyKey?: string;
    sales?: Record<string, unknown>[];
    inventoryUpdates?: Array<{ id: string; currentStock: number }>;
  };

  if (idempotencyKey && backendStore.syncQueue.includes(idempotencyKey)) {
    return res.json({
      success: true,
      message: 'Transaction already synchronized (Idempotent replay detected)',
      officialInvoiceNo: `SNX-OFFICIAL-${Date.now()}`
    });
  }

  if (idempotencyKey) {
    backendStore.syncQueue.push(idempotencyKey);
  }

  if (sales && Array.isArray(sales)) {
    sales.forEach(sale => {
      backendStore.sales.push({
        ...sale,
        officialInvoiceNo: `SNX-INV-${Math.floor(100000 + Math.random() * 900000)}`,
        synchronizedAt: Date.now()
      });
    });
  }

  if (inventoryUpdates && Array.isArray(inventoryUpdates)) {
    inventoryUpdates.forEach(upd => {
      const idx = backendStore.inventory.findIndex(i => i.id === upd.id);
      if (idx >= 0) {
        backendStore.inventory[idx].currentStock = upd.currentStock;
      }
    });
  }

  io.emit('realtime_sync', {
    type: 'sync_update',
    salesCount: backendStore.sales.length,
    timestamp: Date.now()
  });

  backendStore.auditLogs.unshift({
    id: `log_${Date.now()}`,
    timestamp: Date.now(),
    action: 'Offline Sync',
    details: `Synchronized device ${deviceId || 'unknown'} successfully.`
  });

  res.json({
    success: true,
    message: 'Synchronization completed successfully',
    serverTimestamp: Date.now(),
    officialInvoiceNo: `SNX-INV-${Math.floor(100000 + Math.random() * 900000)}`
  });
});

app.get('/api/v1/inventory', (req, res) => {
  res.json({ success: true, inventory: backendStore.inventory });
});

app.get('/api/v1/sales', (req, res) => {
  res.json({ success: true, sales: backendStore.sales });
});

io.on('connection', (socket) => {
  socket.on('kitchen_order', (data) => {
    io.emit('kitchen_order_broadcast', data);
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SNAXXORY Full-Stack Server running on port ${PORT}`);
  });
}

void startServer();
