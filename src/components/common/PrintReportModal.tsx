import React from 'react';
import { Printer, X, FileText, Check, Download, Building2 } from 'lucide-react';
import { formatRupiah, formatDateTimeIndo, formatDateIndo } from '../../utils/formatters';

export type ReportType = 'kasir' | 'owner' | 'admin';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportType: ReportType;
  title: string;
  subtitle: string;
  authorName: string;
  authorRole: string;
  periodText: string;
  summaryMetrics: {
    label: string;
    value: string;
    subtext?: string;
  }[];
  tableHeaders: string[];
  tableRows: (string | number)[][];
  additionalNotes?: string[];
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  reportType,
  title,
  subtitle,
  authorName,
  authorRole,
  periodText,
  summaryMetrics,
  tableHeaders,
  tableRows,
  additionalNotes,
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const currentDateStr = formatDateTimeIndo(new Date().toISOString());
  const reportDocNumber = `DOC-PBH/${reportType.toUpperCase()}/${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}/${Math.floor(1000 + Math.random() * 9000)}`;

  const handlePrint = () => {
    window.print();
  };

  const handleCopySummary = () => {
    const textLines = [
      `BENGKEL MOTOR PBHTECH - ${title.toUpperCase()}`,
      `Nomor Dokumen: ${reportDocNumber}`,
      `Periode: ${periodText}`,
      `Tanggal Cetak: ${currentDateStr}`,
      `Petugas: ${authorName} (${authorRole})`,
      '----------------------------------------',
      'RINGKASAN UTAMA:',
      ...summaryMetrics.map((m) => `• ${m.label}: ${m.value} ${m.subtext ? `(${m.subtext})` : ''}`),
      '----------------------------------------',
      `Total Baris Data: ${tableRows.length} item`,
      'Bengkel Resmi PBHTech - Jl. Raya Otista No. 88 Jakarta Timur',
    ];

    navigator.clipboard.writeText(textLines.join('\n')).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl my-auto bg-zinc-100 rounded-2xl shadow-2xl border border-zinc-300 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Control Bar (NO-PRINT) */}
        <div className="no-print px-6 py-3.5 bg-zinc-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-zinc-300" />
            <div>
              <h3 className="text-sm font-bold text-white">Preview Dokumen Laporan Siap Cetak</h3>
              <p className="text-[11px] text-zinc-400">Format standar resmi bengkel PBHTech (A4 / Lembar Resmi)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopySummary}
              className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Download className="w-3.5 h-3.5" />}
              <span>{copied ? 'Tersalin!' : 'Salin Teks'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg bg-white text-zinc-950 hover:bg-zinc-100 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 text-zinc-950" />
              <span>Cetak Sekarang (Print / PDF)</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-white rounded-lg transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Paper */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-zinc-200/60">
          <div className="printable-area w-full max-w-3xl bg-white text-zinc-900 p-8 sm:p-10 rounded-xl shadow-md border border-zinc-200 space-y-6 text-xs">
            {/* Kop Bengkel */}
            <div className="border-b-2 border-zinc-900 pb-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded bg-zinc-900 text-white flex items-center justify-center font-black text-xs">
                    PBH
                  </div>
                  <h1 className="text-lg font-black tracking-tight text-zinc-950 uppercase">
                    Bengkel Motor PBHTech
                  </h1>
                </div>
                <p className="text-[11px] text-zinc-600 font-medium">
                  Spesialis Matic, Injeksi, Tune Up & Penyedia Suku Cadang Orisinal
                </p>
                <p className="text-[10px] text-zinc-500">
                  Jl. Raya Otista No. 88, Jatinegara, Jakarta Timur | Telp: (021) 8590-1234 | WhatsApp: 0812-3456-7890
                </p>
              </div>

              <div className="text-right text-[10px] text-zinc-600 space-y-0.5 shrink-0 font-mono">
                <p className="font-bold text-zinc-900">{reportDocNumber}</p>
                <p>Dicetak: {currentDateStr}</p>
                <p className="font-semibold uppercase text-zinc-700">{authorRole}: {authorName}</p>
              </div>
            </div>

            {/* Judul Laporan */}
            <div className="text-center space-y-1 py-1">
              <h2 className="text-base font-extrabold text-zinc-950 uppercase tracking-wide">
                {title}
              </h2>
              <p className="text-xs text-zinc-600 font-medium">{subtitle}</p>
              <div className="inline-block mt-1 px-3 py-0.5 rounded-full bg-zinc-100 text-zinc-800 text-[11px] font-semibold">
                Periode Laporan: {periodText}
              </div>
            </div>

            {/* Ringkasan KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-50 p-3.5 rounded-lg border border-zinc-200">
              {summaryMetrics.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider block">
                    {item.label}
                  </span>
                  <span className="text-sm font-extrabold text-zinc-950 block font-mono">
                    {item.value}
                  </span>
                  {item.subtext && (
                    <span className="text-[10px] text-zinc-500 block">{item.subtext}</span>
                  )}
                </div>
              ))}
            </div>

            {/* Tabel Data Rekap */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider">
                Rincian Data ({tableRows.length} Entri):
              </h4>
              <div className="overflow-x-auto border border-zinc-200 rounded-lg">
                <table className="w-full text-left text-[11px] divide-y divide-zinc-200">
                  <thead className="bg-zinc-100 font-bold text-zinc-800">
                    <tr>
                      {tableHeaders.map((header, idx) => (
                        <th key={idx} className="py-2 px-2.5 whitespace-nowrap">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    {tableRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={tableHeaders.length}
                          className="py-6 text-center text-zinc-500 italic"
                        >
                          Tidak ada data transaksi atau rekaman pada periode ini.
                        </td>
                      </tr>
                    ) : (
                      tableRows.map((row, rIdx) => (
                        <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-zinc-50/50'}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="py-2 px-2.5 whitespace-nowrap text-zinc-700">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Additional Notes if any */}
            {additionalNotes && additionalNotes.length > 0 && (
              <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200 text-[11px] text-zinc-600 space-y-1">
                <span className="font-bold text-zinc-900 block">Catatan Operasional & Finansial:</span>
                <ul className="list-disc list-inside space-y-0.5">
                  {additionalNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Kolom Tanda Tangan Resmi */}
            <div className="pt-6 border-t border-zinc-200 grid grid-cols-2 gap-8 text-center text-[11px] text-zinc-700">
              <div className="space-y-12">
                <p>
                  Dibuat / Disiapkan Oleh:
                  <br />
                  <strong className="text-zinc-900 font-semibold">{authorRole}</strong>
                </p>
                <div className="border-t border-zinc-400 w-36 mx-auto pt-1 font-bold text-zinc-900">
                  ({authorName})
                </div>
              </div>

              <div className="space-y-12">
                <p>
                  Mengetahui & Menyetujui:
                  <br />
                  <strong className="text-zinc-900 font-semibold">
                    {reportType === 'owner' ? 'Kepala Operasional Bengkel' : 'Owner / Pimpinan Bengkel'}
                  </strong>
                </p>
                <div className="border-t border-zinc-400 w-36 mx-auto pt-1 font-bold text-zinc-900">
                  (Pak Hendra Wijaya)
                </div>
              </div>
            </div>

            {/* Footer Watermark */}
            <div className="pt-4 text-center text-[9px] text-zinc-400 border-t border-zinc-100">
              Dokumen ini dihasilkan secara otomatis oleh Sistem Terintegrasi PBHTech Workshop Management v5. Sah tanpa cap basah jika dicetak melalui sistem resmi.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
