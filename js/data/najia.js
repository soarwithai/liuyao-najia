/* 纳甲基础数据：八卦纳甲、六十四卦（八宫次序）、世应、六冲六合
 * 依据《卜筮正宗》所用京房纳甲：乾纳甲壬、坤纳乙癸，震庚、巽辛、坎戊、离己、艮丙、兑丁。
 */
(function () {
  var ZG = window.ZG = window.ZG || {};

  /* 八经卦：五行、内外卦纳甲（自初爻至上爻，各三爻） */
  ZG.TRI = {
    qian: { n: '乾', sym: '☰', wx: '金', nei: [['甲', '子'], ['甲', '寅'], ['甲', '辰']], wai: [['壬', '午'], ['壬', '申'], ['壬', '戌']] },
    dui:  { n: '兑', sym: '☱', wx: '金', nei: [['丁', '巳'], ['丁', '卯'], ['丁', '丑']], wai: [['丁', '亥'], ['丁', '酉'], ['丁', '未']] },
    li:   { n: '离', sym: '☲', wx: '火', nei: [['己', '卯'], ['己', '丑'], ['己', '亥']], wai: [['己', '酉'], ['己', '未'], ['己', '巳']] },
    zhen: { n: '震', sym: '☳', wx: '木', nei: [['庚', '子'], ['庚', '寅'], ['庚', '辰']], wai: [['庚', '午'], ['庚', '申'], ['庚', '戌']] },
    xun:  { n: '巽', sym: '☴', wx: '木', nei: [['辛', '丑'], ['辛', '亥'], ['辛', '酉']], wai: [['辛', '未'], ['辛', '巳'], ['辛', '卯']] },
    kan:  { n: '坎', sym: '☵', wx: '水', nei: [['戊', '寅'], ['戊', '辰'], ['戊', '午']], wai: [['戊', '申'], ['戊', '戌'], ['戊', '子']] },
    gen:  { n: '艮', sym: '☶', wx: '土', nei: [['丙', '辰'], ['丙', '午'], ['丙', '申']], wai: [['丙', '戌'], ['丙', '子'], ['丙', '寅']] },
    kun:  { n: '坤', sym: '☷', wx: '土', nei: [['乙', '未'], ['乙', '巳'], ['乙', '卯']], wai: [['癸', '丑'], ['癸', '亥'], ['癸', '酉']] }
  };

  /* 三爻阴阳，自下而上：1 阳、0 阴 */
  ZG.TRI_BITS = {
    qian: [1, 1, 1], dui: [1, 1, 0], li: [1, 0, 1], zhen: [1, 0, 0],
    xun: [0, 1, 1], kan: [0, 1, 0], gen: [0, 0, 1], kun: [0, 0, 0]
  };

  /* 八宫次序（京房）：[卦名, 上卦, 下卦] */
  var GONG = [
    { key: 'qian', name: '乾', wx: '金', list: [
      ['乾为天', 'qian', 'qian'], ['天风姤', 'qian', 'xun'], ['天山遁', 'qian', 'gen'], ['天地否', 'qian', 'kun'],
      ['风地观', 'xun', 'kun'], ['山地剥', 'gen', 'kun'], ['火地晋', 'li', 'kun'], ['火天大有', 'li', 'qian']] },
    { key: 'kan', name: '坎', wx: '水', list: [
      ['坎为水', 'kan', 'kan'], ['水泽节', 'kan', 'dui'], ['水雷屯', 'kan', 'zhen'], ['水火既济', 'kan', 'li'],
      ['泽火革', 'dui', 'li'], ['雷火丰', 'zhen', 'li'], ['地火明夷', 'kun', 'li'], ['地水师', 'kun', 'kan']] },
    { key: 'gen', name: '艮', wx: '土', list: [
      ['艮为山', 'gen', 'gen'], ['山火贲', 'gen', 'li'], ['山天大畜', 'gen', 'qian'], ['山泽损', 'gen', 'dui'],
      ['火泽睽', 'li', 'dui'], ['天泽履', 'qian', 'dui'], ['风泽中孚', 'xun', 'dui'], ['风山渐', 'xun', 'gen']] },
    { key: 'zhen', name: '震', wx: '木', list: [
      ['震为雷', 'zhen', 'zhen'], ['雷地豫', 'zhen', 'kun'], ['雷水解', 'zhen', 'kan'], ['雷风恒', 'zhen', 'xun'],
      ['地风升', 'kun', 'xun'], ['水风井', 'kan', 'xun'], ['泽风大过', 'dui', 'xun'], ['泽雷随', 'dui', 'zhen']] },
    { key: 'xun', name: '巽', wx: '木', list: [
      ['巽为风', 'xun', 'xun'], ['风天小畜', 'xun', 'qian'], ['风火家人', 'xun', 'li'], ['风雷益', 'xun', 'zhen'],
      ['天雷无妄', 'qian', 'zhen'], ['火雷噬嗑', 'li', 'zhen'], ['山雷颐', 'gen', 'zhen'], ['山风蛊', 'gen', 'xun']] },
    { key: 'li', name: '离', wx: '火', list: [
      ['离为火', 'li', 'li'], ['火山旅', 'li', 'gen'], ['火风鼎', 'li', 'xun'], ['火水未济', 'li', 'kan'],
      ['山水蒙', 'gen', 'kan'], ['风水涣', 'xun', 'kan'], ['天水讼', 'qian', 'kan'], ['天火同人', 'qian', 'li']] },
    { key: 'kun', name: '坤', wx: '土', list: [
      ['坤为地', 'kun', 'kun'], ['地雷复', 'kun', 'zhen'], ['地泽临', 'kun', 'dui'], ['地天泰', 'kun', 'qian'],
      ['雷天大壮', 'zhen', 'qian'], ['泽天夬', 'dui', 'qian'], ['水天需', 'kan', 'qian'], ['水地比', 'kan', 'kun']] },
    { key: 'dui', name: '兑', wx: '金', list: [
      ['兑为泽', 'dui', 'dui'], ['泽水困', 'dui', 'kan'], ['泽地萃', 'dui', 'kun'], ['泽山咸', 'dui', 'gen'],
      ['水山蹇', 'kan', 'gen'], ['地山谦', 'kun', 'gen'], ['雷山小过', 'zhen', 'gen'], ['雷泽归妹', 'zhen', 'dui']] }
  ];

  /* 世爻位置：本宫纯卦六爻、一世至五世各依位、游魂四世、归魂三世 */
  var SHI = [6, 1, 2, 3, 4, 5, 4, 3];

  var LIU_CHONG = { '乾为天': 1, '兑为泽': 1, '离为火': 1, '震为雷': 1, '巽为风': 1, '坎为水': 1, '艮为山': 1, '坤为地': 1, '天雷无妄': 1, '雷天大壮': 1 };
  var LIU_HE = { '天地否': 1, '地天泰': 1, '雷地豫': 1, '地雷复': 1, '火山旅': 1, '水泽节': 1, '山火贲': 1, '泽水困': 1 };

  ZG.HEX = [];
  GONG.forEach(function (g) {
    g.list.forEach(function (item, i) {
      var up = item[1], lo = item[2];
      var lines = ZG.TRI_BITS[lo].concat(ZG.TRI_BITS[up]);
      var shi = SHI[i];
      var ying = shi <= 3 ? shi + 3 : shi - 3;
      ZG.HEX.push({
        no: ZG.HEX.length + 1,
        name: item[0],
        up: up, lo: lo,
        gongKey: g.key, gongName: g.name, gongWx: g.wx,
        shiNo: i,                       // 宫内第几卦：0 纯卦、1-5 一至五世、6 游魂、7 归魂
        shi: shi, ying: ying,
        lines: lines,                    // 自下而上 6 位，1 阳 0 阴
        chong: !!LIU_CHONG[item[0]],
        he: !!LIU_HE[item[0]]
      });
    });
  });

  /* 由六位阴阳找卦（自下而上） */
  ZG.hexByLines = function (lines) {
    for (var i = 0; i < ZG.HEX.length; i++) {
      var h = ZG.HEX[i], ok = true;
      for (var k = 0; k < 6; k++) { if (h.lines[k] !== (lines[k] ? 1 : 0)) { ok = false; break; } }
      if (ok) { return h; }
    }
    return null;
  };

  /* 某一爻的干支：下卦取内三爻，上卦取外三爻 */
  ZG.ganzhiOfLine = function (hex, idx) {      // idx 0..5
    var tri = idx < 3 ? ZG.TRI[hex.lo] : ZG.TRI[hex.up];
    var pair = idx < 3 ? tri.nei[idx] : tri.wai[idx - 3];
    return { gan: pair[0], zhi: pair[1] };
  };
})();
