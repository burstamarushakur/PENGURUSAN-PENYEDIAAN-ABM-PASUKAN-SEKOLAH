import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { numberToWordsMalay } from './numberToWords';

export interface Butiran {
  id: string;
  perkara: string;
  anggaran: number;
  catatan: string;
}

export interface ABMData {
  tahun: string;
  perkara: string;
  anggaranPeruntukan: string;
  butiran: Butiran[];
  disediakanOleh: string;
  signature: string;
}

export const generateABMPdf = (data: ABMData, action: 'download' | 'blob' = 'download'): string | void => {
  const doc = new jsPDF();
  const butiranList = Array.isArray(data.butiran) ? data.butiran : [];
  const totalAnggaran = butiranList.reduce((sum, item) => sum + (Number(item.anggaran) || 0), 0);

  // Header
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('PK19 - PENGURUSAN SUKAN DAN PERMAINAN', 105, 20, { align: 'center' });
  
  // Line separator
  doc.setLineWidth(0.5);
  doc.line(20, 25, 190, 25);
  
  // Title
  doc.text('FORMAT PENGURUSAN PENYEDIAAN', 105, 35, { align: 'center' });
  doc.text('ANGGARAN BELANJA MENGURUS (ABM)', 105, 42, { align: 'center' });
  doc.text('PASUKAN SEKOLAH', 105, 49, { align: 'center' });
  doc.text(String(data.tahun || ''), 105, 56, { align: 'center' });
  
  // Info
  doc.setFont('helvetica', 'normal');
  doc.text(`Perkara : ${data.perkara || ''}`, 20, 70);
  doc.text(`Anggaran Peruntukan : ${data.anggaranPeruntukan || ''}`, 20, 80);
  
  // Table
  const tableData = butiranList.map((b, index) => [
    String(index + 1),
    String(b.perkara || ''),
    Number(b.anggaran || 0).toFixed(2),
    String(b.catatan || '')
  ]);

  autoTable(doc, {
    startY: 90,
    head: [['BIL', 'PERKARA', 'ANGGARAN\nPERBELANJAAN (RM)', 'CATATAN']],
    body: tableData,
    foot: [['', 'JUMLAH', totalAnggaran.toFixed(2), '']],
    theme: 'grid',
    headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center', lineWidth: 0.1, lineColor: [0, 0, 0] },
    bodyStyles: { textColor: [0, 0, 0], lineWidth: 0.1, lineColor: [0, 0, 0] },
    footStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], fontStyle: 'bold', lineWidth: 0.1, lineColor: [0, 0, 0] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 15 },
      2: { halign: 'right', cellWidth: 45 },
      3: { cellWidth: 45 }
    },
    styles: { font: 'helvetica', fontSize: 10 }
  });

  const finalY = (doc as any).lastAutoTable.finalY || 80;
  
  // Total in words
  doc.setFont('helvetica', 'normal');
  const totalWords = numberToWordsMalay(totalAnggaran).toUpperCase();
  doc.text(`Jumlah anggaran perbelanjaan ialah Ringgit Malaysia : ${totalWords}`, 20, finalY + 15);
  
  // Signature section
  doc.text('Disediakan oleh,', 20, finalY + 35);
  
  if (data.signature && data.signature.startsWith('data:image')) {
    try {
      doc.addImage(data.signature, 'PNG', 20, finalY + 45, 40, 20);
    } catch (e) {
      console.warn("Failed to add signature image to PDF", e);
    }
  }
  
  doc.text(`( ${data.disediakanOleh} )`, 20, finalY + 75);
  
  // Footer
  doc.setFontSize(8);
  doc.text('Hak Cipta Terpelihara © Sektor Jaminan Kualiti, Jabatan Pendidikan Negeri Johor', 105, 280, { align: 'center' });
  doc.text('01 Januari 2018  -  Keluaran 01  |  Pindaan 00', 105, 285, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text('PK 19/4', 180, 290);
  
  if (action === 'download') {
    doc.save(`ABM_${data.perkara.replace(/\\s+/g, '_') || 'Sukan'}.pdf`);
  } else {
    const blobUrl = doc.output('bloburl');
    return blobUrl.toString();
  }
};
