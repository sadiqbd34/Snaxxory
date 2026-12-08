import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Printer, Download, Link as LinkIcon, RefreshCw } from 'lucide-react';
import { TABLE_LIST } from '../initialData';
import { useApp } from '../context/AppContext';

export const QrGeneratorView: React.FC = () => {
  const { settings, showToast } = useApp();
  const [baseUrl, setBaseUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://snaxxory.app'
  );
  const [tableQrs, setTableQrs] = useState<Record<string, string>>({});
  const [customText, setCustomText] = useState<string>(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/?mode=storefront` : ''
  );
  const [customQrImg, setCustomQrImg] = useState<string>('');

  const cleanBase = baseUrl.trim().replace(/\/+$/, '');

  useEffect(() => {
    let active = true;
    const generateAll = async () => {
      const next: Record<string, string> = {};
      for (const tbl of TABLE_LIST) {
        const url = `${cleanBase}/?table=${encodeURIComponent(tbl)}`;
        try {
          next[tbl] = await QRCode.toDataURL(url, {
            width: 300,
            margin: 2,
            color: { dark: '#14110f', light: '#ffffff' }
          });
        } catch {
          next[tbl] = '';
        }
      }
      if (active) setTableQrs(next);
    };
    generateAll();
    return () => {
      active = false;
    };
  }, [cleanBase]);

  useEffect(() => {
    if (!customText.trim()) {
      setCustomQrImg('');
      return;
    }
    let active = true;
    QRCode.toDataURL(customText.trim(), {
      width: 360,
      margin: 2,
      color: { dark: '#14110f', light: '#ffffff' }
    })
      .then(url => {
        if (active) setCustomQrImg(url);
      })
      .catch(() => {
        if (active) setCustomQrImg('');
      });
    return () => {
      active = false;
    };
  }, [customText]);

  const handlePrintAllTables = () => {
    document.body.dataset.printMode = 'qr';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        delete document.body.dataset.printMode;
      }, 600);
    }, 100);
  };

  const downloadPng = (dataUrl: string, filename: string) => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`${filename} ডাউনলোড হয়েছে`);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-stone-800 bg-[#161412] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <QrCode className="w-6 h-6 text-[#ff7043]" />
            <span>টেবিল QR কোড জেনারেটর (Table 01 – 10)</span>
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            প্রতিটি টেবিলের জন্য আলাদা স্ক্যানযোগ্য QR কোড তৈরি করুন। কাস্টমার স্ক্যান করলেই অটো টেবিল-নম্বরসহ ডিজিটাল মেনু খুলবে।
          </p>
        </div>

        <button
          onClick={handlePrintAllTables}
          className="px-4 py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-[#ff7043]/20 transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>Print All Table QRs</span>
        </button>
      </div>

      {/* Base URL & Custom QR Section */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <LinkIcon className="w-4 h-4 text-amber-400" />
            <span>সিস্টেম Base URL (ডোমেইন লিংক)</span>
          </h2>
          <div className="flex gap-2">
            <input
              type="url"
              value={baseUrl}
              onChange={e => setBaseUrl(e.target.value)}
              placeholder="https://your-domain.com"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-sm text-white font-mono"
            />
            <button
              type="button"
              onClick={() => setBaseUrl(typeof window !== 'undefined' ? window.location.origin : baseUrl)}
              className="px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-stone-200 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Auto URL</span>
            </button>
          </div>
          <p className="text-xs text-stone-400">
            উদাহরণ: <code className="text-amber-300 font-mono">{cleanBase}/?table=Table%2001</code>
          </p>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-stone-800 bg-[#161412] p-5 flex items-center gap-4">
          <div className="flex-1 space-y-2.5">
            <h2 className="text-sm font-black text-white">কাস্টম QR কোড তৈরি</h2>
            <input
              type="text"
              value={customText}
              onChange={e => setCustomText(e.target.value)}
              placeholder="যেকোনো লিংক বা টেক্সট লিখুন..."
              className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-xs text-white"
            />
            <button
              type="button"
              disabled={!customQrImg}
              onClick={() => downloadPng(customQrImg, 'snaxxory-custom-qr.png')}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 text-stone-950 text-xs font-black inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PNG</span>
            </button>
          </div>
          {customQrImg && (
            <div className="bg-white p-2 rounded-xl shrink-0">
              <img src={customQrImg} alt="Custom QR" className="w-24 h-24" />
            </div>
          )}
        </div>
      </div>

      {/* Table 01 - Table 10 Printable Grid */}
      <div id="printable-qr-grid" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
        {TABLE_LIST.map(tbl => {
          const qrSrc = tableQrs[tbl];
          return (
            <div
              key={tbl}
              className="rounded-2xl border border-stone-800 bg-[#161412] p-4 flex flex-col items-center text-center gap-3 qr-print-card"
            >
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#ff7043]">
                  {settings.restaurantName || 'SNAXXORY'}
                </p>
                <h3 className="text-base font-black text-white">{tbl}</h3>
              </div>

              {qrSrc ? (
                <div className="bg-white p-2 rounded-xl shadow">
                  <img src={qrSrc} alt={`${tbl} QR`} className="w-36 h-36" />
                </div>
              ) : (
                <div className="w-36 h-36 rounded-xl bg-stone-900 flex items-center justify-center text-xs text-stone-500">
                  Generating...
                </div>
              )}

              <p className="text-[11px] text-stone-400">Scan to order at {tbl}</p>

              <button
                type="button"
                onClick={() => downloadPng(qrSrc, `${tbl.toLowerCase().replace(/\s+/g, '-')}-qr.png`)}
                className="w-full py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-bold text-stone-200 flex items-center justify-center gap-1 print:hidden"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
