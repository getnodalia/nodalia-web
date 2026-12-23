// Advance widths of Anybody Black, in hundredths of an em, at its narrowest and widest cut (wdth 50 / 150).
// The display type is set with -.02em of tracking, which width() takes off.
// They let the build fit a line of display type to the width of the page without measuring in the browser.
// Key: 'narrow/wide'; value: the characters with those widths.
const table = {
  "10/43": " ",
  "22/39": "!",
  "25/44": "\"",
  "55/116": "#",
  "38/102": "$ĸ",
  "47/118": "%",
  "48/128": "&",
  "15/28": "'",
  "24/59": "(",
  "24/60": ")",
  "25/42": "*",
  "24/42": "+=±",
  "21/49": ",",
  "24/75": "-",
  "19/37": ".",
  "28/84": "/",
  "37/97": "0",
  "33/94": "1",
  "37/101": "29",
  "37/100": "36",
  "40/96": "4",
  "37/99": "5",
  "32/90": "7",
  "37/98": "8",
  "19/38": ":·",
  "21/47": ";",
  "24/68": "<>",
  "39/101": "?",
  "53/148": "@",
  "38/120": "AÀÁÂÃÄÅĀĂĄẠẢẤẦẨẪẬẮẰẲẴẶ",
  "37/110": "BdgØđĝğġģ",
  "37/108": "CbopqÇðòóôõöøþĆĈĊČōŏőơọỏốồổỗộớờởỡợ",
  "37/109": "DJĎĴ",
  "25/96": "EÈÉÊËĒĔĖĘĚẸẺẼẾỀỂỄỆ",
  "25/88": "F",
  "37/113": "GHOQÒÓÔÕÖĜĞĠĢĤŌŎŐƠỌỎỐỒỔỖỘỚỜỞỠỢ",
  "19/51": "IÌÍÎÏĨĪĬĮİỈỊ",
  "38/103": "KĶ",
  "25/85": "LĹĻ",
  "60/141": "M",
  "48/126": "NÑŃŅŇŊ",
  "37/103": "P",
  "38/107": "ReèéêëēĕėęěŔŖŘẹẻẽếềểễệ",
  "38/110": "SŚŜŞŠȘ",
  "31/107": "TŢŤŦȚ",
  "37/114": "UÙÚÛÜŨŪŬŮŰŲƯỤỦỨỪỬỮỰ",
  "39/112": "V",
  "61/161": "WŴ",
  "40/110": "X",
  "40/114": "Y¥ÝŶŸỲỴỶỸ",
  "25/100": "ZŹŻŽ",
  "27/60": "[]",
  "33/83": "\\",
  "26/61": "^",
  "33/107": "_",
  "17/56": "`",
  "38/108": "aàáâãäåāăąạảấầẩẫậắằẳẵặ",
  "38/99": "cçćĉċč",
  "29/80": "f",
  "37/107": "hĥ",
  "19/47": "iị",
  "20/50": "j",
  "39/100": "kvķ",
  "19/48": "lĺļľ",
  "55/155": "m",
  "37/106": "nruñùúûüńņňŋŕŗřũūŭůűųưụủứừửữự",
  "38/106": "sśŝşšș",
  "28/86": "tŧț",
  "64/146": "wŵ",
  "39/105": "x",
  "41/99": "yýÿŷỳỵỷỹ",
  "25/94": "zźżž",
  "27/64": "{",
  "15/33": "|¦",
  "27/62": "}",
  "31/67": "~",
  "19/36": "¡",
  "37/102": "¢Þ",
  "42/96": "£",
  "53/99": "¤",
  "35/106": "§",
  "25/73": "¨",
  "46/117": "©",
  "23/56": "ª",
  "53/104": "«",
  "30/78": "¬",
  "0/0": "­",
  "44/110": "®",
  "19/81": "¯",
  "15/18": "°",
  "19/63": "²",
  "19/65": "³",
  "17/55": "´",
  "37/105": "µħ",
  "41/102": "¶",
  "20/64": "¸",
  "17/59": "¹",
  "26/51": "º",
  "53/105": "»",
  "53/160": "¼",
  "51/162": "½",
  "55/166": "¾",
  "39/97": "¿",
  "47/168": "Æ",
  "40/111": "ÐĐ",
  "27/43": "×",
  "42/108": "ß",
  "57/175": "æ",
  "19/46": "ìíîïĩīĭįỉ",
  "26/42": "÷",
  "52/127": "ď",
  "41/111": "Ħ",
  "60/60": "ıŉŒœſ",
  "56/160": "Ĳ",
  "38/98": "ĳ",
  "19/50": "ĵ",
  "37/83": "Ľ",
  "44/124": "Ŀ",
  "36/69": "ŀ",
  "29/92": "Ł",
  "27/42": "ł",
  "31/86": "ţ",
  "40/98": "ť",
  "27/84": "–",
  "31/101": "—",
  "14/33": "’‘",
  "27/56": "“”",
  "63/103": "…"
};
const widths = new Map();
for (const [key, chars] of Object.entries(table)) { const [narrow, wide] = key.split('/').map(Number); for (const char of chars) widths.set(char, [narrow, wide]); }

// Scripts Anybody does not cover fall back to one width: about .66em a letter, 1em for CJK.
const cjk = /[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/;
const width = (text) => [...text].reduce(([a, b], char) => { const w = widths.get(char) ?? (cjk.test(char) ? [102, 102] : [70, 70]); return [a + w[0], b + w[1]]; }, [0, 0]).map((v) => v / 100);

// Best place to break a line in two: the split whose longer half is shortest.
const halves = (text) => {
  const words = text.split(' ');
  if (words.length < 2) return cjk.test(text) && text.length > 4 ? [text.slice(0, Math.ceil(text.length / 2)), text.slice(Math.ceil(text.length / 2))] : [text];
  let best = [text];
  let size = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const longest = Math.max(...pair.map((line) => width(line)[0]));
    if (longest < size) { size = longest; best = pair; }
  }
  return best;
};
const solve = (lines, target) => {
  const [narrow, wide] = lines.map(width).reduce((a, b) => (b[0] > a[0] ? b : a));
  const wanted = 99 / target;  // width of the line in em when the type is `target`% of the container; 1% is spare for rounding
  const stretch = wide === narrow ? 100 : Math.min(150, Math.max(50, 50 + (100 * (wanted - narrow)) / (wide - narrow)));
  const em = narrow + ((wide - narrow) * (stretch - 50)) / 100;
  return [Math.min(target, 99 / em).toFixed(2), Math.round(stretch)];
};
// Style variables that make `text` fill its container: in one line on wide screens (--fs, --wd), in two on phones (--fs2, --wd2).
// Sizes are in cqi of the nearest .fit-box. `tall` is the largest size, in % of the container.
export const fit = (text, tall = 22, tallPhone = 34) => {
  const [fs, wd] = solve([text], tall);
  const [fs2, wd2] = solve(halves(text), tallPhone);
  return `--fs:${fs}cqi;--wd:${wd}%;--fs2:${fs2}cqi;--wd2:${wd2}%`;
};
