const ones = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Lapan', 'Sembilan'];
const teens = ['Sepuluh', 'Sebelas', 'Dua Belas', 'Tiga Belas', 'Empat Belas', 'Lima Belas', 'Enam Belas', 'Tujuh Belas', 'Lapan Belas', 'Sembilan Belas'];
const tens = ['', 'Sepuluh', 'Dua Puluh', 'Tiga Puluh', 'Empat Puluh', 'Lima Puluh', 'Enam Puluh', 'Tujuh Puluh', 'Lapan Puluh', 'Sembilan Puluh'];

function convertGroup(n: number): string {
  let str = '';
  if (n >= 100) {
    str += ones[Math.floor(n / 100)] + ' Ratus ';
    n %= 100;
  }
  if (n >= 10 && n < 20) {
    str += teens[n - 10] + ' ';
  } else if (n >= 20) {
    str += tens[Math.floor(n / 10)] + ' ';
    n %= 10;
  }
  if (n > 0 && n < 10) {
    str += ones[n] + ' ';
  }
  return str.trim();
}

export function numberToWordsMalay(num: number): string {
  if (num === 0) return 'Sifar';
  
  let integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);
  
  let result = '';
  
  if (integerPart >= 1000000) {
    result += convertGroup(Math.floor(integerPart / 1000000)) + ' Juta ';
    integerPart %= 1000000;
  }
  if (integerPart >= 1000) {
    result += convertGroup(Math.floor(integerPart / 1000)) + ' Ribu ';
    integerPart %= 1000;
  }
  if (integerPart > 0) {
    result += convertGroup(integerPart);
  }
  
  let finalResult = result.trim();
  if (finalResult === '') {
      finalResult = 'Sifar';
  }
  
  if (decimalPart > 0) {
    finalResult += ' dan Sen ' + convertGroup(decimalPart);
  }
  
  return finalResult + ' Sahaja';
}
