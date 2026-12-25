/* 纳甲六爻引擎：摇卦、装卦、取用神、断卦
 * 装卦规矩依《卜筮正宗》：八宫定卦、纳甲定支、宫五行取六亲、世应为纲、日月为权、动变为机。
 */
(function () {
  var ZG = window.ZG = window.ZG || {};
  var POS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  ZG.POS = POS;

  ZG.VALUE_META = {
    9: { name: '老阳', moving: true, yin: false, mark: '○' },
    8: { name: '少阴', moving: false, yin: true, mark: '' },
    7: { name: '少阳', moving: false, yin: false, mark: '' },
    6: { name: '老阴', moving: true, yin: true, mark: '×' }
  };

  /* 一次掷三枚：一背两面为字？这里按三枚各一半，背为 1、字为 0 */
  ZG.toss = function () {
    var back = 0;
    for (var i = 0; i < 3; i++) { if (Math.random() < 0.5) { back++; } }
    var value = back === 3 ? 9 : back === 2 ? 8 : back === 1 ? 7 : 6;
    return { back: back, value: value };
  };

  /* ---------------- 起卦：把六个 6/7/8/9 装成一卦 ---------------- */
  ZG.build = function (opts) {
    var values = opts.values.slice(0);
    var catKey = opts.catKey || 'no';
    var d = opts.date;
    var meta = ZG.VALUE_META;

    var pLines = [], cLines = [], moving = [];
    values.forEach(function (v, i) {
      var m = meta[v];
      var yang = m.yin ? 0 : 1;
      pLines.push(yang);
      cLines.push(m.moving ? (yang ? 0 : 1) : yang);
      if (m.moving) { moving.push(i); }
    });

    var primary = ZG.hexByLines(pLines);
    var changed = ZG.hexByLines(cLines);

    /* 历法：月建、日辰、旬空、六神 */
    var dayIdx = ZG.dayIndex(d.y, d.m, d.d);
    var yueZhi = ZG.monthZhi(d.y, d.m, d.d);
    var hourZhi = ZG.ZHI[ZG.hourZhiIdx(d.h)];
    var hourGan = ZG.GAN[ZG.hourGanIdx(dayIdx % 10, ZG.hourZhiIdx(d.h))];
    var kong = ZG.xunKong(dayIdx);
    var ls = ZG.liuShenOf(dayIdx % 10);
    var dayZhi = ZG.ZHI[dayIdx % 12];

    var yueWx = ZG.ZHI_WX[yueZhi];

    /* 装本卦六爻 */
    var lines = [];
    for (var i = 0; i < 6; i++) {
      var gz = ZG.ganzhiOfLine(primary, i);
      var wx = ZG.ZHI_WX[gz.zhi];
      var isMoving = moving.indexOf(i) >= 0;
      var bgz = ZG.ganzhiOfLine(changed, i);
      lines.push({
        pos: i,
        posName: POS[i],
        yang: primary.lines[i] === 1,
        gan: gz.gan, zhi: gz.zhi, wx: wx,
        lq: ZG.liuQin(primary.gongWx, gz.zhi),
        shi: primary.shi === i + 1,
        ying: primary.ying === i + 1,
        moving: isMoving,
        shen: ls[i],
        kong: kong.indexOf(gz.zhi) >= 0,
        po: ZG.chongOf(gz.zhi) === yueZhi,
        dayChong: ZG.chongOf(gz.zhi) === dayZhi,
        bian: isMoving ? {
          gan: bgz.gan, zhi: bgz.zhi, wx: ZG.ZHI_WX[bgz.zhi],
          /* 变爻六亲仍以本卦之宫为准：六亲是整盘一套，换了宫就自相矛盾 */
          lq: ZG.liuQin(primary.gongWx, bgz.zhi),
          kong: kong.indexOf(bgz.zhi) >= 0
        } : null
      });
    }

    /* 伏神：本卦缺某一六亲，就取本宫纯卦同爻位的六亲补上 */
    var have = {};
    lines.forEach(function (l) { have[l.lq] = true; });
    var pure = null;
    for (var k = 0; k < ZG.HEX.length; k++) {
      if (ZG.HEX[k].gongKey === primary.gongKey && ZG.HEX[k].shiNo === 0) { pure = ZG.HEX[k]; break; }
    }
    var fu = {};       // idx -> [{lq, gan, zhi, wx}]
    ['父母', '兄弟', '子孙', '妻财', '官鬼'].forEach(function (lq) {
      if (have[lq]) { return; }
      for (var j = 0; j < 6; j++) {
        var g = ZG.ganzhiOfLine(pure, j);
        if (ZG.liuQin(pure.gongWx, g.zhi) === lq) {
          if (!fu[j]) { fu[j] = []; }
          fu[j].push({ lq: lq, gan: g.gan, zhi: g.zhi, wx: ZG.ZHI_WX[g.zhi] });
          break;
        }
      }
    });
    lines.forEach(function (l) { l.fu = fu[l.pos] || null; });

    var plan = {
      values: values,
      moving: moving,
      primary: primary,
      changed: changed,
      lines: lines,
      date: d,
      dayIdx: dayIdx,
      dayGZ: ZG.ganzhiName(dayIdx),
      dayZhi: dayZhi,
      yueZhi: yueZhi,
      yueWx: yueWx,
      yearGZ: ZG.ganzhiName(ZG.yearIndex(d.y, d.m, d.d)),
      hourGZ: hourGan + hourZhi,
      kong: kong,
      catKey: catKey,
      lateZi: d.h === 23          /* 23 点起卦：日辰按当日算，晚子时另有口径 */
    };
    plan.analysis = analyze(plan);
    return plan;
  };

  /* ---------------- 取用神 ---------------- */
  function pickYong(plan, lq) {
    var cat = ZG.catOf(plan.catKey);
    if (lq === '世') {
      return { kind: 'line', line: lineBy(plan, 'shi'), lq: '世' };
    }
    var cands = plan.lines.filter(function (l) { return l.lq === lq; });
    if (!cands.length) {
      /* 不上卦，看伏神 */
      for (var i = 0; i < plan.lines.length; i++) {
        var f = plan.lines[i].fu;
        if (f) {
          for (var j = 0; j < f.length; j++) {
            if (f[j].lq === lq) { return { kind: 'fu', host: plan.lines[i], item: f[j], lq: lq }; }
          }
        }
      }
      return { kind: 'none', lq: lq };
    }
    var best = cands[0], bestScore = -99;
    cands.forEach(function (l) {
      var s = 0;
      if (l.shi) { s += 1; }
      if (l.moving) { s += 2; }
      if (l.zhi === plan.dayZhi) { s += 2; }
      if (l.zhi === plan.yueZhi) { s += 2; }
      /* 用神两现：空、破的那一处不作主 */
      if (l.kong) { s -= 3; }
      if (l.po) { s -= 3; }
      if (s > bestScore) { bestScore = s; best = l; }
    });
    void cat;
    return { kind: 'line', line: best, lq: lq, multi: cands.length };
  }

  function lineBy(plan, which) {
    for (var i = 0; i < plan.lines.length; i++) {
      if (which === 'shi' && plan.lines[i].shi) { return plan.lines[i]; }
      if (which === 'ying' && plan.lines[i].ying) { return plan.lines[i]; }
    }
    return null;
  }

  /* 一个爻的处境：旺衰、日辰关系、动静、变爻吉凶 */
  function situation(plan, line) {
    if (!line) { return null; }
    var st = {
      line: line,
      ws: ZG.wangShuai(plan.yueZhi, line.zhi),
      daySame: line.zhi === plan.dayZhi,
      dayBi: line.zhi !== plan.dayZhi && ZG.ZHI_WX[plan.dayZhi] === line.wx,
      daySheng: ZG.sheng(ZG.ZHI_WX[plan.dayZhi], line.wx),
      dayKe: ZG.ke(ZG.ZHI_WX[plan.dayZhi], line.wx),
      dayLeak: ZG.sheng(line.wx, ZG.ZHI_WX[plan.dayZhi]),   /* 爻生日辰：泄气 */
      dayHao: ZG.ke(line.wx, ZG.ZHI_WX[plan.dayZhi]),       /* 爻克日辰：耗力 */
      dayChong: line.dayChong,
      kong: line.kong,
      po: line.po,
      moving: line.moving,
      help: 0, hurt: 0,
      helpers: [], hurters: []
    };
    /* 别的动爻对它的生克 */
    plan.lines.forEach(function (o) {
      if (!o.moving || o.pos === line.pos) { return; }
      if (ZG.sheng(o.wx, line.wx)) { st.help += 1; st.helpers.push(o); }
      if (ZG.ke(o.wx, line.wx)) { st.hurt += 1; st.hurters.push(o); }
      if (ZG.ke(line.wx, o.wx)) { st.drain = (st.drain || 0) + 1; st.drains = st.drains || []; st.drains.push(o); }
    });
    /* 动而化出什么 */
    if (line.moving && line.bian) {
      var b = line.bian;
      st.bian = {
        zhi: b.zhi, wx: b.wx, lq: b.lq,
        huiSheng: ZG.sheng(b.wx, line.wx),
        huiKe: ZG.ke(b.wx, line.wx),
        huiXie: ZG.sheng(line.wx, b.wx),
        jin: ZG.jinOf(line.zhi) === b.zhi,
        tui: ZG.tuiOf(line.zhi) === b.zhi,
        kong: b.kong,
        mu: ZG.muOf(line.wx) === b.zhi
      };
    }
    return st;
  }

  /* 发动来帮或来克的那一爻，自己若空、破、休囚，力气要打折——不点出来就会判过重 */
  function weakenNote(arr, plan) {
    var bad = arr.filter(function (o) {
      var w = ZG.wangShuai(plan.yueZhi, o.zhi);
      return o.kong || o.po || w === '休' || w === '囚' || w === '死';
    });
    if (!bad.length) { return ''; }
    return bad.map(function (o) {
      var w = ZG.wangShuai(plan.yueZhi, o.zhi), why = [];
      if (o.kong) { why.push('旬空'); }
      if (o.po) { why.push('月破'); }
      if (w === '休' || w === '囚' || w === '死') { why.push('在月建上「' + w + '」'); }
      return '只是这一爻自己' + why.join('、') + '，力气打折，别把这份帮或阻算得太满。';
    }).join('');
  }

  function scoreOf(st) {
    if (!st) { return 0; }
    var s = 0;
    s += { 旺: 2.5, 相: 1.5, 休: -0.5, 囚: -1.5, 死: -2.5 }[st.ws] || 0;
    if (st.daySame) { s += 1.5; }
    else if (st.dayBi) { s += 0.7; }
    else if (st.daySheng) { s += 1; }
    else if (st.dayLeak) { s -= 0.6; }
    else if (st.dayKe) { s -= 1.5; }
    else if (st.dayHao) { s -= 0.4; }
    if (st.dayChong) { s -= 1.2; }
    if (st.kong) { s -= 1; }
    if (st.po) { s -= 1.5; }
    /* 动本身不是吉凶，吉凶在所化，这里不加分 */
    if (st.bian) {
      if (st.bian.huiSheng) { s += 1.5; }
      if (st.bian.huiKe) { s -= 1.5; }
      if (st.bian.huiXie) { s -= 0.8; }
      if (st.bian.jin) { s += 1; }
      if (st.bian.tui) { s -= 1; }
      if (st.bian.kong) { s -= 0.8; }
      if (st.bian.mu) { s -= 0.5; }
    }
    s += Math.min(2, st.help * 0.8);
    s -= Math.min(2.4, st.hurt * 0.8);
    return Math.round(s * 10) / 10;
  }

  function dayRelationText(st, disease) {
    if (st.dayChong) {
      if (disease) {
        return st.ws === '旺' || st.ws === '相'
          ? '日辰冲病爻，旺而逢冲，病象容易被引动或反复，不能当成轻症。'
          : '日辰冲病爻，病气受到冲动，也可能出现突发变化，需以实际症状为准。';
      }
      return st.ws === '旺' || st.ws === '相'
        ? '日辰冲它，旺相逢冲是暗动，事情会自己起变化，是动不是破。'
        : '日辰冲它，又不得时令，是日破，这一处容易散。';
    }
    if (st.daySame) { return disease ? '与病爻同气，病象当天容易得势。' : '与它同气，当天最得力。'; }
    if (st.dayBi) { return disease ? '与病爻同属一路五行，病气有帮衬。' : '与它同一路五行，算是帮衬，算不得临日。'; }
    if (st.daySheng) { return disease ? '日辰生病爻，病象得到助长。' : '日辰生它，等于有人托着。'; }
    if (st.dayLeak) { return disease ? '病爻去生日辰，病气有所外泄，但不能据此判断已经痊愈。' : '它去生日辰，力气往外泄，办起来费神。'; }
    if (st.dayKe) { return disease ? '日辰克病爻，病气受到压制。' : '日辰克它，当天受压制，办起来发紧。'; }
    if (st.dayHao) { return disease ? '病爻去克日辰，病气有所耗损，但仍要观察。' : '它去克日辰，耗的是自己的劲，事情压得住但费手。'; }
    return '不生不克，平平。';
  }

  /* ---------------- 断卦：把卦况翻成人话 ---------------- */
  function analyze(plan) {
    var cat = ZG.catOf(plan.catKey);
    var items = [];
    var marks = [];

    var mainDef = cat.ys[0];
    var yong = pickYong(plan, mainDef.lq);
    var isDisease = plan.catKey === 'he' && mainDef.lq === '官鬼';
    var st = null, yzhi = '', ywx = '';

    if (yong.kind === 'line') {
      st = situation(plan, yong.line);
      yzhi = yong.line.zhi; ywx = yong.line.wx;
      marks.push('用神 · ' + (yong.line.shi ? '世爻（' + mainDef.lq + '）' : mainDef.lq));
    } else if (yong.kind === 'fu') {
      yzhi = yong.item.zhi; ywx = yong.item.wx;
      st = situation(plan, {
        pos: yong.host.pos, zhi: yong.item.zhi, wx: yong.item.wx,
        kong: plan.kong.indexOf(yong.item.zhi) >= 0,
        po: ZG.chongOf(yong.item.zhi) === plan.yueZhi,
        dayChong: ZG.chongOf(yong.item.zhi) === plan.dayZhi,
        moving: false, bian: null
      });
      st.host = yong.host;
      marks.push('用神伏藏 · ' + mainDef.lq);
    } else {
      marks.push('用神未现 · ' + mainDef.lq);
    }

    /* 一、取用 */
    var t1 = '问的什么，看哪一爻';
    var p1 = cat.says + ' ';
    if (yong.kind === 'line') {
      var yongLabel = yong.line.shi ? '世爻（' + yong.line.lq + '）' : yong.line.lq;
      p1 += yongLabel + '在' + yong.line.posName +
        '（' + yong.line.zhi + ywx + '），' +
        (yong.line.moving ? '这一爻自己发动' : '安静不动') + '。';
      if (yong.multi > 1) {
        var others = plan.lines.filter(function (l) {
          return l.lq === mainDef.lq && l.pos !== yong.line.pos;
        }).map(function (l) {
          var tag = (l.kong ? '旬空' : '') + (l.po ? '月破' : '');
          return l.posName + '（' + l.zhi + (tag ? '，' + tag : '') + '）';
        });
        p1 += '卦中' + mainDef.lq + '出现两处，这里取' + yong.line.posName + '那一处为主，另一处 ' +
          others.join('、') + ' 作对照' +
          (others.join('').indexOf('空') >= 0 || others.join('').indexOf('破') >= 0
            ? '——空、破的那一处不作主，只当旁证。' : '。');
      }
      var second = cat.ys[1];
      if (second) {
        var s2 = plan.lines.filter(function (l) { return l.lq === second.lq; });
        if (s2.length) {
          p1 += '兼看' + second.lq + '（' + second.role + '）：在' + s2[0].posName + '，' + s2[0].zhi + s2[0].wx +
            '，' + (s2[0].moving ? '发动' : '安静') + '，月建上「' + ZG.wangShuai(plan.yueZhi, s2[0].zhi) + '」' +
            (s2[0].kong ? '，且旬空' : '') + (s2[0].po ? '，且月破' : '') + '。';
          if (isDisease && second.lq === '子孙') {
            if (ZG.ke(s2[0].wx, ywx)) { p1 += '子孙克官鬼，医药、调理或身体恢复的力量能够制约病象。'; }
            else if (ZG.sheng(s2[0].wx, ywx)) { p1 += '子孙生官鬼，医药助力还没有直接制住病象，需要看具体检查和治疗方案。'; }
            else if (ZG.sheng(ywx, s2[0].wx)) { p1 += '病爻生子孙，病气向外耗泄，但不能单凭这一点判断已经痊愈。'; }
            else { p1 += '子孙与病爻不生不克，医药是否得力还要结合实际检查和复诊。'; }
          }
        } else {
          p1 += '兼看的' + second.lq + '（' + second.role + '）不上卦，这一头先作旁参。';
        }
      }
    } else if (yong.kind === 'fu') {
      p1 += mainDef.lq + '不上卦，伏在' + yong.host.posName + '（' + yong.host.zhi + yong.host.wx + '）之下——' +
        (isDisease ? '病象可能藏而不显，或症状、检查结果尚未完全显现，不能据此说没有问题。' : '所问的东西眼下不摆在明面上，得费些周折才见。');
    } else {
      p1 += '这一卦里找不到' + mainDef.lq + '，先按世应和整体卦象看。';
    }
    if (isDisease && yong.kind === 'none') {
      p1 += '官鬼不上卦，只表示卦中病象不明显，不能替代医学检查；若已有持续症状，仍应就医判断。';
    }
    items.push({ t: t1, p: p1 });

    /* 二、旺衰：日月是权 */
    var t2 = '现在的底气：月建与日辰';
    var p2 = '';
    if (st) {
      var wsTxt = ZG.WS_TEXT[st.ws] || '';
      p2 += '时下' + plan.yueZhi + '月，' + yzhi + ywx + '在月建上' + (st.ws === '旺' ? '当令' : '处于「' + st.ws + '」') +
        '——' + (isDisease ? '病爻的旺衰对应病气轻重，' : '') + wsTxt + '。';
      p2 += '日辰是' + plan.dayGZ + '：' + dayRelationText(st, isDisease);
      if (st.po) {
        p2 += isDisease
          ? '病爻又与月建相冲，成了「月破」，传统上表示病气受削弱或暂时不稳，但不能当作已经痊愈。'
          : '用神又与月建相冲，成了「月破」——这个月里它最虚，事情容易卡在这一处。';
      }
      if (st.kong) {
        p2 += isDisease
          ? '病爻落在旬空里（' + plan.kong.join('、') + '空），病象可能暂时不显或不明显；出空在' +
            ZG.chuKongText(plan.date.y, plan.date.m, plan.date.d) + '，仍要以实际症状和检查为准。'
          : '它落在旬空里（' + plan.kong.join('、') + '空），眼下是虚位，要等出空（' +
            ZG.chuKongText(plan.date.y, plan.date.m, plan.date.d) + '）才见落实。';
      }
    } else {
      p2 += '时下' + plan.yueZhi + '月、日辰' + plan.dayGZ + '，日月只作背景，主要看世应。';
    }
    if (yong.kind === 'fu' && st && st.host) {
      var host = st.host;
      var hv = ZG.sheng(host.wx, ywx) ? 'show' : ZG.ke(host.wx, ywx) ? 'kill'
        : ZG.sheng(ywx, host.wx) ? 'leak' : ZG.ke(ywx, host.wx) ? 'out' : 'flat';
      p2 += '压在它上面的是' + host.posName + '（' + host.lq + host.zhi + host.wx + '）：' +
        (hv === 'show' ? '这一位生它，伏神有源头，肯使劲就现得出来。'
          : hv === 'kill' ? '这一位克它，上头顶着一块石头，得等这段日子过去才见。'
            : hv === 'leak' ? '它去生上面这一位，力气先泄在上面，现得慢，得等飞神被冲开。'
              : hv === 'out' ? '它克得住上面这一位，只是暂时被压着，压不住太久。'
                : '这一位与它不生不克，只是挡着，时候到了自然出来。');
    }
    items.push({ t: t2, p: p2 });

    /* 三、动与变 */
    var t3 = '有没有在动，动了往哪走';
    var p3 = '';
    if (!plan.moving.length) {
      p3 = '六爻安静，没有一处发动：事情现在还是原样，没有明显的推力，也没有明显的阻拦。静卦宜守，等外面有动静再定。';
    } else {
      var names = plan.moving.map(function (i) { return POS[i]; }).join('、');
      var onlyOne = plan.moving.length === 1;
      p3 = onlyOne ? '这一卦只有' + names + '一处发动。' : '这一卦动的是' + names + '。';
      if (st && st.moving) {
        p3 += isDisease
          ? '病爻自己发动，病情或症状容易出现变化，需要按医生安排持续观察。'
          : '用神自己也动，说明这件事正在往前走，不是干等的事。';
      }
      if (st && st.bian) {
        var b = st.bian;
        p3 += '它化出' + b.zhi + b.wx + '（' + b.lq + '）：';
        if (b.huiSheng) { p3 += isDisease ? '回头生病爻，病气容易得到助长或迁延。' : '回头生它，越走越有靠，是好事。'; }
        else if (b.huiKe) { p3 += isDisease ? '回头克病爻，病气受到克制，是偏向有利的变化，但不能代替治疗。' : '回头克它，等于自己给自己添阻，往后走会反被拖住。'; }
        else if (b.huiXie) { p3 += isDisease ? '病爻去生这一位，病气有所外泄，仍需观察是否反复。' : '这一位由它生出去，力气往外泄，办起来费神。'; }
        else if (b.jin) { p3 += isDisease ? '同气顺进，病气有加重或延续的象。' : '同气顺进，是进神，势头往上。'; }
        else if (b.tui) { p3 += isDisease ? '同气倒退，病气有减退的象，但仍要复诊确认。' : '同气倒退，是退神，势头往下。'; }
        else if (b.kong) { p3 += isDisease ? '化出的这一位落空，变化可能不显，也不能据此判断病因。' : '化出来的这一位落空，事情容易说得多、落得少。'; }
        else if (b.mu) { p3 += isDisease ? '化入墓库，病气有被收住、暂时不显的象，也可能是拖延之象。' : '化入墓库，力量收进去了，宜缓不宜急。'; }
        else { p3 += '与它不生不克，只是换了个位置。'; }
      }
      if (st && st.hurt) {
        p3 += (onlyOne ? '这一爻' : '其中') + st.hurters.map(function (o) { return (onlyOne ? '' : o.posName) + '（' + o.lq + o.zhi + o.wx + '）'; }).join('、') +
          (isDisease ? '发动克病爻，多对应医药、调理或外部制约力量，是偏向有利的克制。' : '发动来克它，是明摆着的阻力。');
        p3 += weakenNote(st.hurters, plan);
      }
      if (st && st.help) {
        p3 += (onlyOne ? '这一爻' : '其中') + st.helpers.map(function (o) { return (onlyOne ? '' : o.posName) + '（' + o.lq + o.zhi + o.wx + '）'; }).join('、') +
          (isDisease ? '发动生扶病爻，病气容易得到助力，需要留意症状是否加重。' : '发动生它，是帮手。');
        p3 += weakenNote(st.helpers, plan);
      }
      if (st && st.drain) {
        p3 += st.drains.map(function (o) { return o.posName + '（' + o.lq + o.zhi + o.wx + '）'; }).join('、') +
          '发动，反倒是用神去克它——你得腾出手来管这一头，力气分散。';
      }
      /* 每一处动爻化出什么，说清楚走向 */
      var moved = plan.lines.filter(function (l) { return l.moving; });
      if (moved.length) {
        p3 += (moved.length === 1 ? '走向是：' : '各爻的走向：') + moved.map(function (l) {
          var t = l.posName + '（' + l.lq + l.zhi + '）化' + l.bian.zhi + l.bian.wx + '（' + l.bian.lq + '）';
          if (l.kong) { t += '，本身旬空，动起来也没多少力'; }
          if (ZG.jinOf(l.zhi) === l.bian.zhi) { t += '，化进神'; }
          else if (ZG.tuiOf(l.zhi) === l.bian.zhi) { t += '，化退神'; }
          else if (l.bian.kong) { t += '，化空'; }
          else if (ZG.sheng(l.bian.wx, l.wx)) { t += '，回头生'; }
          else if (ZG.ke(l.bian.wx, l.wx)) { t += '，回头克'; }
          else if (ZG.sheng(l.wx, l.bian.wx)) { t += '，泄气'; }
          return t;
        }).join('；') + '。';
        if (st && !st.help && !st.hurt && !st.drain) {
          p3 += '这几处动的与用神不生不克，多是旁枝上的变动，主线还得看用神自己。';
        }
      }
    }
    items.push({ t: t3, p: p3 });

    /* 四、世应：我与彼 */
    var t4 = '你与对方：世爻与应爻';
    var shi = lineBy(plan, 'shi'), ying = lineBy(plan, 'ying');
    var p4 = '世爻（代表你自己）在' + shi.posName + '，' + shi.zhi + shi.wx + '，' + shi.lq + '，' +
      (shi.moving ? '发动' : '安静') + '；应爻（代表对方或这件事）在' + ying.posName + '，' +
      ying.zhi + ying.wx + '，' + ying.lq + '，' + (ying.moving ? '发动' : '安静') + '。';
    if (ZG.sheng(ying.wx, shi.wx)) { p4 += '应生世：对方来就你，事情往你这边靠。'; }
    else if (ZG.sheng(shi.wx, ying.wx)) { p4 += '世生应：是你在往对方身上使劲，出力多，收成慢。'; }
    else if (ZG.ke(shi.wx, ying.wx)) { p4 += '世克应：你压得住局面，主动权在你手上。'; }
    else if (ZG.ke(ying.wx, shi.wx)) { p4 += '应克世：对方看似压着你，硬顶不划算。'; }
    else { p4 += '世应同气：彼此分量差不多，谁也不压谁。'; }
    /* 应爻空、破、日冲时，不能只按旺相的应爻下断语 */
    if (ying.kong) { p4 += '但应爻旬空，对方的态度、承诺或阻力眼下容易悬空，等出空、填实后再看是否落实。'; }
    if (ying.po) { p4 += '应爻月破，这一方当前根基不稳，难以形成持续压制。'; }
    if (ying.dayChong) {
      var yingDayWs = ZG.wangShuai(plan.yueZhi, ying.zhi);
      p4 += (yingDayWs === '旺' || yingDayWs === '相')
        ? '应爻旺相而被日辰冲，属于暗动，可能出现突发变化。'
        : '应爻被日辰冲而无力，属于日破，难以形成实质压力。';
    }
    /* 世爻自己受日月什么待遇：这一头最容易被漏掉 */
    if (shi.kong) { p4 += '世爻落旬空，你自己这边眼下也是虚的，不宜把未落实的事当成已经定局。'; }
    if (shi.po) { p4 += '世爻月破，这个月里你自己先受制，硬扛容易消耗。'; }
    if (shi.dayChong) {
      var shiDayWs = ZG.wangShuai(plan.yueZhi, shi.zhi);
      p4 += (shiDayWs === '旺' || shiDayWs === '相')
        ? '世爻旺相而被日辰冲，属于暗动，自己这一侧可能被突然推动。'
        : '世爻被日辰冲而无力，属于日破，容易心慌、犹豫或临时改主意。';
    }
    var yongOnShi = yong.kind === 'line' && yong.line.shi;
    if (yongOnShi) {
      p4 += isDisease
        ? '病爻临世：病象与自身状态直接相连，重点放在规律就医、检查和作息管理上。'
        : '用神临世：这件事的关键就在你自己身上，不必先等对方行动。';
    } else if (st) {
      if (isDisease) {
        if (ZG.sheng(ywx, shi.wx)) { p4 += '病爻生世：传统上认为病气容易落到自身，更要注意身体信号，及时检查。'; }
        else if (ZG.sheng(shi.wx, ywx)) { p4 += '世生病爻：自身状态可能在助长病象，作息、情绪和治疗依从性都要稳住。'; }
        else if (ZG.ke(ywx, shi.wx)) { p4 += '病爻克世：病象对自身的压迫感较明显，不要拖延或硬扛。'; }
        else if (ZG.ke(shi.wx, ywx)) { p4 += '世克病爻：自身调理、就医和生活方式调整有制约病象的余地。'; }
        else { p4 += '病爻与世同气：身体状态与病象相互影响，重点是规律治疗、避免过度焦虑。'; }
      } else if (ZG.sheng(ywx, shi.wx)) { p4 += '用神生世：这件事本身是往你这边送力的，顺。'; }
      else if (ZG.sheng(shi.wx, ywx)) { p4 += '世生用神：是你在往这件事上使劲，出力多、见效慢。'; }
      else if (ZG.ke(ywx, shi.wx)) { p4 += '用神克世：这件事反过来压你，硬接会吃力。'; }
      else if (ZG.ke(shi.wx, ywx)) { p4 += '世克用神：你压得住它，主动权在你，但要自己动手去取。'; }
      else { p4 += '用神与世同气：彼此分量相当，靠得住也靠你自己。'; }
    }
    items.push({ t: t4, p: p4 });

    /* 五、卦体与关键格局 */
    var t5 = '卦体上还要留意的几处';
    var p5 = [];
    if (plan.primary.chong) { p5.push('这是六冲卦：起得快、散得也快，宜早定，不宜久拖。'); }
    if (plan.primary.he) { p5.push('这是六合卦：容易黏在一起，谈得拢，也容易拖着不落地。'); }
    if (plan.primary.shiNo === 6) { p5.push('这是游魂卦：人心不定，事情容易反复，先把自己这一头稳住。'); }
    if (plan.primary.shiNo === 7) { p5.push('这是归魂卦：事情多回到原处，旧的关系与旧的做法还会再起作用。'); }
    if (yong.kind === 'fu') { p5.push(isDisease ? '病爻伏藏，病象可能不显或需要进一步检查，不能凭表面症状下结论。' : '用神伏藏，事情要拐个弯才现，急不来。'); }
    if (st && st.po) {
      p5.push(isDisease
        ? '病爻月破，传统上表示病气受削弱或暂时不稳，但仍需正规复诊确认。'
        : '用神月破，这一处最虚，凡是要落在这上面的承诺，都要打个折。');
    }
    if (st && st.kong) {
      p5.push(isDisease
        ? '病爻旬空，眼下病象可能不明显；出空在' + ZG.chuKongText(plan.date.y, plan.date.m, plan.date.d) + '，但不能把出空当作痊愈日期。'
        : '用神旬空，眼下空着；出空在' + ZG.chuKongText(plan.date.y, plan.date.m, plan.date.d) +
          '，空支填实的具体日期另看时间窗口。');
    }
    if (st && st.bian && st.bian.huiKe) {
      p5.push(isDisease ? '病爻回头受克，病气有被制约的象，仍需按医嘱完成治疗和复查。' : '用神回头受克，往后走容易被自己拖住，别把话说满。');
    }
    if (!p5.length) { p5.push('用神这一处没有冲、合、破、空这些额外牵绊，按上面的旺衰与动静看就行。'); }
    items.push({ t: t5, p: p5.join('') });

    /* 六、落点 */
    var rawScore = scoreOf(st);
    var score = isDisease ? -rawScore : rawScore;
    var level = score >= 2.5 ? 'good' : score >= 0.8 ? 'lean' : score > -0.8 ? 'flat' : score > -2.5 ? 'leanBad' : 'bad';
    var levelText, verdict;
    if (isDisease) {
      levelText = {
        good: '病象偏弱，调理有机会',
        lean: '病象有退意，仍需规范治疗',
        flat: '病象平稳，不能单凭卦判断轻重',
        leanBad: '病象偏强或有反复，宜尽快检查',
        bad: '病象较旺，不宜拖延'
      }[level];
      verdict = {
        good: '从卦象看，病气没有明显得势，医药、休息和规律调理的阻力相对小，但仍要按医生安排复诊，不能自行停药。',
        lean: '病气有减弱或受制约的迹象，但仍可能反复，先把检查、用药、作息和复诊这些环节做扎实。',
        flat: '卦上没有明显的强力生克，不能据此判断病情轻重；若症状持续、加重或出现危险信号，应及时就医。',
        leanBad: '卦上病象偏强或有反复，不要硬扛，也不要用偏方代替正规诊疗，尽快把检查和治疗方案确认清楚。',
        bad: '卦上病气较旺，传统上提示需要更主动地就医、检查和休息；这只是参考，不能替代医生诊断。'
      }[level];
    } else {
      levelText = { good: '眼下偏顺', lean: '偏顺，但要费些力', flat: '平，宜守成观望', leanBad: '偏阻，宜缓一缓', bad: '眼下吃力，宜退一步' }[level];
      verdict = {
        good: '这件事有成的底子，当下正是往前推的时候，拖久了反而生变。',
        lean: '方向没错，但中间要费些周折，先把该补的补齐，再往前推。',
        flat: '现在看不出明显的推力，也没有明显的阻拦，宜把手上守稳，等外面有动静。',
        leanBad: '眼前偏紧，硬推容易消耗自己，先收一收，把漏洞补上再谈进。',
        bad: '这一卦力气不在你这边，勉强撑会伤本，退一步反而留有余地。'
      }[level];
    }

    var yi = [], bu = [];
    if (isDisease) {
      if (level === 'good' || level === 'lean') {
        yi.push('按医嘱用药、复查，记录症状变化');
        yi.push('保持规律作息、饮食和适度活动，不把卦象当诊断');
      } else if (level === 'flat') {
        yi.push('先观察症状变化，必要时做检查或复诊');
        yi.push('把既往病史、用药和检查结果整理清楚');
      } else {
        yi.push('尽快就医检查，不要拖延或硬扛');
        yi.push('请家属陪同，把症状、持续时间和用药情况讲清楚');
      }
      bu.push('自行停药、加药、换药或用偏方替代正规治疗');
      bu.push('因卦象看似平稳而忽视持续加重的症状');
    } else if (level === 'good' || level === 'lean') {
      yi.push('把话说定、把时间定下来');
      if (st && st.help) { yi.push('找那个生用神的动爻所代表的人或路子借力'); }
      else { yi.push('先把用神的底气养起来：等月日扶它，或找到能替它说话的人'); }
      bu.push('反复犹疑、来回改口');
      bu.push('把还没落地的当成已经成了');
    } else if (level === 'flat') {
      yi.push('守住现有的，别加码');
      yi.push('把细节和退路先想清楚');
      bu.push('急着拍板');
      bu.push('在消息不明的时候下重注');
    } else {
      yi.push('先停一停，把损失止在一个能承受的地方');
      yi.push('回头补关系、补手续、补漏洞');
      bu.push('硬推、加投入、赌一口气');
      bu.push('在气头上做决定');
    }
    if (st && st.kong) {
      yi.push(isDisease
        ? '出空在' + ZG.chuKongText(plan.date.y, plan.date.m, plan.date.d) + '前后再结合复诊结果判断变化'
        : '等出空（' + ZG.chuKongText(plan.date.y, plan.date.m, plan.date.d) + '）后再落定');
    }
    if (st && st.po) { bu.push(isDisease ? '带病硬扛或拖延就医' : '这个月里硬碰硬'); }
    if (yong.kind === 'fu') { yi.push(isDisease ? '主动补充检查和病史，别只凭表面症状判断' : '多问一句、多走一步，别等对方上门'); }

    items.push({ t: '落点', p: verdict });

    /* 盘面上要点出来的小标签 */
    marks.push(plan.yueZhi + '月 · ' + plan.dayGZ + '日');
    marks.push('旬空 ' + plan.kong.join(''));
    if (plan.primary.chong) { marks.push('六冲'); }
    if (plan.primary.he) { marks.push('六合'); }
    if (st && st.po) { marks.push('月破'); }
    if (st && st.kong) { marks.push('旬空'); }

    /* 一句话说清用神的位置与底气，页面与结果图共用 */
    var yongBrief = '';
    if (yong.kind === 'line') {
      yongBrief = (yong.line.shi ? '世爻（' + mainDef.lq + '）' : mainDef.lq) + ' ' + yzhi + ywx + ' 在' + yong.line.posName;
      if (st) {
        yongBrief += '，' + plan.yueZhi + '月「' + st.ws + '」';
        if (st.daySame) { yongBrief += '，日辰同气'; }
        else if (st.daySheng) { yongBrief += '，日辰生它'; }
        else if (st.dayKe) { yongBrief += '，日辰克它'; }
        else if (st.dayChong) { yongBrief += '，日辰冲它'; }
        if (st.kong) { yongBrief += '，旬空'; }
        if (st.po) { yongBrief += '，月破'; }
        if (yong.line.moving) { yongBrief += '，发动'; }
      }
    } else if (yong.kind === 'fu') {
      yongBrief = mainDef.lq + ' ' + yzhi + ywx + '，不上卦，伏于' + yong.host.posName + '之下';
    } else {
      yongBrief = mainDef.lq + '，本卦未见';
    }

    return {
      cat: cat,
      yongBrief: yongBrief,
      yongLq: mainDef.lq,
      yongRole: mainDef.role,
      yong: yong,
      st: st,
      score: score,
      level: level,
      levelText: levelText,
      verdict: verdict,
      items: items,
      yi: yi,
      bu: bu,
      marks: marks
    };
  }

  ZG.analyze = analyze;
  ZG.situationOf = situation;
})();
