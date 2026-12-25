/* 推演：时间窗口（应期）、方位、互动关系、化解
 * 依《卜筮正宗》取用与应期：旺衰定轻重，值日、冲、合、填实、出空、冲开墓库定日子。
 * 只把卦里真的有的那一层说出来，卦里没有就直说没有。
 */
(function () {
  var ZG = window.ZG = window.ZG || {};

  var SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  var KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  function whoSheng(w) { for (var k in SHENG) { if (SHENG[k] === w) { return k; } } return ''; }
  function whoKe(w) { for (var k in KE) { if (KE[k] === w) { return k; } } return ''; }

  /* 地支方位：以正北为零度，顺时针 */
  var DIR = {
    子: [0, '正北'], 丑: [30, '东北偏北'], 寅: [60, '东北偏东'], 卯: [90, '正东'],
    辰: [120, '东南偏东'], 巳: [150, '东南偏南'], 午: [180, '正南'], 未: [210, '西南偏南'],
    申: [240, '西南偏西'], 酉: [270, '正西'], 戌: [300, '西北偏西'], 亥: [330, '西北偏北']
  };
  var WX_DIR = { 水: '正北', 木: '正东', 火: '正南', 土: '居中', 金: '正西' };
  var WX_IMAGE = {
    水: '流动、沟通、夜里这类的事，黑色、水边也算',
    木: '生发、文书、竹木这类的事，青色、绿植也算',
    火: '摆到明面、宣传、照明这类的事，红色也算',
    土: '稳住、田土、仓储这类的事，黄色、方正的器物也算',
    金: '决断、金属、器械这类的事，白色也算'
  };
  var GUI_DIR = {
    qian: '西北', kan: '正北', gen: '东北', zhen: '正东',
    xun: '东南', li: '正南', kun: '西南', dui: '正西'
  };
  var LQ_PERSON = {
    父母: '长辈、上级、房东、单位或文书这条线',
    兄弟: '同辈、伙伴、同行或竞争者',
    子孙: '晚辈、下属、手艺与技术、医药与帮手',
    妻财: '钱与货，也常指女方或客户',
    官鬼: '管着你的人、官方与手续，也指压力和病'
  };
  var WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

  function lqOfWx(gong, wx) {
    if (gong === wx) { return '兄弟'; }
    if (SHENG[wx] === gong) { return '父母'; }
    if (SHENG[gong] === wx) { return '子孙'; }
    if (KE[wx] === gong) { return '官鬼'; }
    if (KE[gong] === wx) { return '妻财'; }
    return '';
  }

  function jdnToYMD(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4);
    var m = Math.floor((5 * e + 2) / 153);
    return {
      y: 100 * b + d - 4800 + Math.floor(m / 10),
      m: m + 3 - 12 * Math.floor(m / 10),
      d: e - Math.floor((153 * m + 2) / 5) + 1
    };
  }
  function fmtDate(j) {
    var o = jdnToYMD(j);
    return o.y + '-' + (o.m < 10 ? '0' : '') + o.m + '-' + (o.d < 10 ? '0' : '') + o.d;
  }
  function weekOf(j) { return WEEK[(j % 7 + 7) % 7]; }

  /* 月建对应公历月：寅二月起 */
  var YUE_MONTH = { 寅: 2, 卯: 3, 辰: 4, 巳: 5, 午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11, 子: 12, 丑: 1 };
  /* 单说「几月」会差半个月（寅月其实从 2 月 4 日到 3 月 5 日），这里给出所在区间 */
  var YUE_RANGE = {
    寅: '2月4日—3月5日', 卯: '3月6日—4月4日', 辰: '4月5日—5月5日', 巳: '5月6日—6月5日',
    午: '6月6日—7月6日', 未: '7月7日—8月7日', 申: '8月8日—9月7日', 酉: '9月8日—10月7日',
    戌: '10月8日—11月6日', 亥: '11月7日—12月6日', 子: '12月7日—1月5日', 丑: '1月6日—2月3日'
  };

  /* 一个爻的处境的几个开关，统一在这里读，免得各处口径不一 */
  function readYong(plan) {
    var a = plan.analysis, y = a.yong;
    var o = {
      kind: y.kind, lq: a.yongLq, zhi: '', wx: '', kong: false, po: false,
      moving: false, fu: false, hostZhi: '', hostShi: false, bian: '', bianKong: false,
      jin: false, tui: false, mu: '', line: null
    };
    if (y.kind === 'line') {
      var l = y.line;
      o.line = l; o.zhi = l.zhi; o.wx = l.wx; o.kong = l.kong; o.po = l.po; o.moving = l.moving;
      o.shi = !!l.shi; o.ying = !!l.ying;
      if (l.bian) { o.bian = l.bian.zhi; o.bianKong = l.bian.kong; }
    } else if (y.kind === 'fu') {
      o.fu = true; o.zhi = y.item.zhi; o.wx = y.item.wx; o.hostZhi = y.host.zhi;
      o.hostShi = !!(y.host && y.host.shi);
      o.kong = plan.kong.indexOf(o.zhi) >= 0;
      o.po = ZG.chongOf(o.zhi) === plan.yueZhi;
    }
    if (o.bian) {
      o.jin = ZG.jinOf(o.zhi) === o.bian;
      o.tui = ZG.tuiOf(o.zhi) === o.bian;
    }
    o.mu = ZG.muOf(o.wx);
    o.yuanWx = whoSheng(o.wx);
    o.jiWx = whoKe(o.wx);
    o.zhongWx = SHENG[o.wx];      /* 用神所生：克忌神的那一路 */
    return o;
  }

  /* 卦里哪个爻是某一路五行：优先动爻，其次旺的、不空的 */
  function findLineByWx(plan, wx) {
    var hit = null, best = -99;
    plan.lines.forEach(function (l) {
      if (l.wx !== wx) { return; }
      var s = 0;
      if (l.moving) { s += 3; }
      if (l.shi) { s += 2; }
      if (l.kong || l.po) { s -= 3; }
      if (s > best) { best = s; hit = l; }
    });
    return hit;
  }

  ZG.trackBuild = function (plan, opt) {
    opt = opt || {};
    var span = opt.span || 30;
    var a = plan.analysis, st = a.st, h = plan.primary;
    var isDisease = plan.catKey === 'he' && a.yongLq === '官鬼';
    var y = readYong(plan);
    var shi = null, ying = null;
    plan.lines.forEach(function (l) { if (l.shi) { shi = l; } if (l.ying) { ying = l; } });

    var out = { isDisease: isDisease, yong: y, span: span, windows: [], chuKong: null, chuYue: null, months: [], dir: null, rel: [], fix: null, warn: [] };

    /* ---------------- 一、时间窗口 ---------------- */
    if (y.kind === 'none') {
      out.warn.push('这一卦里找不到用神，应期无从落。先按断语里的世应和卦体看，别急着定日子。');
    } else {
      var startJdn = ZG.jdn(plan.date.y, plan.date.m, plan.date.d);
      var startIdx = plan.dayIdx;
      var heZ = ZG.heOf(y.zhi);
      var rest = 10 - (startIdx % 10);
      var fillDays = 0;
      if (y.kong && y.zhi) {
        var zhiIdx = ZG.ZHI.indexOf(y.zhi);
        fillDays = (zhiIdx - (startIdx % 12) + 12) % 12;
        if (fillDays === 0) { fillDays = 12; }
      }
      var kongFilled = false, poFilled = false;
      var list = [];
      var avoid = [];

      for (var k = 1; k <= span; k++) {
        var idx = (startIdx + k) % 60;
        var z = ZG.ZHI[idx % 12], w = ZG.ZHI_WX[z];
        var beforeChu = y.kong && k < rest;
        var pos = 0, neg = 0, hit = [];
        var add = function (n, t) {
          hit.push({ n: n, t: t });
          if (n > 0) { if (n > pos) { pos = n; } } else if (n < neg) { neg = n; }
        };

        if (y.kong) {
          if (z === y.zhi) {
            if (beforeChu) { add(20, '空支当值：本旬尚未出空，仍按空看'); }
            else if (!kongFilled) { add(110, '填实：出空后再逢空支值日，把空着的这一位补上'); kongFilled = true; }
            else { add(85, '值日：出空后再逢空支，按值日看'); }
          } else if (z === ZG.chongOf(y.zhi)) {
            add(beforeChu ? 85 : 60, beforeChu ? '冲空：本旬内先把虚位撞开' : '冲动：出空后被冲，静里起变');
          } else if (z === heZ) {
            add(beforeChu ? 30 : 50, beforeChu ? '合空：被牵住，只算半个松动' : '合起：出空后被合动');
          }
        } else {
          if (z === y.zhi) { add(90, '值日：用神当值'); }
          if (z === ZG.chongOf(y.zhi)) { add(60, '冲动：静里起变'); }
          if (z === heZ) { add(50, '合起：被人牵动'); }
        }
        if (y.po) {
          if (z === y.zhi && !(y.kong && !kongFilled)) {
            add(poFilled ? 70 : 100, poFilled ? '值日：月破仍在，只作暂时补起' : '补破：月破逢值，把破处暂时补齐');
            poFilled = true;
          }
          if (z === heZ && !(y.kong && beforeChu)) {
            add(55, y.kong ? '出空后合破：破处逢合，能缓一口气' : '合破：破处逢合，能缓一口气');
          }
        }
        if (y.fu) {
          if (z === y.zhi) { add(80, '伏神值日：压在下面的东西露头'); }
          if (y.hostZhi && z === ZG.chongOf(y.hostZhi)) { add(70, '冲开飞神：上面压着的那一位被撞开'); }
        }
        if (y.mu && y.mu !== y.zhi && (y.bian === y.mu)) {
          if (z === ZG.chongOf(y.mu)) { add(65, '冲开墓库：收进去的力气放出来'); }
        }
        if (y.bian && (y.jin || y.tui)) {
          if (z === y.bian) { add(70, y.jin ? '变爻当值：进到这一步' : '变爻当值：退到这一步'); }
        }
        if (y.jiWx && w === y.jiWx) { add(-45, '忌神当值：这天别硬来'); }
        if (y.zhongWx && w === y.zhongWx) { add(40, '制住忌神：阻力这天松一点'); }
        if (shi) {
          if (z === ZG.chongOf(shi.zhi)) { add(45, '世爻被冲：你自己这边心气会动'); }
          else if (z === shi.zhi) { add(35, '世爻当值：你自己这边得力'); }
        }

        if (pos > 0 || neg < 0) {
          var rec = {
            jdn: startJdn + k, k: k, zhi: z, gz: ZG.ganzhiName(idx),
            date: fmtDate(startJdn + k), week: weekOf(startJdn + k),
            pos: pos, neg: neg, hit: hit
          };
          if (pos > 0) { list.push(rec); } else { avoid.push(rec); }
        }
      }

      var netOf = function (r) { return r.pos + (r.neg || 0); };
      list.sort(function (p, q) { return (netOf(q) - netOf(p)) || (p.k - q.k); });
      var top = list[0] || null;
      if (top) { top.main = true; }
      list = list.slice(0, 6);
      list.sort(function (p, q) { return p.k - q.k; });
      var earliest = list[0] || null;
      if (earliest) { earliest.first = true; }
      out.windows = list;
      out.mainWindow = top;
      out.avoid = avoid.sort(function (p, q) { return p.k - q.k; }).slice(0, 3);

      /* 出空：本旬走完，下一旬首日起，空亡解除；填实是空支本身值日 */
      var ck = startJdn + rest;
      out.chuKong = {
        date: fmtDate(ck), week: weekOf(ck), gz: ZG.ganzhiName((startIdx + rest) % 60),
        days: rest, kong: plan.kong.join('、')
      };
      if (y.kong && y.zhi && fillDays) {
        var fk = startJdn + fillDays;
        out.fill = {
          zhi: y.zhi, date: fmtDate(fk), week: weekOf(fk),
          gz: ZG.ganzhiName((startIdx + fillDays) % 60), days: fillDays
        };
      }

      /* 出月：交下一个节，月建一换，月破就过去了 */
      for (var m2 = 1; m2 <= 40; m2++) {
        var jj = startJdn + m2;
        var midx = ((jj + 49) % 60 + 60) % 60;
        var mm = jdnToYMD(jj);
        if (ZG.monthZhi(mm.y, mm.m, mm.d) !== ZG.monthZhi(plan.date.y, plan.date.m, plan.date.d)) {
          out.chuYue = { date: fmtDate(jj), week: weekOf(jj), gz: ZG.ganzhiName(midx), days: m2, to: ZG.monthZhi(mm.y, mm.m, mm.d) };
          break;
        }
      }

      /* 长远的事，同样的地支换成月看 */
      var seen = {};
      list.slice(0, 3).forEach(function (r) {
        if (seen[r.zhi]) { return; }
        seen[r.zhi] = 1;
        var mo = YUE_MONTH[r.zhi];
        var yr = plan.date.y + (mo > plan.date.m ? 0 : 1);
        out.months.push({
          zhi: r.zhi, month: mo, year: yr, gz: r.gz, why: r.hit[0].t,
          label: r.zhi + '月（约 ' + (YUE_RANGE[r.zhi] || mo + '月') + '）'
        });
      });
      /* 一个月以内不算「远期」，去掉，按时间先后排 */
      out.months = out.months.filter(function (m) {
        return (m.year * 12 + m.month) - (plan.date.y * 12 + plan.date.m) >= 2;
      }).sort(function (p, q) {
        return (p.year * 12 + p.month) - (q.year * 12 + q.month);
      }).slice(0, 3);
    }

    /* ---------------- 二、方位 ---------------- */
    out.dir = (function () {
      if (!y.zhi) { return null; }
      var good = DIR[y.zhi] || [0, WX_DIR[y.wx]];
      var yuan = findLineByWx(plan, y.yuanWx);
      var ji = findLineByWx(plan, y.jiWx);
      return {
        good: { zhi: y.zhi, txt: good[1], deg: good[0] },
        help: yuan ? { zhi: yuan.zhi, txt: (DIR[yuan.zhi] || ['', WX_DIR[yuan.wx]])[1], wx: yuan.wx }
          : { zhi: '', txt: WX_DIR[y.yuanWx], wx: y.yuanWx, noLine: true },
        bad: ji ? { zhi: ji.zhi, txt: (DIR[ji.zhi] || ['', WX_DIR[ji.wx]])[1], wx: ji.wx }
          : { zhi: '', txt: WX_DIR[y.jiWx], wx: y.jiWx, noLine: true },
        near: (y.line && y.line.pos < 3) || y.fu,
        gua: GUI_DIR[h.lo] + '（内卦，近处）/' + GUI_DIR[h.up] + '（外卦，外面）'
      };
    })();

    /* ---------------- 三、互动关系 ---------------- */
    (function () {
      var yongOnShi = y.kind === 'line' && y.shi;
      var yongFuOnShi = y.kind === 'fu' && y.hostShi;
      if (y.zhi && shi && (yongOnShi || yongFuOnShi)) {
        var t4 = yongOnShi
          ? (isDisease
            ? '病爻临世，也可直接理解为病爻就是世爻：病象与自身状态直接相连，重点在规范就医、检查和作息管理。'
            : '用神临世，也可直接理解为用神就是世爻：这件事的关键在你自己身上，不必先等对方行动。')
          : (isDisease
            ? '病爻伏于世爻之下：病象藏在自身状态里，表面可能不明显，需要结合正规检查与复诊观察。'
            : '用神伏于世爻之下：事情的关键藏在你自己这边，要等飞神被冲或用神透出，才更容易显现。');
        out.rel.push({ t: '用神与你', p: t4 + '（' + y.zhi + y.wx + ' 对 ' + shi.zhi + shi.wx + '）' });
      } else if (y.zhi && shi) {
        var t4;
        if (isDisease) {
          if (ZG.sheng(y.wx, shi.wx)) { t4 = '病爻生世：传统上提示病象容易落到自身，需要留意身体信号并及时检查。'; }
          else if (ZG.sheng(shi.wx, y.wx)) { t4 = '世生病爻：自身状态可能影响病象，重点是规律作息、规范用药和复查。'; }
          else if (ZG.ke(y.wx, shi.wx)) { t4 = '病爻克世：病象对自身的压迫感较明显，不宜拖延或硬扛。'; }
          else if (ZG.ke(shi.wx, y.wx)) { t4 = '世克病爻：自身调理、就医和生活方式调整有制约病象的余地。'; }
          else { t4 = '病爻与世同气：身体状态与病象相互影响，重点是规范治疗，不凭卦象判断轻重。'; }
        } else if (ZG.sheng(y.wx, shi.wx)) { t4 = '用神生世：这件事本身是往你这边送力的，顺。'; }
        else if (ZG.sheng(shi.wx, y.wx)) { t4 = '世生用神：是你在往这件事上使劲，出力多、见效慢。'; }
        else if (ZG.ke(y.wx, shi.wx)) { t4 = '用神克世：这件事反过来压你，硬接会吃力。'; }
        else if (ZG.ke(shi.wx, y.wx)) { t4 = '世克用神：你压得住它，主动权在你，但要自己动手去取。'; }
        else { t4 = '用神与世同气：彼此分量相当，靠得住也靠你自己。'; }
        out.rel.push({ t: '用神与你', p: t4 + '（' + y.zhi + y.wx + ' 对 ' + shi.zhi + shi.wx + '）' });
      }
      if (shi && ying) {
        var t5;
        if (ZG.sheng(ying.wx, shi.wx)) { t5 = '应生世：对方来就你。'; }
        else if (ZG.sheng(shi.wx, ying.wx)) { t5 = '世生应：你在往对方身上使劲。'; }
        else if (ZG.ke(shi.wx, ying.wx)) { t5 = '世克应：你压得住局面。'; }
        else if (ZG.ke(ying.wx, shi.wx)) { t5 = '应克世：对方看似压着你。'; }
        else { t5 = '世应同气：谁也不压谁。'; }
        if (ying.kong) { t5 += '但应爻旬空，这层关系容易暂时悬空，要等出空、填实后再看是否落实。'; }
        if (ying.po) { t5 += '应爻月破，当前根基不稳，难以形成持续压制。'; }
        if (ying.dayChong) {
          var yingWs = ZG.wangShuai(plan.yueZhi, ying.zhi);
          t5 += (yingWs === '旺' || yingWs === '相')
            ? '应爻旺相而被日辰冲，属于暗动，可能有突发变化。'
            : '应爻被日辰冲而无力，属于日破，难以形成实质压力。';
        }
        out.rel.push({ t: '你与对方', p: t5 });
      }
      var mate = plan.lines.filter(function (l) { return l.moving && !(y.line && l.pos === y.line.pos); });
      if (mate.length) {
        out.rel.push({
          t: '动的那几爻是谁',
          p: mate.map(function (l) {
            var role = LQ_PERSON[l.lq] || l.lq;
            var rel = isDisease
              ? (ZG.sheng(l.wx, y.wx) ? '生扶病爻，病气可能得到助力，需要留意症状变化'
                : ZG.ke(l.wx, y.wx) ? '克制病爻，多对应医药、调理或外部制约力量'
                  : ZG.sheng(y.wx, l.wx) ? '病爻生它，病气可能有所外泄或分散，仍要以复查为准'
                    : ZG.ke(y.wx, l.wx) ? '病爻克它，传统上表示病象受到某种牵制'
                      : '与病爻同气，病气的延续或反复之象较重')
              : (ZG.sheng(l.wx, y.wx) ? '生用神，是帮手' : ZG.ke(l.wx, y.wx) ? '克用神，是阻力'
                : ZG.sheng(y.wx, l.wx) ? '被用神生，是要你分神去顾的一头' : ZG.ke(y.wx, l.wx) ? '被用神克，是你能压住的资源' : '与用神同气，算同路');
            return l.posName + '（' + l.lq + l.zhi + '）' + role + '，' + rel;
          }).join('；') + '。'
        });
      } else {
        out.rel.push({ t: '动的那几爻是谁', p: '六爻安静，没有谁在推也没有谁在拦，主动权在你自己这边，靠时机不靠人。' });
      }
      if (y.line && y.line.shen) {
        var gloss = ZG.LS_GLOSS[y.line.shen] || '';
        out.rel.push({ t: '这件事的性质', p: '用神临' + y.line.shen + '：' + gloss + '。' });
      }
    })();

    /* ---------------- 四、化解（只在偏凶时给） ---------------- */
    var bad = (a.level === 'bad' || a.level === 'leanBad');
    if (isDisease) {
      if (bad) {
        var diseaseFix = [
          '就医优先：尽快到正规医疗机构检查、复诊或调整治疗方案，不要因卦象、日子或方位延误诊疗；出现剧烈疼痛、呼吸困难、意识异常、出血等紧急信号时立即急诊。',
          '把病史、症状变化、用药和检查结果整理清楚，就诊时交给医生；不要自行停药、加量、换药或用偏方替代规范治疗。'
        ];
        if (out.mainWindow) {
          diseaseFix.push('时间参考：' + out.mainWindow.date + '（' + out.mainWindow.gz + '，' + out.mainWindow.week +
            '）前后可留意症状是否变化、是否适合安排复诊；这不是痊愈日期，也不能替代医嘱。');
        }
        if (out.dir) {
          diseaseFix.push('方位象征：方位仅作传统象征，不代表就医方向或治疗效果；优先选择有对应专科能力的正规医院，不必按方位择医。');
        }
        diseaseFix.push('医药与帮手：传统上子孙为医药、调理之象，现实中可请医生、药师或家属协助核对方案、陪伴就诊和记录症状。');
        diseaseFix.push('守身：规律作息、清淡饮食、避免过度劳累和情绪剧烈波动；若症状加重或持续不缓解，不要继续观察等待。');
        out.fix = diseaseFix;
      } else if (a.level === 'good' || a.level === 'lean') {
        out.fix = ['卦象偏向病气减弱或受制约，但不能据此判断痊愈。继续按医嘱治疗、复查和记录症状，不要自行停药。'];
      } else {
        out.fix = ['卦象平稳不等于没有病情。保持规范诊疗和规律作息；若症状持续、加重或出现危险信号，应及时就医。'];
      }
    } else if (bad) {
      var fix = [];
      if (out.avoid && out.avoid.length) {
        fix.push('避时：' + out.avoid.slice(0, 2).map(function (r) { return r.date + '（' + r.gz + '）'; }).join('、') +
          ' 这几天忌神当值，别在这几天里拍板、签字、动手。');
      }
      if (out.mainWindow) {
        fix.push('就时：等' + out.mainWindow.date + '（' + out.mainWindow.gz + '，' + out.mainWindow.week + '）前后再推，' +
          '这一处是卦里力道最足的一格。');
      }
      fix.push('避方：少往' + out.dir.bad.txt + '去谈、去找人；要动就往' + out.dir.good.txt + '，那是用神所在的一边。');
      fix.push('借力：原神是' + y.yuanWx + '，落在' + (LQ_PERSON[lqOfWx(h.gongWx, y.yuanWx)] || '能生它的那一路') +
        '。这一卦的力不在你一个人身上，找这条线上的人替你说一句话，比你自己硬顶有用。');
      if (y.jiWx) {
        fix.push('通关：' + y.jiWx + '克' + y.wx + '，中间隔着' + y.yuanWx + '——' + (WX_IMAGE[y.yuanWx] || '') +
          '。把这一层补上，克就变成生。（这是传统象征的说法，落到现实就是先补上缺的那一环，别正面硬碰。）');
      }
      fix.push('守：卦里力气不在你这边的时候，最省的做法是不动——不加码、不催、不赌一口气；把已经到手的东西先收稳。');
      out.fix = fix;
    } else if (a.level === 'good' || a.level === 'lean') {
      out.fix = ['这一卦算不上凶，不必化解。真正要防的是把「顺」当成「一定」：' +
        (out.mainWindow ? '按窗口来，' + out.mainWindow.date + '前后才是它松动的时候。' : '等日月扶它的时候再动。')];
    } else {
      out.fix = ['不吉不凶，谈不上化解。守成、看清、别加码，就是这一卦的用法。'];
    }

    /* 口径上的提醒 */
    out.warn.push('月建按固定节气日近似，交节前后一日请以当年实际节气为准。');
    if (plan.date.h === 23) {
      out.warn.push('这一卦是 23 点后起的，日辰按当日算；若按晚子时例，日辰应进到次日，旬空也随之变。');
    }
    if (y.kong) {
      out.warn.push(isDisease
        ? '病爻旬空，传统上可理解为病象暂时不显；出空（' + out.chuKong.date + '，' + out.chuKong.gz +
          '，' + out.chuKong.week + '，' + out.chuKong.days + ' 天后）只作观察参考，不是痊愈日期。'
        : '用神旬空，空里的日子不作数，出空（' + out.chuKong.date + '，' + out.chuKong.gz +
          '，' + out.chuKong.week + '，' + out.chuKong.days + ' 天后）后才谈落实。');
    } else {
      var kongLines = plan.lines.filter(function (l) { return l.kong; });
      if (kongLines.length && out.chuKong) {
        out.warn.push('卦里空着的是' + kongLines.map(function (l) { return l.posName + '（' + l.lq + l.zhi + '）'; }).join('、') +
          '：空的时候不发力，出空（' + out.chuKong.date + '，' + out.chuKong.gz + '，' + out.chuKong.week +
          '，' + out.chuKong.days + ' 天后）之后才作数。');
      }
    }
    if (y.po) {
      out.warn.push(isDisease
        ? '病爻月破，传统上表示病气受削弱或暂时不稳，仍需正规复诊确认，不能据此判断已经痊愈。'
        : '用神月破，破的这一个月里它最虚，出了这个月才见真章。');
    }

    return out;
  };
})();
