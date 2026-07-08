const pairStars = {
  "禍害": ["17", "71", "89", "98", "46", "64", "23", "32"],
  "六煞": ["16", "61", "47", "74", "38", "83", "92", "29"],
  "五鬼": ["18", "81", "79", "97", "42", "24", "36", "63"],
  "絕命": ["12", "21", "96", "69", "84", "48", "73", "37"],
  "伏位": ["00", "11", "22", "33", "44", "55", "66", "77", "88", "99"],
  "延年": ["19", "91", "87", "78", "34", "43", "26", "62"],
  "天醫": ["13", "31", "68", "86", "49", "94", "72", "27"],
  "生氣": ["14", "41", "76", "67", "93", "39", "82", "28"],
};
const pairToStar = {};
Object.entries(pairStars).forEach(([star, pairs]) => pairs.forEach((pair) => pairToStar[pair] = star));
const goodStars = new Set(["生氣", "天醫", "延年", "伏位"]);
const badStars = new Set(["禍害", "六煞", "五鬼", "絕命"]);
const wealthPairs = new Set(["13", "31", "68", "86", "49", "94"]);
const qimenGoodDigits = new Set(["1", "3", "4", "9"]);
const qimenSupportDigits = new Set(["6", "8"]);
let db = [];

const $ = (id) => document.getElementById(id);
const digitsOnly = (value) => String(value || "").replace(/\D/g, "");

function previousNonZero(seq, fallback = "0") {
  for (let i = seq.length - 1; i >= 0; i -= 1) {
    if (seq[i] !== "0") return seq[i];
  }
  return fallback;
}

function nextNonZero(digits, start, fallback = "0") {
  for (let i = start; i < digits.length; i += 1) {
    if (digits[i] !== "0" && digits[i] !== "5") return digits[i];
  }
  for (let i = start; i < digits.length; i += 1) {
    if (digits[i] !== "0") return digits[i];
  }
  return fallback;
}

function transformDigits(number) {
  const digits = digitsOnly(number).split("");
  const out = [];
  digits.forEach((digit, index) => {
    if (digit === "0") {
      out.push(index === 0 ? nextNonZero(digits, 1) : previousNonZero(out));
    } else if (digit === "5") {
      if (index === 0) out.push(nextNonZero(digits, 1));
      else if (index === digits.length - 1) out.push(previousNonZero(out));
      else {
        const prev = previousNonZero(out);
        const next = nextNonZero(digits, index + 1, prev);
        if (prev === "0" || next === "0") out.push(prev || next);
        else out.push(next, prev);
      }
    } else {
      out.push(digit);
    }
  });
  return out;
}

function analyzeNumber(number) {
  const digits = digitsOnly(number);
  const transformed = transformDigits(digits);
  const items = [];
  for (let i = 0; i < transformed.length - 1; i += 1) {
    const pair = transformed[i] + transformed[i + 1];
    items.push({ pair, star: pairToStar[pair] || "未知" });
  }
  const counts = {};
  items.forEach((item) => counts[item.star] = (counts[item.star] || 0) + 1);
  let score = 50;
  items.forEach((item) => {
    if (item.star === "生氣") score += 8;
    else if (item.star === "天醫") score += 7;
    else if (item.star === "延年") score += 6;
    else if (item.star === "伏位") score += 2;
    else if (item.star === "禍害") score -= 8;
    else if (item.star === "六煞") score -= 10;
    else if (item.star === "五鬼") score -= 14;
    else if (item.star === "絕命") score -= 16;
    if (wealthPairs.has(item.pair)) score += 2;
  });
  digits.split("").forEach((digit) => {
    if (qimenGoodDigits.has(digit)) score += 2;
    else if (qimenSupportDigits.has(digit)) score += 1;
  });
  const badCount = [...badStars].reduce((sum, star) => sum + (counts[star] || 0), 0);
  if (badCount >= 3) score -= 12;
  if ((counts["禍害"] || 0) >= 2) score -= 8;
  score = Math.max(0, Math.min(100, score));
  if ((counts["五鬼"] || 0) || (counts["絕命"] || 0)) score = Math.min(score, 49);
  else if ((counts["禍害"] || 0) >= 2 || (counts["六煞"] || 0) >= 2 || badCount >= 3) score = Math.min(score, 49);
  let grade = "D";
  let advice = "不建議，凶組偏多或結構不穩。";
  if (score >= 78 && badCount <= 1) {
    grade = "A";
    advice = "可列入優先候選。";
  } else if (score >= 65 && badCount <= 2) {
    grade = "B";
    advice = "可考慮，但仍要看價格與門號來源。";
  } else if (score >= 50) {
    grade = "C";
    advice = "普通，不建議花高價。";
  }
  if ((counts["禍害"] || 0) >= 2 || (counts["六煞"] || 0) >= 2) advice = "不建議，禍害或六煞過重。";
  if ((counts["五鬼"] || 0) || (counts["絕命"] || 0)) advice = "謹慎避開，五鬼或絕命會拉低穩定度。";
  return {
    number: digits,
    transformed: transformed.join(""),
    items,
    counts,
    score,
    grade,
    badCount,
    wealthPairs: items.filter((item) => wealthPairs.has(item.pair)).map((item) => item.pair),
    advice,
  };
}

