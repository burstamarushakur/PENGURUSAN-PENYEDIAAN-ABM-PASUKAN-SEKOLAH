import React, { useState, useRef, useEffect } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { Plus, Trash2, Eraser, FileText, List, Download, Loader2, X, Save } from 'lucide-react';
import { numberToWordsMalay } from './utils/numberToWords';
import { generateABMPdf, ABMData, Butiran } from './utils/pdfGenerator';

const NAMA_PENGISI = [
  "SITI ZALEHA BINTI RAMLAN",
  "NADZLIN HAFIZA BINTI MOHD YASIN",
  "DALMAN BIN DASIRON",
  "ZURIANA BINTI KAMARUDDIN",
  "ADINDA DEWI AWRA BINTI BAHAROLISHAM",
  "AHMAD AFFENDY BIN MOHAMMAD TAHIR",
  "AHMAD BADRUL BIN JUSOH",
  "AHMAD NAIMUDDIN BIN A MANAF",
  "AZIZAH BT AB WAHID",
  "ERDALINA BINTI RAMLI",
  "FADHLUN BINTI MOHAMAD",
  "HASLIZA BINTI MOHD SHAH",
  "HAZIQAH BINTI NASIR",
  "IZZAH NAZIRAH BINTI NAJIB",
  "KAMAL ISHAK BIN ALI",
  "KHAIRUL NIZWAN BIN HAMALI",
  "MARDIANA BINTI SAMSURY",
  "MARIYANA BINTI DIN",
  "MASITAH BINTI IBRAHIM",
  "MOHD ASRI BIN ABDUL HALIM",
  "MOHD HASRUL ASRAF BIN OTHMAN",
  "MOHD SHUKRI BIN SAMSUDIN",
  "MUHAMMAD RAIS BIN TAIB",
  "MUZLEHA BINTI MD MUKEAR @MD MUKIAR",
  "NAJIHA BINTI ABD KADIR",
  "NOOR AFIQ BIN NOOR OTHMAN",
  "NOOR HIDAYAH BINTI JAMAL",
  "NOORZAIMAH BINTI NOORDIN",
  "NOR FARAHIN BINTI MOHD HALIL",
  "NORDIN BIN ABDUL WAHAB",
  "NORLIZA BINTI TAIB",
  "NURUL IZZATI BINTI ABU JAIS",
  "RAHIMAH BINTI KAMILAN",
  "RODIZAH BINTI HASHIM",
  "ROSHIYAH BT MAHMUD",
  "SAKNIAH BINTI MD DALI",
  "SITI HAJAR BINTI SUBARI",
  "SITI KHALIJAH BINTI ABD AZIZ",
  "SITI SARIYANA BINTI MOHD SAPIAN",
  "SITI ZAHARAH BINTI MANAP",
  "SUJATHA A/P RAJAMANIKAM",
  "SUKHAIRI BIN OSMAN",
  "WAN NORASHAM BIN AHMAD MOKSINON",
  "ZAHRAH BINTI SIN",
  "ZAINATUL FIRDAOS BINTI MUKAYAT"
];

// Gantikan URL ini dengan URL Web App Google Apps Script anda
const GAS_URL = import.meta.env.VITE_GAS_URL || '';

