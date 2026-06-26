function frenchNumberToWords(num: number): string {
  if (num === 0) return "zéro";
  
  const ones = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
  const tens = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante-dix", "quatre-vingt", "quatre-vingt-dix"];
  
  function convertSection(n: number): string {
    let out = "";
    if (n >= 100) {
      const h = Math.floor(n / 100);
      const r = n % 100;
      if (h === 1) {
        out += "cent";
      } else {
        out += ones[h] + " cent";
        if (r === 0) out += "s"; // "deux cents"
      }
      if (r > 0) out += " " + convertSection(r);
    } else if (n >= 20) {
      const t = Math.floor(n / 10);
      const r = n % 10;
      if (t === 7) {
        out += "soixante";
        if (r === 1) out += " et onze";
        else if (r > 0) out += "-" + ones[10 + r];
        else out += "-dix";
      } else if (t === 9) {
        out += "quatre-vingt";
        if (r === 1) out += "-onze";
        else if (r > 0) out += "-" + ones[10 + r];
        else out += "-dix";
      } else {
        out += tens[t];
        if (r === 1) out += " et un";
        else if (r > 0) out += "-" + ones[r];
      }
    } else if (n > 0) {
      out += ones[n];
    }
    return out;
  }

  let result = "";
  let temp = Math.floor(num);

  if (temp >= 1000000000) {
    const b = Math.floor(temp / 1000000000);
    result += (b === 1 ? "un milliard" : convertSection(b) + " milliards") + " ";
    temp %= 1000000000;
  }
  if (temp >= 1000000) {
    const m = Math.floor(temp / 1000000);
    result += (m === 1 ? "un million" : convertSection(m) + " millions") + " ";
    temp %= 1000000;
  }
  if (temp >= 1000) {
    const k = Math.floor(temp / 1000);
    result += (k === 1 ? "mille" : convertSection(k) + " mille") + " ";
    temp %= 1000;
  }
  if (temp > 0) {
    result += convertSection(temp);
  }
  return result.trim();
}

function englishNumberToWords(num: number): string {
  if (num === 0) return "zero";
  
  const ones = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  
  function convertSection(n: number): string {
    let out = "";
    if (n >= 100) {
      out += ones[Math.floor(n / 100)] + " hundred";
      if (n % 100 > 0) out += " and " + convertSection(n % 100);
    } else if (n >= 20) {
      out += tens[Math.floor(n / 10)];
      if (n % 10 > 0) out += "-" + ones[n % 10];
    } else if (n > 0) {
      out += ones[n];
    }
    return out;
  }

  let result = "";
  let temp = Math.floor(num);

  if (temp >= 1000000000) {
    result += convertSection(Math.floor(temp / 1000000000)) + " billion ";
    temp %= 1000000000;
  }
  if (temp >= 1000000) {
    result += convertSection(Math.floor(temp / 1000000)) + " million ";
    temp %= 1000000;
  }
  if (temp >= 1000) {
    result += convertSection(Math.floor(temp / 1000)) + " thousand ";
    temp %= 1000;
  }
  if (temp > 0) {
    result += convertSection(temp);
  }
  return result.trim();
}

function arabicNumberToWords(num: number): string {
  if (num === 0) return "صفر";

  const ones = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
  const teens = ["", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  const tens = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  const hundreds = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];

  function convertSection(n: number): string {
    if (n === 0) return "";
    let out = [];

    // Hundreds
    const h = Math.floor(n / 100);
    if (h > 0) {
      out.push(hundreds[h]);
    }

    const r = n % 100;
    if (r > 0) {
      if (r <= 10) {
        out.push(ones[r]);
      } else if (r < 20) {
        out.push(teens[r - 10]);
      } else {
        const o = r % 10;
        const t = Math.floor(r / 10);
        if (o > 0) {
          out.push(ones[o] + " و" + tens[t]);
        } else {
          out.push(tens[t]);
        }
      }
    }
    return out.join(" و");
  }

  let temp = Math.floor(num);
  let parts = [];

  // Billions (Milliards)
  if (temp >= 1000000000) {
    const b = Math.floor(temp / 1000000000);
    if (b === 1) parts.push("مليار");
    else if (b === 2) parts.push("ملياران");
    else if (b >= 3 && b <= 10) parts.push(convertSection(b) + " مليارات");
    else parts.push(convertSection(b) + " مليار");
    temp %= 1000000000;
  }

  // Millions
  if (temp >= 1000000) {
    const m = Math.floor(temp / 1000000);
    if (m === 1) parts.push("مليون");
    else if (m === 2) parts.push("مليونان");
    else if (m >= 3 && m <= 10) parts.push(convertSection(m) + " ملايين");
    else parts.push(convertSection(m) + " مليون");
    temp %= 1000000;
  }

  // Thousands
  if (temp >= 1000) {
    const k = Math.floor(temp / 1000);
    if (k === 1) parts.push("ألف");
    else if (k === 2) parts.push("ألفان");
    else if (k >= 3 && k <= 10) parts.push(convertSection(k) + " آلاف");
    else parts.push(convertSection(k) + " ألف");
    temp %= 1000;
  }

  // Units
  if (temp > 0) {
    parts.push(convertSection(temp));
  }

  return parts.join(" و");
}

export function amountToLetters(amount: number, lang: string): string {
  const roundedAmount = Math.round((amount + Number.EPSILON) * 100) / 100;
  const integerPart = Math.floor(roundedAmount);
  const decimalPart = Math.round((roundedAmount - integerPart) * 100);

  if (lang === "ar") {
    let result = "أوقفت هذه الفاتورة عند مبلغ " + arabicNumberToWords(integerPart) + " دينار جزائري";
    if (decimalPart > 0) {
      result += " و " + arabicNumberToWords(decimalPart) + " سنتيم";
    } else {
      result += " تماماً";
    }
    return result;
  } else if (lang === "en") {
    let result = "Say " + englishNumberToWords(integerPart) + " Algerian Dinars";
    if (decimalPart > 0) {
      result += " and " + englishNumberToWords(decimalPart) + " Centimes";
    } else {
      result += " only";
    }
    return result;
  } else {
    // Default to French
    let result = "Arrêtée la présente facture à la somme de " + frenchNumberToWords(integerPart) + " Dinars Algériens";
    if (decimalPart > 0) {
      result += " et " + frenchNumberToWords(decimalPart) + " Centimes";
    } else {
      result += " (sans centimes)";
    }
    // Capitalize first letter
    return result.charAt(0).toUpperCase() + result.slice(1);
  }
}