function formatNumber(number) {
  const d = digitsOnly(number);
  return d.length === 10 ? `${d.slice(0, 4)}-${d.slice(4, 7)}-${d.slice(7)}` : d;
}

function pairHtml(items) {
  return `<div class="pairs">${items.map((item) => {
    const cls = badStars.has(item.star) ? "bad" : (goodStars.has(item.star) ? "good" : "");
    return `<span class="pair ${cls}">${item.pair} ${item.star}</span>`;
  }).join("")}</div>`;
}

function cardHtml(row, showCarrier = true) {
  const a = analyzeNumber(row.number);
  return `<article class="card">
    <div class="card-head">
      <div>
        <div class="number">${formatNumber(row.number)}</div>
        <div class="meta">${showCarrier ? `${row.carrier}｜` : ""}${row.price ? `$${row.price}｜` : ""}${row.note || "快照"}</div>
      </div>
      <div class="score grade-${a.grade.toLowerCase()}">${a.grade} ${a.score}</div>
    </div>
    ${pairHtml(a.items)}
    <div class="advice">${a.advice}</div>
    <div class="meta">轉換後：${a.transformed}</div>
    <div class="meta">財庫組：${a.wealthPairs.length ? a.wealthPairs.join("、") : "無"}</div>
  </article>`;
}

function search() {
  const keyword = digitsOnly($("keyword").value);
  if (keyword.length < 3) {
    alert("請至少輸入 3 碼。");
    return;
  }
  const matches = db
    .filter((row) => row.number.includes(keyword))
    .map((row) => ({ ...row, analysis: analyzeNumber(row.number) }))
    .sort((a, b) => b.analysis.score - a.analysis.score || a.analysis.badCount - b.analysis.badCount)
    .slice(0, 80);
  $("results").innerHTML = matches.length ? matches.map((row) => cardHtml(row)).join("") : "<p class='hint'>快照資料沒有找到，請用上方官方入口複查。</p>";
  $("status").textContent = `搜尋 ${keyword}：找到 ${matches.length} 筆。`;
}

function analyzeInput() {
  const number = digitsOnly($("keyword").value);
  if (number.length < 7) {
    alert("請至少輸入 7 碼，完整 10 碼最好。");
    return;
  }
  $("singlePanel").classList.remove("hidden");
  $("singleResult").innerHTML = cardHtml({ number, carrier: "輸入號碼", price: "", note: "手動分析" }, false);
}

async function init() {
  try {
    const res = await fetch("./numbers_db.json", { cache: "no-cache" });
    db = await res.json();
    $("status").textContent = `快照資料已載入：${db.length} 筆。`;
  } catch (error) {
    $("status").textContent = "快照資料載入失敗，但仍可使用手動分析。";
  }
}

$("searchBtn").addEventListener("click", search);
$("analyzeBtn").addEventListener("click", analyzeInput);
$("keyword").addEventListener("keydown", (event) => {
  if (event.key === "Enter") search();
});
init();