export default function App() {
  const [activeTab, setActiveTab] = useState<'borang' | 'senarai'>('borang');

  // Form State
  const [tahun, setTahun] = useState<string>(new Date().getFullYear().toString());
  const [perkara, setPerkara] = useState<string>('');
  const [anggaranPeruntukan, setAnggaranPeruntukan] = useState<string>('');
  const [butiran, setButiran] = useState<Butiran[]>([
    { id: '1', perkara: '', anggaran: 0, catatan: '' }
  ]);
  const [disediakanOleh, setDisediakanOleh] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  
  const sigCanvas = useRef<SignatureCanvas>(null);

  // List State
  const [abmList, setAbmList] = useState<any[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);

  const [notification, setNotification] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const showNotification = (type: 'success' | 'error', text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleAddRow = () => {
    setButiran([...butiran, { id: Math.random().toString(), perkara: '', anggaran: 0, catatan: '' }]);
  };

  const handleRemoveRow = (id: string) => {
    setButiran(butiran.filter(b => b.id !== id));
  };

  const handleButiranChange = (id: string, field: keyof Butiran, value: string | number) => {
    setButiran(butiran.map(b => {
      if (b.id === id) {
        return { ...b, [field]: value };
      }
      return b;
    }));
  };

  const clearSignature = () => {
    sigCanvas.current?.clear();
  };

  const totalAnggaran = butiran.reduce((sum, item) => sum + (Number(item.anggaran) || 0), 0);

  const handleSaveAndGenerate = async () => {
    if (!disediakanOleh) {
      showNotification('error', 'Sila pilih nama penyedia.');
      return;
    }

    const signature = sigCanvas.current && !sigCanvas.current.isEmpty()
      ? sigCanvas.current.getCanvas().toDataURL('image/png')
      : '';

    const payload: ABMData = {
      tahun,
      perkara,
      anggaranPeruntukan,
      butiran,
      disediakanOleh,
      signature
    };

    // 1. Generate & Download PDF
    generateABMPdf(payload, 'download');

    if (!GAS_URL || !GAS_URL.includes('script.google.com')) {
       showNotification('error', 'URL Web App tidak sah. Pastikan anda memasukkan URL dari Google Apps Script yang bermula dengan https://script.google.com/...');
       return;
    }

    // 2. Save to GAS
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 seconds timeout

    try {
      setIsSaving(true);
      const res = await fetch(GAS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify({ action: 'save', ...payload }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const json = await res.json();
      if (json.success) {
        showNotification('success', 'Berjaya disimpan ke pangkalan data!');
        // Reset form
        setPerkara('');
        setAnggaranPeruntukan('');
        setButiran([{ id: '1', perkara: '', anggaran: 0, catatan: '' }]);
        clearSignature();
        setDisediakanOleh('');
      } else {
        showNotification('error', 'Ralat menyimpan: ' + json.error);
      }
    } catch (error: any) {
      console.error(error);
      if (error.name === 'AbortError') {
        showNotification('error', 'Gagal menyimpan: Sambungan terputus (Timeout). Sila cuba lagi.');
      } else {
        showNotification('error', 'Gagal menyimpan ke pangkalan data. Pastikan URL Web App betul dan mempunyai akses yang sah.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const fetchABMList = async () => {
    if (!GAS_URL || !GAS_URL.includes('script.google.com')) return;
    
    setIsLoadingList(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const res = await fetch(GAS_URL, { signal: controller.signal });
      clearTimeout(timeoutId);
      const json = await res.json();
      if (json.success) {
        setAbmList(json.data);
      }
    } catch (error: any) {
      console.error(error);
      if (error.name === 'AbortError') {
        showNotification('error', 'Gagal mengambil senarai: Sambungan terputus (Timeout).');
      } else {
        showNotification('error', 'Gagal mengambil senarai ABM. Pastikan URL Web App betul.');
      }
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'senarai') {
      fetchABMList();
    }
  }, [activeTab]);

  const parseButiran = (butiran: any) => {
    if (Array.isArray(butiran)) return butiran;
    if (typeof butiran === 'string') {
      try {
        return JSON.parse(butiran);
      } catch (e) {
        console.warn("Failed to parse Butiran JSON:", butiran);
        return [];
      }
    }
    return [];
  };

  const handleDownloadFromList = (item: any) => {
    try {
      const payload: ABMData = {
        tahun: String(item.Tahun || ''),
        perkara: String(item.Perkara || ''),
        anggaranPeruntukan: String(item['Anggaran Peruntukan'] || ''),
        butiran: parseButiran(item.Butiran),
        disediakanOleh: String(item['Disediakan Oleh'] || ''),
        signature: String(item.Signature || '')
      };
      generateABMPdf(payload, 'download');
    } catch (error) {
      console.error("Error downloading PDF for item:", item, error);
      showNotification('error', 'Gagal memuat turun PDF. Data mungkin tidak lengkap.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans relative">
      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-4 right-4 p-4 rounded-xl shadow-lg z-50 flex items-center gap-3 max-w-md transition-all ${notification.type === 'error' ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-green-100 text-green-800 border border-green-200'}`}>
          <span className="flex-1 text-sm font-medium">{notification.text}</span>
          <button onClick={() => setNotification(null)} className="p-1 hover:bg-black/5 rounded-lg transition-colors">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-4">
          <img 
            src="https://i.postimg.cc/BvxBDPvw/Logo_Unit_Koku.png" 
            alt="Logo Unit Koku" 
            className="h-32 mx-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-emerald-900">FORMAT PENGURUSAN PENYEDIAAN</h1>
            <h2 className="text-xl sm:text-2xl font-bold text-emerald-800">ANGGARAN BELANJA MENGURUS (ABM)</h2>
            <p className="text-lg font-medium text-emerald-700">PASUKAN SEKOLAH</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-2 sm:space-x-4 mb-8 border-b border-emerald-200 pb-4 overflow-x-auto">
          <button 
            onClick={() => setActiveTab('borang')} 
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'borang' ? 'bg-emerald-600 text-white shadow-md' : 'text-emerald-600 hover:bg-emerald-50'}`}
          >
            <FileText size={18} /> Borang ABM
          </button>
          <button 
            onClick={() => setActiveTab('senarai')} 
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === 'senarai' ? 'bg-emerald-600 text-white shadow-md' : 'text-emerald-600 hover:bg-emerald-50'}`}
          >
            <List size={18} /> Senarai ABM
          </button>
        </nav>

        {/* Tab: Borang */}
        {activeTab === 'borang' && (
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-emerald-100">
            
            {/* Maklumat Asas */}
            <div className="p-6 sm:p-8 border-b border-emerald-100 bg-emerald-50/50">
              <h2 className="text-xl font-semibold text-emerald-900 mb-6 flex items-center gap-2">
                <span className="bg-amber-400 text-amber-950 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">1</span>
                Maklumat Asas
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-emerald-900">Tahun</label>
                  <input 
                    type="text" 
                    value={tahun}
                    onChange={(e) => setTahun(e.target.value.toUpperCase())}
                    placeholder="Contoh: 2026"
                    className="w-full px-4 py-2 rounded-xl border border-emerald-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all uppercase"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-emerald-900">Perkara</label>
                  <input 
                    type="text" 
                    value={perkara}
                    onChange={(e) => setPerkara(e.target.value.toUpperCase())}
                    placeholder="Contoh: PASUKAN GALAH PANJANG SKSA"
                    className="w-full px-4 py-2 rounded-xl border border-emerald-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all uppercase"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium text-emerald-900">Anggaran Peruntukan</label>
                  <input 
                    type="text" 
                    value={anggaranPeruntukan}
                    onChange={(e) => setAnggaranPeruntukan(e.target.value.toUpperCase())}
                    placeholder="Contoh: RM 10 500.50"
                    className="w-full px-4 py-2 rounded-xl border border-emerald-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all uppercase"
                  />
                </div>
              </div>
            </div>

            {/* Butiran Perbelanjaan */}
            <div className="p-6 sm:p-8 border-b border-emerald-100">
              <h2 className="text-xl font-semibold text-emerald-900 mb-6 flex items-center gap-2">
                <span className="bg-amber-400 text-amber-950 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">2</span>
                Butiran Perbelanjaan
              </h2>
              
              <div className="overflow-x-auto rounded-xl border border-emerald-200">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-amber-500 text-amber-950 text-sm">
                      <th className="p-3 font-medium w-12 text-center">BIL</th>
                      <th className="p-3 font-medium">PERKARA</th>
                      <th className="p-3 font-medium w-48 text-right">ANGGARAN (RM)</th>
                      <th className="p-3 font-medium">CATATAN</th>
                      <th className="p-3 font-medium w-16 text-center">TINDAKAN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100">
                    {butiran.map((item, index) => (
                      <tr key={item.id} className="hover:bg-emerald-50/50 transition-colors">
                        <td className="p-3 text-center text-emerald-900 font-medium">{index + 1}</td>
                        <td className="p-3">
                          <input 
                            type="text" 
                            value={item.perkara}
                            onChange={(e) => handleButiranChange(item.id, 'perkara', e.target.value.toUpperCase())}
                            placeholder="Makan pemain/pengangkutan/dll"
                            className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:ring-2 focus:ring-emerald-500 outline-none uppercase"
                          />
                        </td>
                        <td className="p-3">
                          <input 
                            type="number" 
                            value={item.anggaran || ''}
                            onChange={(e) => handleButiranChange(item.id, 'anggaran', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:ring-2 focus:ring-emerald-500 outline-none text-right"
                          />
                        </td>
                        <td className="p-3">
                          <input 
                            type="text" 
                            value={item.catatan}
                            onChange={(e) => handleButiranChange(item.id, 'catatan', e.target.value.toUpperCase())}
                            placeholder="Catatan (jika ada)"
                            className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:ring-2 focus:ring-emerald-500 outline-none uppercase"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <button 
                            onClick={() => handleRemoveRow(item.id)}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Buang baris"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50 font-semibold text-emerald-900">
                      <td colSpan={2} className="p-4 text-right">JUMLAH</td>
                      <td className="p-4 text-right">RM {totalAnggaran.toFixed(2)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="mt-4 flex justify-between items-center flex-wrap gap-4">
                <button 
                  onClick={handleAddRow}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-amber-950 rounded-xl font-bold transition-colors shadow-sm"
                >
                  <Plus size={18} /> Tambah Perkara
                </button>
                
                <div className="text-sm text-amber-950 bg-amber-100 border border-amber-300 px-4 py-3 rounded-xl text-right ml-auto min-w-[300px]">
                  <span className="font-semibold block mb-1">Jumlah anggaran perbelanjaan ialah Ringgit Malaysia:</span>
                  <span className="italic uppercase">{totalAnggaran > 0 ? numberToWordsMalay(totalAnggaran).toUpperCase() : 'KOSONG'}</span>
                </div>
              </div>
            </div>

            {/* Tandatangan & Nama */}
            <div className="p-6 sm:p-8 bg-emerald-50/50">
              <h2 className="text-xl font-semibold text-emerald-900 mb-6 flex items-center gap-2">
                <span className="bg-amber-400 text-amber-950 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold">3</span>
                Pengesahan
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-emerald-900">Tandatangan Digital</label>
                  <div className="border-2 border-dashed border-emerald-300 rounded-xl bg-white relative overflow-hidden">
                    <SignatureCanvas 
                      ref={sigCanvas}
                      penColor="#1e1b4b"
                      canvasProps={{ className: 'w-full h-48 cursor-crosshair' }}
                    />
                    <button 
                      onClick={clearSignature}
                      className="absolute top-2 right-2 p-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg transition-colors text-xs flex items-center gap-1"
                    >
                      <Eraser size={14} /> Padam
                    </button>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-emerald-900">Disediakan oleh</label>
                  <select 
                    value={disediakanOleh}
                    onChange={(e) => setDisediakanOleh(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-emerald-200 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white"
                  >
                    <option value="">-- Pilih Nama --</option>
                    {NAMA_PENGISI.map((nama, idx) => (
                      <option key={idx} value={nama}>{nama}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="p-6 sm:p-8 border-t border-emerald-100 bg-white flex justify-end">
              <button 
                onClick={handleSaveAndGenerate}
                disabled={!disediakanOleh || isSaving}
                className="flex items-center gap-2 px-8 py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-amber-200 disabled:cursor-not-allowed text-amber-950 rounded-xl font-bold transition-all shadow-md hover:shadow-lg"
              >
                {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                {isSaving ? 'Menyimpan...' : 'Simpan & Jana PDF'}
              </button>
            </div>

          </div>
        )}

        {/* Tab: Senarai ABM */}
        {activeTab === 'senarai' && (
          <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-emerald-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-emerald-900">Senarai ABM</h2>
              <button onClick={fetchABMList} className="text-sm text-emerald-600 hover:text-emerald-800 underline">Segar Semula</button>
            </div>

            {isLoadingList ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="animate-spin text-emerald-600" size={32} />
              </div>
            ) : abmList.length === 0 ? (
              <div className="text-center py-12 text-emerald-500">
                Tiada rekod dijumpai.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-emerald-200">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-amber-500 text-amber-950 text-sm">
                      <th className="p-4 font-medium">TARIKH</th>
                      <th className="p-4 font-medium">PERKARA</th>
                      <th className="p-4 font-medium">DISEDIAKAN OLEH</th>
                      <th className="p-4 font-medium text-center">TINDAKAN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100">
                    {abmList.map((item, idx) => (
                      <tr key={idx} className="hover:bg-emerald-50/50">
                        <td className="p-4 text-sm text-emerald-900">
                          {new Date(item.Timestamp).toLocaleDateString('ms-MY', {
                            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                          })}
                        </td>
                        <td className="p-4 text-sm text-emerald-900 font-medium">{item.Perkara}</td>
                        <td className="p-4 text-sm text-emerald-700">{item['Disediakan Oleh']}</td>
                        <td className="p-4 flex justify-center gap-2">
                          <button onClick={() => handleDownloadFromList(item)} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Muat Turun PDF">
                            <Download size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

