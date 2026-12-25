/* 历法与五行基础：干支、日辰、时辰、年月建（节气）、旬空、六神、生克冲合
 * 日辰按儒略日推：1949-10-01 为甲子日（开国大典日），据此定基准。
 */
(function () {
  var ZG = window.ZG = window.ZG || {};

  ZG.GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  ZG.ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  ZG.SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

  ZG.GAN_WX = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
  ZG.ZHI_WX = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };

  var SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  var KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

  ZG.sheng = function (a, b) { return SHENG[a] === b; };   // a 生 b
  ZG.ke = function (a, b) { return KE[a] === b; };         // a 克 b

  /* 地支六冲 */
  ZG.chongOf = function (zhi) {
    var i = ZG.ZHI.indexOf(zhi);
    return ZG.ZHI[(i + 6) % 12];
  };
  /* 地支六合 */
  var HE = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
  ZG.heOf = function (zhi) { return HE[zhi] || ''; };

  /* 三合局：申子辰水、亥卯未木、寅午戌火、巳酉丑金 */
  ZG.SANHE = [
    { zhi: ['申', '子', '辰'], wx: '水' }, { zhi: ['亥', '卯', '未'], wx: '木' },
    { zhi: ['寅', '午', '戌'], wx: '火' }, { zhi: ['巳', '酉', '丑'], wx: '金' }
  ];

  /* 儒略日与日干支 */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  ZG.jdn = jdn;

  ZG.dayIndex = function (y, m, d) {           // 0 = 甲子
    return ((jdn(y, m, d) + 49) % 60 + 60) % 60;
  };
  ZG.ganzhiName = function (idx) {
    idx = ((idx % 60) + 60) % 60;
    return GANof(idx) + ZHIof(idx);
  };
  function GANof(idx) { return ZG.GAN[idx % 10]; }
  function ZHIof(idx) { return ZG.ZHI[idx % 12]; }
  ZG.ganOf = GANof;
  ZG.zhiOf = ZHIof;

  /* 时辰：23—1 点为子时 */
  ZG.hourZhiIdx = function (hour) {
    return Math.floor((hour + 1) / 2) % 12;
  };
  /* 时干：甲己还加甲，乙庚丙作初，丙辛从戊起，丁壬庚子居，戊癸何方发，壬子是真途 */
  ZG.hourGanIdx = function (dayGanIdx, hourZhiIdx) {
    var start = { 0: 0, 5: 0, 1: 2, 6: 2, 2: 4, 7: 4, 3: 6, 8: 6, 4: 8, 9: 8 }[dayGanIdx];
    return (start + hourZhiIdx) % 10;
  };

  /* 节令（近似公历日）：立春起寅月，惊蛰起卯月…… */
  var JIE = [
    { m: 1, d: 6, zhi: '丑' }, { m: 2, d: 4, zhi: '寅' }, { m: 3, d: 6, zhi: '卯' }, { m: 4, d: 5, zhi: '辰' },
    { m: 5, d: 6, zhi: '巳' }, { m: 6, d: 6, zhi: '午' }, { m: 7, d: 7, zhi: '未' }, { m: 8, d: 8, zhi: '申' },
    { m: 9, d: 8, zhi: '酉' }, { m: 10, d: 8, zhi: '戌' }, { m: 11, d: 7, zhi: '亥' }, { m: 12, d: 7, zhi: '子' }
  ];
  /* 月建：以节气为界，交节之后才算进入该月 */
  ZG.monthZhi = function (y, m, d) {
    if (m === 1 && d < JIE[0].d) { return '子'; }   // 大雪之后、小寒之前仍属子月
    var zhi = '丑';
    for (var i = 0; i < JIE.length; i++) {
      var j = JIE[i];
      if (m > j.m || (m === j.m && d >= j.d)) { zhi = j.zhi; }
    }
    return zhi;
  };

  /* 年干支：以立春为界 */
  ZG.yearIndex = function (y, m, d) {
    var yy = y;
    if (m < 2 || (m === 2 && d < 4)) { yy = y - 1; }   // 立春前算上一年
    return ((yy - 4) % 60 + 60) % 60;
  };

  /* 旬空：按日干支所在旬，空两支 */
  var XUN_KONG = [['戌', '亥'], ['申', '酉'], ['午', '未'], ['辰', '巳'], ['寅', '卯'], ['子', '丑']];
  ZG.xunKong = function (dayIdx) {
    return XUN_KONG[Math.floor(dayIdx / 10)] || [];
  };

  /* 出空：本旬走完，下一旬首日起，空亡解除 */
  ZG.chuKongAfter = function (y, m, d) {
    var idx = ZG.dayIndex(y, m, d);
    var days = 10 - (idx % 10);
    var dt = new Date(y, m - 1, d + days);
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    return {
      days: days,
      date: dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()),
      gz: ZG.ganzhiName((idx + days) % 60),
      kong: ZG.xunKong(idx)
    };
  };
  ZG.chuKongText = function (y, m, d) {
    var k = ZG.chuKongAfter(y, m, d);
    return k.date + '（' + k.gz + '，' + k.days + ' 天后）';
  };

  /* 六神：按日干起，自初爻往上排 */
  var LIUSHEN = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
  ZG.liuShenOf = function (dayGanIdx) {
    var start = { 0: 0, 1: 0, 2: 1, 3: 1, 4: 2, 5: 3, 6: 4, 7: 4, 8: 5, 9: 5 }[dayGanIdx];
    var out = [];
    for (var i = 0; i < 6; i++) { out.push(LIUSHEN[(start + i) % 6]); }
    return out;
  };

  /* 月建对某一地支的旺衰：旺（同）、相（月生）、休（生月）、囚（克月）、死（月克） */
  ZG.wangShuai = function (yueZhi, zhi) {
    var yw = ZG.ZHI_WX[yueZhi], zw = ZG.ZHI_WX[zhi];
    if (yw === zw) { return '旺'; }
    if (ZG.sheng(yw, zw)) { return '相'; }
    if (ZG.sheng(zw, yw)) { return '休'; }
    if (ZG.ke(zw, yw)) { return '囚'; }
    if (ZG.ke(yw, zw)) { return '死'; }
    return '平';
  };

  /* 六亲：以卦宫五行为“我” */
  ZG.liuQin = function (gongWx, zhi) {
    var zw = ZG.ZHI_WX[zhi];
    if (gongWx === zw) { return '兄弟'; }
    if (ZG.sheng(zw, gongWx)) { return '父母'; }
    if (ZG.sheng(gongWx, zw)) { return '子孙'; }
    if (ZG.ke(zw, gongWx)) { return '官鬼'; }
    if (ZG.ke(gongWx, zw)) { return '妻财'; }
    return '';
  };

  /* 进神 / 退神（同一五行内的顺逆） */
  var JIN = { 亥: '子', 寅: '卯', 巳: '午', 申: '酉', 丑: '辰', 辰: '未', 未: '戌', 戌: '丑' };
  ZG.jinOf = function (zhi) { return JIN[zhi] || ''; };
  ZG.tuiOf = function (zhi) {
    for (var k in JIN) { if (JIN[k] === zhi) { return k; } }
    return '';
  };

  /* 墓库：水土墓辰、木墓未、火墓戌、金墓丑 */
  ZG.muOf = function (wx) {
    return { 水: '辰', 土: '辰', 木: '未', 火: '戌', 金: '丑' }[wx] || '';
  };
})();
