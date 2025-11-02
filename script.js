// ===== 取消授权验证 =====
document.getElementById("auth-overlay").style.display = "none";

// ===== 获取DOM元素 =====
const forwardBtn = document.getElementById("forwardBtn");
const reverseBtn = document.getElementById("reverseBtn");
const forwardPanel = document.getElementById("forwardPanel");
const reversePanel = document.getElementById("reversePanel");

// ===== 模式切换 =====
forwardBtn.addEventListener("click", () => {
  forwardBtn.classList.add("active");
  reverseBtn.classList.remove("active");
  forwardPanel.classList.add("show");
  reversePanel.classList.remove("show");
});
reverseBtn.addEventListener("click", () => {
  reverseBtn.classList.add("active");
  forwardBtn.classList.remove("active");
  reversePanel.classList.add("show");
  forwardPanel.classList.remove("show");
});

// ===== 汇率获取 =====
let rates = { GBP: 9.0, EUR: 7.8, JPY: 0.048 };
async function fetchRates() {
  try {
    const res = await fetch('https://api.exchangerate.host/latest?base=CNY');
    const data = await res.json();
    rates = {
      GBP: 1 / data.rates.GBP,
      EUR: 1 / data.rates.EUR,
      JPY: 1 / data.rates.JPY
    };
  } catch (e) {}
  const el = document.getElementById("liveRates");
  el.textContent =
    "💡 实时汇率（来自 Fixer） | GBP " + rates.GBP.toFixed(2) +
    " | EUR " + rates.EUR.toFixed(2) +
    " | JPY " + rates.JPY.toFixed(3);
  calcForward(); calcReverse();
}

function getSymbol(currency){switch(currency){case'GBP':return'£';case'EUR':return'€';case'JPY':return'¥';default:return'¥';}}

// ===== 简化运费结构 =====
const shippingRates = {
  JPY: {
    normal: { parcel: 530, perKg: 200 },
    special: { parcel: 535, perKg: 330 },
    sensitive: { parcel: 535, perKg: 330 }
  },
  GBP: {
    normal: { parcel: 1.86, perKg: 5.1 },
    special: { parcel: 1.86, perKg: 5.91 },
    sensitive: { parcel: 1.86, perKg: 5.91 }
  },
  EUR: {
    normal: { parcel: 3.3, perKg: 4.1 },
    special: { parcel: 3.3, perKg: 5.0 },
    sensitive: { parcel: 3.3, perKg: 5.0 }
  }
};

// ===== 运费计算 =====
function calcShippingLocal(country, goodsType, weightKg) {
  const rate = shippingRates[country][goodsType];
  return (rate.parcel + rate.perKg) * weightKg;
}

// ===== 运费明细 =====
function updateShippingDetail(targetId, country, goodsType, weightKg, fx) {
  const rate = shippingRates[country][goodsType];
  const s = getSymbol(country);
  const totalLocal = (rate.parcel + rate.perKg) * weightKg;
  const totalRmb = totalLocal * fx;
  document.getElementById(targetId).innerHTML = `
    <div class="ship-header">运费明细（Cargo Cost Details）</div>
    <div class="ship-note">
      当前汇率：1 ${country} = ${fx.toFixed(3)} RMB<br>
      运费公式：(头程 + 末端) × 重量 = (${rate.parcel} + ${rate.perKg}) × ${weightKg} = ${totalLocal.toFixed(1)} ${country}
    </div>
    <table class="shipping-table">
      <thead><tr><th>项目</th><th>数值（${country}）</th><th>折合人民币</th></tr></thead>
      <tbody><tr><td>总运费</td><td>${s}${totalLocal.toFixed(1)}</td><td>￥${totalRmb.toFixed(1)}</td></tr></tbody>
    </table>`;
}

// ===== 正向定价 =====
function calcForward(){
  const c=document.getElementById('country').value;
  const g=document.getElementById('goods_type').value;
  const cost=parseFloat(document.getElementById('cost_forward').value)||0;
  const w=parseFloat(document.getElementById('weight_forward').value)||0;
  const mode=document.getElementById('price_mode_forward').value;
  const mPct=parseFloat(document.getElementById('margin_forward').value)||0;
  const fix=parseFloat(document.getElementById('profit_forward').value)||0;
  const ad=parseFloat(document.getElementById('adcost_forward').value)||0;
  const comm=parseFloat(document.getElementById('commission_forward').value)||0;
  const ret=parseFloat(document.getElementById('return_forward').value)||0;
  const fx=rates[c]||9.0;

  const shipLocal=calcShippingLocal(c,g,w);
  const shipCNY=shipLocal*fx;
  const eff=cost+shipCNY+ad;
  const take=1-(comm/100)-(ret/100);
  const margin=mPct/100;
  let rev;
  if(mode==='margin')rev=eff/(1-margin);else rev=eff+fix;

  const local=rev/(take*fx);
  document.getElementById('priceLocal_forward').textContent=getSymbol(c)+local.toFixed(1);
  document.getElementById('priceRMB_forward').textContent="≈ "+(local*fx).toFixed(1)+" RMB";

  const profit=rev-eff;
  const pe=document.getElementById('profitCNY_forward');
  if(pe)pe.textContent="￥"+profit.toFixed(1);

  updateShippingDetail("shipping_forward",c,g,w,fx);
}

// ===== 反推利润 =====
function calcReverse(){
  const c=document.getElementById('country').value;
  const g=document.getElementById('goods_type').value;
  const s=parseFloat(document.getElementById('sell_reverse').value)||0;
  const w=parseFloat(document.getElementById('weight_reverse').value)||0;
  const cost=parseFloat(document.getElementById('cost_reverse').value)||0;
  const ad=parseFloat(document.getElementById('adcost_reverse').value)||0;
  const comm=parseFloat(document.getElementById('commission_reverse').value)||0;
  const ret=parseFloat(document.getElementById('return_reverse').value)||0;
  const fx=rates[c]||9.0;

  const shipLocal=calcShippingLocal(c,g,w);
  const shipCNY=shipLocal*fx;
  const eff=cost+shipCNY+ad;
  const rev=s*fx*(1-(comm/100)-(ret/100));
  const prof=rev-eff;
  const rate=rev>0?(prof/rev*100):0;

  document.getElementById('profitAmount_reverse').textContent=prof.toFixed(1)+" RMB";
  document.getElementById('profitRate_reverse').textContent=rate.toFixed(1)+" %";
  updateShippingDetail("shipping_reverse",c,g,w,fx);
}

// ===== 输入监听 =====
['country','goods_type','cost_forward','weight_forward','price_mode_forward','margin_forward','profit_forward','adcost_forward','commission_forward','return_forward']
.forEach(i=>document.getElementById(i).addEventListener('input',()=>{calcForward();calcReverse();}));
['sell_reverse','weight_reverse','cost_reverse','adcost_reverse','commission_reverse','return_reverse']
.forEach(i=>document.getElementById(i).addEventListener('input',()=>{calcForward();calcReverse();}));
window.onload=async()=>{await fetchRates();calcForward();calcReverse();};
