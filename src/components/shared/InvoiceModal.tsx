import React from 'react';
import { X, Printer, CheckCircle2, AlertCircle, Wrench, Calendar, ShieldCheck, MapPin, Phone } from 'lucide-react';
import { ServiceJob, Motorcycle, User } from '../../types';
import { formatRupiah, formatDateTimeIndo } from '../../utils/formatters';

interface InvoiceModalProps {
  job: ServiceJob;
  motorcycle?: Motorcycle;
  customer?: User;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  job,
  motorcycle,
  customer,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const partsTotal = job.partsUsed.reduce(
    (sum, part) => sum + part.price * part.quantity,
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl my-8 bg-white border border-zinc-200 rounded-2xl shadow-xl text-zinc-900 overflow-hidden print:bg-white print:text-black print:border-none print:shadow-none print:m-0 print:p-0">
        {/* Header Action Bar (Hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-white print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Nota Servis Resmi
            </span>
            <span className="text-xs text-zinc-400 font-mono">#{job.id}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-lg transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-zinc-600" />
              <span>Cetak Nota</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Document */}
        <div className="p-6 md:p-8 space-y-6 print:p-4">
          {/* Workshop Brand Header */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-zinc-100 print:border-gray-300">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center font-bold">
                  <Wrench className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-zinc-900 print:text-black">
                    PBHTech Motor Workshop & Service
                  </h2>
                  <p className="text-xs text-zinc-500 print:text-gray-600">
                    Sistem Manajemen Bengkel & Servis Berkala
                  </p>
                </div>
              </div>
              <div className="mt-3 text-xs text-zinc-500 space-y-0.5 print:text-gray-600">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                  Jl. Otista Raya No. 142, Jakarta Timur
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-zinc-400" />
                  WhatsApp Hotline: 0812-9876-5432
                </p>
              </div>
            </div>

            <div className="text-left md:text-right space-y-1">
              <span className="inline-block text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                INVOICE REPAIR ORDER
              </span>
              <p className="font-mono text-sm font-bold text-zinc-900 print:text-black">
                {job.id.toUpperCase()}
              </p>
              <p className="text-xs text-zinc-500 print:text-gray-600">
                Tgl: {formatDateTimeIndo(job.startedAt)}
              </p>
              <div className="pt-1">
                {job.isPaid ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded bg-emerald-50 text-emerald-800 border border-emerald-200 print:border-black print:text-black">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> LUNAS ({job.paymentMethod || 'Tunai'})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded bg-zinc-100 text-zinc-800 border border-zinc-200 print:border-black print:text-black">
                    <AlertCircle className="w-3 h-3 text-zinc-600" /> BELUM DIBAYAR
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Customer & Vehicle Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-xs print:bg-gray-50 print:border-gray-300">
            <div className="space-y-1">
              <span className="font-semibold text-zinc-500 uppercase tracking-wide text-[10px]">
                Informasi Pelanggan
              </span>
              <p className="text-sm font-semibold text-zinc-900 print:text-black">
                {customer?.name || 'Pelanggan PBHTech'}
              </p>
              <p className="text-zinc-600 print:text-gray-600">{customer?.phone || '-'}</p>
              <p className="text-zinc-600 print:text-gray-600">{customer?.address || 'Jakarta'}</p>
            </div>
            <div className="space-y-1 md:border-l md:border-zinc-200 md:pl-4 print:border-gray-300">
              <span className="font-semibold text-zinc-500 uppercase tracking-wide text-[10px]">
                Data Kendaraan
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white text-zinc-900 border border-zinc-200 print:bg-white print:border-black print:text-black">
                  {motorcycle?.plateNumber || 'B 0000 XXX'}
                </span>
                <span className="text-sm font-medium text-zinc-900 print:text-black">
                  {motorcycle?.brand} {motorcycle?.model} ({motorcycle?.year})
                </span>
              </div>
              <p className="text-zinc-600 print:text-gray-600">
                KM Tercatat: {motorcycle?.currentKm?.toLocaleString('id-ID')} KM
              </p>
              <p className="text-zinc-600 print:text-gray-600">
                Mekanik Bertugas: <span className="font-medium text-zinc-900 print:text-black">{job.mechanicName || 'Mekanik PBHTech'}</span> (Pit {job.bayNumber || 1})
              </p>
            </div>
          </div>

          {/* Items & Services Breakdown Table */}
          <div className="space-y-2">
            <span className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              Rincian Biaya Servis & Suku Cadang
            </span>
            <div className="overflow-x-auto rounded-xl border border-zinc-200 print:border-gray-300">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-600 border-b border-zinc-200 print:bg-gray-100 print:border-gray-300 print:text-black">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Deskripsi Layanan / Barang</th>
                    <th className="py-2.5 px-3 text-center font-semibold w-16">Qty</th>
                    <th className="py-2.5 px-3 text-right font-semibold w-28">Harga</th>
                    <th className="py-2.5 px-3 text-right font-semibold w-28">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 print:divide-gray-200">
                  {/* Service Labor Fee */}
                  <tr className="hover:bg-zinc-50/60">
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-zinc-900 print:text-black">
                        Ongkos Jasa Servis & Pengerjaan Mekanik
                      </div>
                      <div className="text-[11px] text-zinc-500 print:text-gray-600">
                        {job.mechanicNotes || 'Pembersihan berkala, tune up, setting & inspeksi keselamatan'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center text-zinc-600 print:text-black">1</td>
                    <td className="py-2.5 px-3 text-right text-zinc-600 print:text-black">
                      {formatRupiah(job.serviceFee)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-zinc-900 print:text-black">
                      {formatRupiah(job.serviceFee)}
                    </td>
                  </tr>

                  {/* Spareparts */}
                  {job.partsUsed.map((part, index) => (
                    <tr key={`${part.partId}-${index}`} className="hover:bg-zinc-50/60">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-zinc-900 print:text-black">
                          {part.partName}
                        </div>
                        <div className="text-[11px] text-zinc-500 print:text-gray-600">
                          Suku cadang asli / original garansi bengkel
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center text-zinc-600 print:text-black">
                        {part.quantity}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-600 print:text-black">
                        {formatRupiah(part.price)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-zinc-900 print:text-black">
                        {formatRupiah(part.price * part.quantity)}
                      </td>
                    </tr>
                  ))}

                  {job.partsUsed.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-3 px-3 text-center text-zinc-400 italic print:text-gray-500">
                        Tidak ada penggantian sparepart tambahan (Hanya jasa pengerjaan).
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="flex flex-col md:flex-row justify-between items-start gap-4 pt-2">
            <div className="text-xs text-zinc-500 space-y-1 max-w-sm">
              <div className="flex items-center gap-1.5 text-zinc-800 print:text-black font-medium">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Garansi Servis PBHTech 7 Hari / 500 KM
              </div>
              <p className="text-[11px] leading-relaxed print:text-gray-600">
                Simpan nota ini sebagai bukti klaim garansi servis apabila terdapat keluhan pada bagian pengerjaan yang sama.
              </p>
            </div>

            <div className="w-full md:w-64 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600 print:text-gray-700">
                <span>Total Biaya Jasa:</span>
                <span>{formatRupiah(job.serviceFee)}</span>
              </div>
              <div className="flex justify-between text-zinc-600 print:text-gray-700">
                <span>Total Sparepart:</span>
                <span>{formatRupiah(partsTotal)}</span>
              </div>
              <div className="pt-2 border-t border-zinc-200 flex justify-between items-baseline text-sm print:border-black">
                <span className="font-bold text-zinc-900 print:text-black">Total Pembayaran:</span>
                <span className="text-base font-extrabold text-zinc-900 print:text-black">
                  {formatRupiah(job.totalCost)}
                </span>
              </div>
            </div>
          </div>

          {/* Signatures for Print */}
          <div className="pt-6 border-t border-zinc-100 grid grid-cols-2 text-center text-xs text-zinc-500 print:border-gray-300 print:text-black">
            <div>
              <p>Mekanik Penanggung Jawab,</p>
              <div className="h-12"></div>
              <p className="font-semibold text-zinc-900 print:text-black">
                ( {job.mechanicName || 'Rudi Hartono'} )
              </p>
            </div>
            <div>
              <p>Pelanggan / Pemilik Motor,</p>
              <div className="h-12"></div>
              <p className="font-semibold text-zinc-900 print:text-black">
                ( {customer?.name || 'Pelanggan'} )
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
