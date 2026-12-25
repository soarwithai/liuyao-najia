/* 纳甲六爻 · 界面与交互 */
(function () {
  var ZG = window.ZG;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var GUIDE_KEY = 'najia_liuyao_guide_seen_v1';
  var CAT_ORDER = ['ce', 'cw', 'lo', 'he', 'ho', 'ch', 'no'];

  var state = {
    catKey: 'no',
    coins: [null, null, null],
    values: [],
    result: null,
    date: null,
    mode: 'hand',
    busy: false,
    sel: { time: 1, dir: 1, rel: 1, fix: 1 },
    span: 30,
    track: null
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------------- 类别：单选，带 radio 语义与方向键 ---------------- */
  function paintCats() {
    $$('#cat-row .cat-chip').forEach(function (b) {
      var on = b.getAttribute('data-cat') === state.catKey;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    var cat = ZG.catOf(state.catKey);
    $('#cat-note').textContent = cat.brief + '——' + cat.says;
  }

  function pickCat(k, focus) {
    state.catKey = k;
    paintCats();
    if (focus) {
      var b = $('#cat-row .cat-chip[data-cat="' + k + '"]');
      if (b) { b.focus(); }
    }
  }

  function renderCats() {
    var row = $('#cat-row');
    if (!row.children.length) {
      row.innerHTML = CAT_ORDER.map(function (k) {
        var c = ZG.catOf(k);
        return '<button type="button" role="radio" aria-checked="false" tabindex="-1"' +
          ' class="cat-chip" data-cat="' + k + '">' + esc(c.n) + '</button>';
      }).join('');
      $$('#cat-row .cat-chip').forEach(function (b) {
        b.addEventListener('click', function () { pickCat(b.getAttribute('data-cat'), false); });
      });
      row.addEventListener('keydown', function (e) {
        var keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
        if (keys.indexOf(e.key) < 0) { return; }
        e.preventDefault();
        var i = CAT_ORDER.indexOf(state.catKey);
        if (e.key === 'Home') { i = 0; }
        else if (e.key === 'End') { i = CAT_ORDER.length - 1; }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { i = (i + 1) % CAT_ORDER.length; }
        else { i = (i - 1 + CAT_ORDER.length) % CAT_ORDER.length; }
        pickCat(CAT_ORDER[i], true);
      });
    }
    paintCats();
  }

  /* ---------------- 时间 ---------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function hourBucket(h) {
    if (h === 23) { return 23; }
    if (h === 0) { return 0; }
    return h % 2 === 0 ? h - 1 : h;
  }
  function setTimeNow() {
    var d = new Date();
    $('#in-date').value = todayStr();
    var h = d.getHours();
    var opt = hourBucket(h);
    var sel = $('#in-hour');
    var found = false;
    $$('option', sel).forEach(function (o) { if (parseInt(o.value, 10) === opt) { found = true; } });
    sel.value = String(found ? opt : 0);
    updateTimeLabel();
  }
  function readDate() {
    var v = $('#in-date').value || todayStr();
    var p = v.split('-');
    var y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
    var h = parseInt($('#in-hour').value, 10) || 0;
    return { y: y, m: m, d: d, h: h };
  }
  function updateTimeLabel() {
    var d = readDate();
    var dayIdx = ZG.dayIndex(d.y, d.m, d.d);
    var isNow = $('#in-date').value === todayStr();
    $('#time-label').textContent = (isNow ? '今天 ' : d.y + '年' + d.m + '月' + d.d + '日 ') +
      ZG.ganzhiName(dayIdx) + '日 ' + ZG.ZHI[ZG.hourZhiIdx(d.h)] + '时';
  }

  /* ---------------- 手摇 ---------------- */
  var COIN_CN = ['一', '二', '三'];
  function coinsReady() {
    return state.coins.every(function (f) { return f === 'zi' || f === 'bei'; });
  }
  function renderCoins() {
    $$('#coins .coin').forEach(function (b, i) {
      var f = state.coins[i];
      var zi = f === 'zi';
      b.classList.toggle('zi', zi);
      b.classList.toggle('unset', !f);
      $('.coin-face', b).textContent = f ? (zi ? '字' : '背') : '？';
      $('.coin-sub', b).textContent = state.mode === 'auto'
        ? ''
        : (f ? (zi ? '点一下变背' : '点一下变字') : '点一下是字');
      b.setAttribute('aria-label', '第' + COIN_CN[i] + '枚：' +
        (state.mode === 'auto' ? '由程序摇出' : (f ? (zi ? '字面' : '背面') + '，点一下切换' : '未选，点一下是字')));
    });
    var n = state.values.length + 1;
    $('#cast-n').textContent = n > 6 ? 6 : n;
    var sure = $('#btn-confirm');
    if (sure) { sure.disabled = state.mode !== 'auto' && !coinsReady(); }
  }

  function renderMini() {
    var box = $('#mini-hex');
    if (!state.values.length) {
      box.innerHTML = '<span class="empty">还没摇</span>';
      $('#mini-hint').textContent = '第一次摇出来的在最下面，依次往上叠。';
      return;
    }
    box.innerHTML = state.values.map(function (v, i) {
      var m = ZG.VALUE_META[v];
      return '<div class="mrow"><span>' + ZG.POS[i] + '</span>' +
        yaoHtml(!m.yin, m.moving, false) +
        '<span>' + v + ' ' + m.name + (m.moving ? ' · 会变' : '') + '</span></div>';
    }).join('');
    $('#mini-hint').textContent = '已摇 ' + state.values.length + ' 次，还差 ' + (6 - state.values.length) + ' 次。';
  }

  function yaoHtml(isYang, moving, dim) {
    var cls = 'yao ' + (isYang ? 'yang' : 'yin') + (moving ? ' moving' : '') + (dim ? ' dim' : '');
    return '<span class="' + cls + '"><i></i><i></i></span>' +
      '<span class="sr-only">' + (isYang ? '阳爻' : '阴爻') + (moving ? '，会变' : '') + '</span>';
  }

  function commitCast() {
    if (state.values.length >= 6) { return; }
    if (!coinsReady()) {
      var nd = $('#cast-nudge');
      nd.hidden = false;
      nd.textContent = '三枚都要点一遍：点一下是「字」，再点一下变「背」。';
      return;
    }
    var faces = state.coins.slice(0);
    var back = 0;
    faces.forEach(function (c) { if (c === 'bei') { back++; } });
    var value = back === 3 ? 9 : back === 2 ? 8 : back === 1 ? 7 : 6;
    var meta = ZG.VALUE_META[value];
    state.values.push(value);
    state.coins = [null, null, null];
    $('#cast-nudge').hidden = true;
    renderCoins();
    renderMini();
    var box = $('#cast-result');
    box.hidden = false;
    box.innerHTML = '三枚：' + faces.map(function (f) { return f === 'bei' ? '背' : '字'; }).join(' ') +
      ' → <b>' + value + ' ' + esc(meta.name) + '</b>' + (meta.moving ? '，这一爻会变' : '，这一爻不变');
    if (state.values.length === 6) {
      finish();
    }
  }

  /* 电子起卦：点一次摇三枚，出一个数字，六次成卦 */
  function autoToss() {
    if (state.busy || state.values.length >= 6) { return; }
    state.busy = true;
    var faces = [], i;
    for (i = 0; i < 3; i++) { faces.push(Math.random() < 0.5 ? 'bei' : 'zi'); }
    var ticks = 0;
    var flick = setInterval(function () {
      var tmp = [], j;
      for (j = 0; j < 3; j++) { tmp.push(Math.random() < 0.5 ? 'bei' : 'zi'); }
      state.coins = tmp;
      renderCoins();
      if (++ticks < 3) { return; }
      clearInterval(flick);
      state.coins = faces;
      renderCoins();
      var back = 0;
      faces.forEach(function (f) { if (f === 'bei') { back++; } });
      var value = back === 3 ? 9 : back === 2 ? 8 : back === 1 ? 7 : 6;
      var meta = ZG.VALUE_META[value];
      state.values.push(value);
      renderMini();
      var box = $('#cast-result');
      box.hidden = false;
      box.innerHTML = '三枚：' + faces.map(function (f) { return f === 'bei' ? '背' : '字'; }).join(' ') +
        ' → <b>' + value + ' ' + esc(meta.name) + '</b>' + (meta.moving ? '，这一爻会变' : '');
      state.busy = false;
      if (state.values.length === 6) { setTimeout(finish, 520); }
    }, 90);
  }

  function finish() {
    state.date = readDate();
    state.result = ZG.build({ values: state.values.slice(0), date: state.date, catKey: state.catKey });
    renderResult();
    switchScreen('result');
    window.scrollTo(0, 0);
  }

  /* ---------------- 结果页 ---------------- */

  function renderResult() {
    var plan = state.result;
    var a = plan.analysis;
    var h = plan.primary, ch = plan.changed;
    var disease = plan.catKey === 'he' && a.yongLq === '官鬼';
    var shiName = ['本宫卦', '一世卦', '二世卦', '三世卦', '四世卦', '五世卦', '游魂卦', '归魂卦'][h.shiNo];

    var marks = [];
    marks.push(h.gongName + '宫 · ' + h.gongWx);
    marks.push(shiName);
    if (h.chong) { marks.push('六冲卦'); }
    if (h.he) { marks.push('六合卦'); }
    marks.push('所问 · ' + ZG.catOf(plan.catKey).n);
    marks.push(a.levelText);

    var html = '';
    html += '<div class="res-head">' +
      '<h2 class="res-name">' + esc(h.name) + '</h2>' +
      '<p class="res-sub">' + marks.join(' · ') + '</p>' +
      '<p class="res-sub">' + plan.yearGZ + '年 ' + plan.yueZhi + '月 ' + plan.dayGZ + '日 ' + plan.hourGZ + '时' +
      ' · 旬空 ' + plan.kong.join('') +
      (plan.moving.length ? ' · 动 ' + plan.moving.map(function (i) { return ZG.POS[i]; }).join('、') : ' · 六爻安静') +
      '</p>' +
      (plan.moving.length ? '<p class="res-sub">变卦：' + esc(ch.name) + '（' + ch.gongName + '宫）</p>' : '') +
      (plan.lateZi ? '<p class="res-sub">这一卦是 23 点后起的：日辰按当日算，若依晚子时例应进次日，旬空也要跟着变。</p>' : '') +
      '<div class="marks">' + a.marks.map(function (m) {
        var hot = /破|空|冲|伏/.test(m);
        return '<span class="mark' + (hot ? ' hot' : '') + '">' + esc(m) + '</span>';
      }).join('') + '</div>' +
      '</div>';

    html += '<div class="pan">' +
      '<div class="pan-title"><span>六神</span><span>本卦 ' + esc(h.name) +
      (plan.moving.length ? ' → ' + esc(ch.name) : '') + '</span></div>';

    var ysIdx = -1;
    if (a.yong.kind === 'line') { ysIdx = a.yong.line.pos; }
    else if (a.yong.kind === 'fu') { ysIdx = a.yong.host.pos; }

    for (var i = 5; i >= 0; i--) {
      var l = plan.lines[i];
      var isYs = (i === ysIdx);
      html += '<div class="pan-row' + (isYs ? ' ys' : '') + '">' +
        '<div class="shen">' + l.shen + '</div>' +
        '<div class="cell">' +
        '<span class="lq">' + l.lq + '</span>' +
        yaoHtml(l.yang, l.moving, false) +
        '<span class="zhi">' + l.zhi + ZG.ZHI_WX[l.zhi] + '</span>' +
        (l.kong ? '<span class="tag">空</span>' : '') +
        (l.po ? '<span class="tag">破</span>' : '') +
        '<span class="dot">' + (l.moving ? ZG.VALUE_META[l.yang ? 9 : 6].mark : '') + '</span>' +
        '</div>' +
        '<div class="cell bian">' + (l.bian ?
          '<span class="lq">' + l.bian.lq + '</span>' +
          yaoHtml(!l.yang, false, true) +
          '<span class="zhi">' + l.bian.zhi + ZG.ZHI_WX[l.bian.zhi] + '</span>' : '') +
        '</div>' +
        '<div class="shiying">' + (l.shi ? '世' : (l.ying ? '应' : '')) + '</div>' +
        '</div>';
      if (l.fu && l.fu.length) {
        html += '<div class="fu-line">伏　' + l.fu.map(function (f) {
          return f.lq + ' ' + f.gan + f.zhi + f.wx;
        }).join('　') + '</div>';
      }
    }

    html += '<p class="pan-foot">点出用神：' +
      (a.yongLq === '世' ? '世爻（代表你自己）' : a.yongLq + '（' + a.yongRole + '）') +
      (a.yong.kind === 'fu' ? '　—　不上卦，伏于' + a.yong.host.posName + '之下' : '') +
      (a.yong.kind === 'none' ? '　—　本卦未见' : '') +
      '</p>' +
      (plan.moving.length ? '<p class="pan-foot">变卦那一列的六亲，仍按本卦之宫起，不按变卦自己的宫。</p>' : '');
    html += '</div>';

    html += '<div class="duan">' +
      a.items.map(function (it) {
        return '<div class="duan-item"><p class="duan-t">' + esc(it.t) + '</p>' +
          '<p class="duan-p">' + esc(it.p) + '</p></div>';
      }).join('') +
      '<div class="yiji">' +
      '<div><h5>宜</h5><ul>' + a.yi.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div><h5>不宜</h5><ul>' + a.bu.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '</div></div>';

    html += '<details class="fold"><summary>这一盘是怎么排出来的</summary><div class="fold-body">' +
      '<p><b>八宫与世应。</b>六十四卦按京房八宫排：乾、坎、艮、震、巽、离、坤、兑各有八卦，本宫卦世在六爻，一世卦世在初爻，依次到五世，再加游魂（世在四爻）与归魂（世在三爻）。应与世相隔三位。世代表求测人自己，应代表对方或所问之事。</p>' +
      '<p><b>纳甲。</b>乾纳甲壬、坤纳乙癸，震纳庚、巽纳辛、坎纳戊、离纳己、艮纳丙、兑纳丁。下卦取内三爻、上卦取外三爻，得每一爻的干支。干支定五行，五行与卦宫五行相比，定出六亲。</p>' +
      '<p><b>六亲。</b>生我者父母，我生者子孙，克我者官鬼，我克者妻财，同我者兄弟。卦宫五行为「我」。</p>' +
      '<p><b>日月与旬空。</b>月建按节气定，日辰按干支推。爻与月建相冲为月破，落入当日旬空为旬空。日辰冲爻为暗动或日破，要看该爻旺衰。月建用的是固定的节气日（小寒 1/6、立春 2/4、惊蛰 3/6……），交节前后一日请以当年实际节气为准。</p>' +
      '<p><b>动变。</b>老阳（三背，9）变阴，老阴（三字，6）变阳，变出的那一爻，六亲仍按本卦之宫来定——六亲是整盘一套，换了宫就会出现同一卦里同一支既是兄弟又是官鬼的矛盾。再看五行与原来这一爻的关系，便有回头生、回头克、化进、化退、化空、化墓、泄气这些说法。</p>' +
      '<p><b>取用。</b>问财看妻财，问功名看官鬼，问文书看父母，问病看官鬼与子孙；不分类别则以世爻为我、应爻为彼。用神不上卦时，取本宫纯卦同位的六亲作伏神。</p>' +
      '</div></details>';

    html += '<details class="fold"><summary>关于这份断语</summary><div class="fold-body">' +
      '<p>断语是把上面这些规则翻成白话，按《卜筮正宗》的路数取用神、看旺衰、看动变、看世应，给一个落点与宜忌。它不替你决定，也不给分数。</p>' +
      '<p>同一件事在不同时间起卦，日月不同，结论会不一样，这是正常的。</p>' +
      '<p>本工具为传统易学文化学习参考，不构成人生、投资、医疗等任何决策依据。</p>' +
      '</div></details>';

    /* 下一页的入口：日子、方位、关系 */
    html += '<div class="card track-entry">' +
      '<p class="sec-title">' + (disease ? '还想细看：何时变化、方位象征、病爻关系' : '还想知道：哪天松动、往哪边、跟谁有关') + '</p>' +
      '<p class="ask-tip">' + (disease
        ? '断语只说了卦象中的病气强弱。时间、方位、人事与化解另开一页，按《卜筮正宗》逐日对照；它们只作传统参考，不能替代检查、诊断、用药和复诊。'
        : '断语只说了这一卦的底子。应期、方位、人事与化解另开一页，按《卜筮正宗》逐日对着日月看；卦里没有的那一层，它会直说没有，不编。') + '</p>' +
      '<div class="cast-actions"><button class="btn primary" id="btn-go-track" type="button">继续：时间 · 方位 · 关系</button></div>' +
      '</div>';

    $('#result-body').innerHTML = html;
    var gt = $('#btn-go-track');
    if (gt) { gt.addEventListener('click', openTrack); }
  }

  /* ---------------- 推演：时间、方位、互动、化解 ---------------- */
  var TRACK_OPTS = [
    { k: 'time', n: '时间窗口', d: '什么时候松动：逐日对值日、冲、合、填实、出空' },
    { k: 'dir', n: '方位', d: '哪边顺、哪边别扭：取用神与忌神所临之方' },
    { k: 'rel', n: '互动关系', d: '谁在帮你、谁在拦你、与对方谁占先' },
    { k: 'fix', n: '化解', d: '偏凶时怎么退：借力、通关、守成；日期和方位条目随对应选项出现' }
  ];
  var SPANS = [{ v: 10, n: '近 10 天' }, { v: 30, n: '一个月' }, { v: 60, n: '两个月' }];

  function openTrack() {
    if (!state.result) { return; }
    renderOpts();
    switchScreen('track');
    window.scrollTo(0, 0);
  }

  function selectedOpts() {
    return TRACK_OPTS.filter(function (o) { return state.sel[o.k]; });
  }

  function isDiseaseAsk() {
    return !!(state.result && state.result.catKey === 'he' &&
      state.result.analysis && state.result.analysis.yongLq === '官鬼');
  }

  function optDesc(o, disease) {
    if (disease) {
      if (o.k === 'time') { return '症状变化与复诊的传统应期参考：逐日看值日、冲、合、填实、出空'; }
      if (o.k === 'dir') { return '方位只作传统象征，不代表就医方向或治疗效果'; }
      if (o.k === 'rel') { return '病爻、子孙医药、世爻与动爻之间的关系'; }
      if (o.k === 'fix') { return '就医、复诊、用药、作息与家属协助；日期和方位仅作参考'; }
    }
    if (o.k !== 'fix') { return o.d; }
    var parts = [];
    if (state.sel.time) { parts.push('避时、就时'); }
    if (state.sel.dir) { parts.push('避方'); }
    parts.push('借力、通关、守成');
    return '偏凶时怎么退：' + parts.join('、');
  }

  function buildOpts() {
    var row = $('#opt-row');
    if (row.children.length) { return; }
    row.innerHTML = TRACK_OPTS.map(function (o) {
      return '<button type="button" class="cat-chip opt-chip" data-opt="' + o.k +
        '" aria-pressed="false">' +
        '<span class="opt-mark" aria-hidden="true"></span>' +
        '<span class="opt-text"><b>' + esc(o.n) + '</b><small></small></span>' +
        '<span class="opt-state">不显示</span></button>';
    }).join('');
    $$('#opt-row .opt-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-opt');
        state.sel[k] = state.sel[k] ? 0 : 1;
        renderOpts();
      });
    });
    var srow = $('#span-row');
    srow.innerHTML = SPANS.map(function (s) {
      return '<button type="button" class="cat-chip" data-span="' + s.v + '" aria-pressed="false">' + s.n + '</button>';
    }).join('');
    $$('#span-row .cat-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!state.sel.time) { return; }
        state.span = parseInt(b.getAttribute('data-span'), 10);
        renderOpts();
      });
    });
  }

  function renderOpts() {
    buildOpts();
    var disease = isDiseaseAsk();
    $$('#opt-row .opt-chip').forEach(function (b) {
      var k = b.getAttribute('data-opt');
      var o = null;
      TRACK_OPTS.forEach(function (x) { if (x.k === k) { o = x; } });
      var on = !!state.sel[k];
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('.opt-text small', b).textContent = optDesc(o, disease);
      $('.opt-state', b).textContent = on ? '显示' : '不显示';
    });
    var on = selectedOpts();
    var count = on.length;
    var countEl = $('#opt-count');
    if (countEl) {
      countEl.textContent = '已选 ' + count + '/' + TRACK_OPTS.length + ' 项';
    }
    var note = $('#opt-note');
    note.classList.toggle('warn', count === 0);
    note.textContent = count
      ? '金色实线、标“显示”的项目才会出现在下一页；灰色虚线、标“不显示”的项目不会出现。当前只显示：' +
        on.map(function (o) { return o.n + '：' + optDesc(o, disease); }).join('　｜　')
      : '一项都没选：请先点亮至少一项。灰色“不显示”的时间、方位、关系或化解不会出现在下一页。';
    if (disease) {
      note.textContent += '健康问事的时间、方位仅为传统象征，不能替代就医、检查和医嘱。';
    }
    var go = $('#btn-track-go');
    if (go) {
      go.disabled = count === 0;
      go.textContent = count ? '看推演（' + count + ' 项）' : '请先选择一项';
    }

    var timeOn = !!state.sel.time;
    var spanCard = $('#span-row') ? $('#span-row').closest('.card') : null;
    if (spanCard) { spanCard.classList.toggle('is-disabled', !timeOn); }
    var spanNote = $('#span-note');
    if (spanNote) {
      spanNote.textContent = timeOn
        ? (disease
          ? '从起卦的第二天起算，逐日排出干支，只作为症状变化、复诊安排的传统参考；就诊时间以医生建议为准。'
          : '从起卦的第二天起算，逐日排出干支，再对条件。近事看日，远事看月，两头都给你。')
        : '未点亮「时间窗口」时，不计算具体日期，范围选择暂时不用。';
    }
    $$('#span-row .cat-chip').forEach(function (b) {
      var onSpan = parseInt(b.getAttribute('data-span'), 10) === state.span;
      b.classList.toggle('on', onSpan);
      b.setAttribute('aria-pressed', onSpan ? 'true' : 'false');
      b.disabled = !timeOn;
      b.setAttribute('aria-disabled', timeOn ? 'false' : 'true');
    });
  }

  function kv(k, v) {
    return '<div class="kv-row"><span class="kv-k">' + esc(k) + '</span><span class="kv-v">' + esc(v) + '</span></div>';
  }

  function renderTell() {
    var plan = state.result;
    var t = state.track;
    var a = plan.analysis;
    var sel = state.sel;
    var disease = !!t.isDisease;
    var html = '';

    var meta = [
      plan.yueZhi + '月 ' + plan.dayGZ + '日 ' + plan.hourGZ + '时',
      '旬空 ' + plan.kong.join(''),
      '用神 ' + (t.yong.shi ? '世爻（' + a.yongLq + '）' : a.yongLq) + (t.yong.zhi ? ' ' + t.yong.zhi + t.yong.wx : '（不上卦）'),
      '断语落点：' + a.levelText
    ];
    if (sel.time) {
      meta.push('推演范围：自次日起 ' + t.span + ' 天');
    }
    html += '<div class="res-head">' +
      '<h2 class="res-name">' + esc(plan.primary.name) + ' · 推演</h2>' +
      '<p class="res-sub">' + esc(meta.join('　·　')) + '</p>' +
      '<p class="res-sub">本次只看：' + esc(selectedOpts().map(function (o) { return o.n; }).join('、')) + '</p>' +
      '</div>';

    /* 时间 */
    if (sel.time) {
      html += '<div class="card"><p class="sec-title">时间窗口</p>';
      if (state.result) {
        var mw = t.mainWindow;
        if (mw) {
          html += '<p class="ask-tip">' + (disease ? '传统观察窗口' : '主窗口') + '：<b>' + mw.date + '</b>（' + mw.gz + '，' + mw.week + '，' + mw.k + ' 天后）<br>' +
            '这一格的卦理依据：' + esc(mw.hit.map(function (h) { return h.t; }).join('；')) + '</p>';
        } else {
          html += '<p class="ask-tip">' + (disease ? '这段时间里没有明显的传统应期格，症状变化仍以实际观察和复诊为准。' : '这段日子里没有明显的一格，说明事情在这段时间里不会自己给出答案。') + '</p>';
        }
        if (t.yong.kong && t.chuKong) {
          html += kv('出空', t.chuKong.date + '（' + t.chuKong.gz + '，' + t.chuKong.week + '，' +
            (t.chuKong.days === 0 ? '就是今天' : t.chuKong.days + ' 天后') + '）本旬结束后空亡解除');
          if (t.fill) {
            html += kv('填实', t.fill.date + '（' + t.fill.gz + '，' + t.fill.week + '，' +
              t.fill.days + ' 天后）' + t.fill.zhi + '爻值日，是空爻填实的时点');
          }
        }
        if (t.chuYue && t.yong.po) {
          html += kv('出月', t.chuYue.date + '（' + t.chuYue.gz + '，' + t.chuYue.week + '，' +
            t.chuYue.days + ' 天后，交「' + t.chuYue.to + '」月）用神月破，出了这个月才算过去');
        }
        if (t.months && t.months.length) {
          html += kv('远期同气之月', t.months.map(function (m) {
            return m.year + '年' + m.label + '（' + m.gz + '，' + m.why + '）';
          }).join('　·　'));
        }
      }
      if (t.windows.length) {
        html += '<div class="tl">' + t.windows.map(function (r) {
          var extra = '';
          if (t.yong.kong && t.chuKong && r.date === t.chuKong.date) { extra += '　<b>这天出空</b>'; }
          if (t.fill && r.date === t.fill.date) { extra += '　<b>这天填实</b>'; }
          return '<div class="tl-row' + (r.main ? ' main' : '') + '">' +
            '<div class="tl-date">' + r.date.slice(5) + '<span>' + r.gz + ' ' + r.week + '</span></div>' +
            '<div class="tl-why">' + esc(r.hit.map(function (h) { return h.t; }).join('；')) + extra +
            '<em>' + (((r.pos + (r.neg || 0)) >= 0) ? '＋' : '−') + Math.abs(r.pos + (r.neg || 0)) + '</em></div></div>';
        }).join('') + '</div>';
      }
      html += '<p class="howto-note">' + (disease
        ? '逐日算的是病爻值日、被冲、被合、空亡填实、月破填实、飞神被冲、墓库被冲等传统条件。分数只用于排列传统应期的先后，不代表病情轻重、痊愈时间或诊疗安排；就医和复诊以医生意见为准。'
        : '逐日算的是：用神值日、被冲、被合、空亡填实、月破填实、飞神被冲、墓库被冲、忌神当值。分数只用来排先后，不是吉凶表——日子再好，事情本身不成也还是不成。') + '</p>';
      html += '</div>';
    }

    /* 方位 */
    if (sel.dir) {
      var d = t.dir;
      html += '<div class="card"><p class="sec-title">方位</p>';
      if (!d) {
        html += '<p class="ask-tip">这一卦的用神不上卦，或没有可定位的地支，方位不能硬定。先回看断语里的世应与用神落点。</p>';
      } else {
        html += kv(disease ? '病爻之方（象征）' : '利方', d.good.txt + '（' + d.good.zhi + '，' + (disease ? '病爻所临' : '用神所临') + '）');
        html += kv(disease ? '医药助力之方（象征）' : '借力之方', d.help.txt + (d.help.zhi ? '（' + d.help.zhi + '，原神所临）' : '（原神属' + d.help.wx + '，卦中无此爻）'));
        html += kv(disease ? '病气偏重之方（象征）' : '忌方', d.bad.txt + (d.bad.zhi ? '（' + d.bad.zhi + '，忌神所临）' : '（忌神属' + d.bad.wx + '，卦中无此爻）'));
        html += kv('远近', d.near ? (disease ? '病爻在内卦：更偏向自身、近处与日常状态' : '用神在内卦：事在近处、自己手上') : (disease ? '病爻在外卦：变化可能涉及外部检查、就医或环境' : '用神在外卦：事在外面，得走出去或托人'));
        html += kv('卦象', d.gua);
      }
      html += '<p class="howto-note">' + (disease
        ? '方位只是传统易学的象征，不代表医院位置、治疗方向或疗效。就医应看专科能力、检查结果和医生建议，不必按方位选择。'
        : '方位是拿用神、原神、忌神所临的地支兑成八方，给的是一个偏向，不是地图上的死规定。要紧的是其中的关系：往用神那一边谈，别往忌神那一边硬碰。') + '</p></div>';
    }

    /* 关系 */
    if (sel.rel) {
      html += '<div class="card"><p class="sec-title">互动关系</p>';
      if (t.rel && t.rel.length) {
        html += '<div class="duan">' + t.rel.map(function (r) {
          return '<div class="duan-item"><p class="duan-t">' + esc(r.t) + '</p><p class="duan-p">' + esc(r.p) + '</p></div>';
        }).join('') + '</div>';
      } else {
        html += '<p class="ask-tip">' + (disease ? '这一卦没有可辨的病爻、世应、动爻或六亲关系，不硬编病情轻重或医药效果。' : '这一卦没有可辨的世应、动爻或六亲关系，不硬编谁帮谁、谁拦谁。') + '</p>';
      }
      html += '</div>';
    }

    /* 化解：时间、方位只在对应模块点亮时随化解条目出现，避免未选项带出具体日期或方位 */
    if (sel.fix) {
      var timeFixLabels = { '避时': 1, '就时': 1, '择时': 1, '择日': 1, '应期': 1, '时间参考': 1 };
      var dirFixLabels = { '避方': 1, '利方': 1, '忌方': 1, '方位': 1, '方位象征': 1 };
      var fixList = (t.fix || []).filter(function (s) {
        var i = s.indexOf('：');
        var label = i > 0 ? s.slice(0, i) : '';
        if (!sel.time && timeFixLabels[label]) { return false; }
        if (!sel.dir && dirFixLabels[label]) { return false; }
        return true;
      }).map(function (s) {
        if (!sel.time && s.indexOf('这一卦算不上凶') === 0) {
          return '这一卦算不上凶，不必化解。真正要防的是把「顺」当成「一定」，先看清条件再动。';
        }
        return s;
      });
      html += '<div class="card"><p class="sec-title">化解</p>';
      if (!fixList.length) {
        html += '<p class="ask-tip">这一卦没有需要单独展开的化解方法；若要看具体时间或方位，请点亮对应选项。</p>';
      } else if (fixList.length === 1 && fixList[0].indexOf('：') < 0) {
        html += '<p class="duan-p">' + esc(fixList[0]) + '</p>';
      } else {
        html += '<div class="duan">' + fixList.map(function (s) {
          var i = s.indexOf('：');
          var tt = i > 0 ? s.slice(0, i) : '化解';
          var pp = i > 0 ? s.slice(i + 1) : s;
          return '<div class="duan-item"><p class="duan-t">' + esc(tt) + '</p><p class="duan-p">' + esc(pp) + '</p></div>';
        }).join('') + '</div>';
      }
      html += '<p class="howto-note">' + (disease
        ? '健康问事中的“化解”只落到正规就医、检查、用药、复查和作息管理；卦象不能替代诊断，也不能用偏方或择日延误治疗。'
        : '化解在《卜筮正宗》里是「补它缺的那一环」，不是改命。真遇到凶，最有用的一条永远是最土的那条：不加码、不催、不赌一口气。') + '</p></div>';
    }

    /* 时间口径提醒只在勾选时间窗口时出现，避免未选项带出无关内容 */
    var warnList = sel.time && t.warn ? t.warn : [];
    if (warnList.length) {
      html += '<div class="card"><p class="sec-title">这几处先说明</p><div class="duan">' +
        warnList.map(function (w) { return '<p class="duan-p">· ' + esc(w) + '</p>'; }).join('') +
        '</div></div>';
    }

    /* 底部按钮与免责声明在 index.html 里已静态写好，这里不再重复生成 */
    $('#tell-body').innerHTML = html;
  }

  function goTrack() {
    if (!state.result) { return; }
    if (!selectedOpts().length) {
      renderOpts();
      return;
    }
    state.track = ZG.trackBuild(state.result, { span: state.span });
    renderTell();
    switchScreen('tell');
    window.scrollTo(0, 0);
  }

  /* ---------------- 结果图生成与长按保存 ---------------- */
  var shotState = { canvas: null, name: '', breaks: [] };

  function wrapText(str, fontSize, maxWidth) {
    var per = Math.max(1, Math.floor(maxWidth / fontSize));
    var NO_HEAD = '，。、；：？！）」』】”’％%';
    var out = [], i = 0;
    while (i < str.length) {
      var line = str.slice(i, i + per);
      i += per;
      while (i < str.length && NO_HEAD.indexOf(str.charAt(i)) >= 0) { line += str.charAt(i); i++; }
      out.push(line);
    }
    return out;
  }

  function buildShotSvg() {
    var plan = state.result, a = plan.analysis, h = plan.primary, ch = plan.changed;
    var W = 750, PAD = 44, INNER = W - PAD * 2;
    var parts = [], y = 0, breaks = [];     /* breaks：可以安全落页的地方，PDF 分页只用这些位置 */
    function text(str, x, size, color, opts) {
      opts = opts || {};
      return '<text x="' + x + '" y="' + opts.y + '" font-size="' + size + '" fill="' + color +
        '" font-family="-apple-system,PingFang SC,Microsoft YaHei,sans-serif"' +
        (opts.weight ? ' font-weight="' + opts.weight + '"' : '') +
        (opts.anchor ? ' text-anchor="' + opts.anchor + '"' : '') + '>' + esc(str) + '</text>';
    }
    function line(x1, y1, x2, y2, color) {
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
        '" stroke="' + color + '" stroke-width="1"/>';
    }
    function yaoSvg(cx, cy, isYang, moving) {
      var w = 64, hgt = 7, col = moving ? '#b03a2e' : '#2c2a26';
      if (isYang) { return '<rect x="' + (cx - w / 2) + '" y="' + (cy - hgt / 2) + '" width="' + w + '" height="' + hgt + '" rx="2" fill="' + col + '"/>'; }
      var seg = 27;
      return '<rect x="' + (cx - w / 2) + '" y="' + (cy - hgt / 2) + '" width="' + seg + '" height="' + hgt + '" rx="2" fill="' + col + '"/>' +
        '<rect x="' + (cx + w / 2 - seg) + '" y="' + (cy - hgt / 2) + '" width="' + seg + '" height="' + hgt + '" rx="2" fill="' + col + '"/>';
    }

    /* 标题 */
    y = 62;
    parts.push(text('纳甲六爻 · 起卦结果', PAD, 15, '#a8823c', { y: y, spacing: 1 }));
    y += 38;
    parts.push(text(h.name, PAD, 34, '#2c2a26', { y: y, weight: 600 }));
    y += 26;
    parts.push(text(h.gongName + '宫 · ' + ['本宫卦', '一世卦', '二世卦', '三世卦', '四世卦', '五世卦', '游魂卦', '归魂卦'][h.shiNo] +
      (h.chong ? ' · 六冲卦' : '') + (h.he ? ' · 六合卦' : '') +
      (plan.moving.length ? '　→　变卦 ' + ch.name + '（' + ch.gongName + '宫）' : ''), PAD, 14, '#6b655a', { y: y }));
    y += 22;
    parts.push(text('所问：' + ZG.catOf(plan.catKey).n + '　·　' + plan.yearGZ + '年 ' + plan.yueZhi + '月 ' + plan.dayGZ + '日 ' + plan.hourGZ + '时 · 旬空' + plan.kong.join(''), PAD, 13, '#9a938a', { y: y }));
    y += 22;
    wrapText('以下按卦理推演，仅供易学文化参考，不构成人生、投资、医疗等决策依据。', 11, INNER)
      .forEach(function (ln) {
        parts.push(text(ln, PAD, 11, '#9a938a', { y: y }));
        y += 18;
      });
    y += 26;
    parts.push(line(PAD, y, W - PAD, y, '#e6dfd1'));
    breaks.push(y + 8);
    var colShen = PAD + 4, colBen = PAD + 62, colShi = PAD + 330, colBian = PAD + 360;
    y += 22;
    parts.push(text('六神', colShen, 11, '#9a938a', { y: y }));
    parts.push(text('本卦 ' + h.name, colBen, 11, '#9a938a', { y: y }));
    if (plan.moving.length) { parts.push(text('变卦 ' + ch.name, colBian, 11, '#9a938a', { y: y })); }
    y += 8;

    for (var i = 5; i >= 0; i--) {
      var l = plan.lines[i];
      y += 30;
      parts.push(text(l.shen, colShen, 12, '#9a938a', { y: y }));
      parts.push(text(l.lq, colBen, 12, '#7d6a49', { y: y }));
      parts.push(yaoSvg(colBen + 108, y - 4, l.yang, l.moving));
      parts.push(text(l.zhi + ZG.ZHI_WX[l.zhi], colBen + 150, 13, '#2c2a26', { y: y }));
      if (l.shi || l.ying) {
        parts.push(text(l.shi ? '世' : '应', colShi, 13, '#8a6a30', { y: y }));
      }
      if (l.bian) {
        parts.push(text(l.bian.lq, colBian, 12, '#9a8f7c', { y: y }));
        parts.push(yaoSvg(colBian + 108, y - 4, !l.yang, false));
        parts.push(text(l.bian.zhi + ZG.ZHI_WX[l.bian.zhi], colBian + 150, 13, '#6b655a', { y: y }));
      }
      if (l.fu && l.fu.length) {
        y += 18;
        parts.push(text('伏 ' + l.fu.map(function (f) { return f.lq + ' ' + f.zhi + f.wx; }).join('　'), colBen, 11, '#a4885c', { y: y }));
      }
      breaks.push(y + 13);
    }
    y += 26;
    parts.push(line(PAD, y, W - PAD, y, '#e6dfd1'));
    breaks.push(y + 8);

    /* 断语要点 */
    y += 26;
    parts.push(text('这一卦怎么说', PAD, 13, '#8a6a30', { y: y, weight: 600 }));
    y += 24;
    var brief = [
      '用神：' + a.yongBrief
    ];
    brief.push(a.levelText + '。' + a.verdict);
    brief.push('宜：' + a.yi.slice(0, 2).join('；') + '。');
    brief.push('不宜：' + a.bu.slice(0, 2).join('；') + '。');

    brief.forEach(function (para, idx) {
      var size = idx === 0 ? 14 : 14;
      wrapText(para, size, INNER).forEach(function (ln) {
        parts.push(text(ln, PAD, size, idx === 0 ? '#2c2a26' : '#3f3a32', { y: y }));
        y += 26;
        breaks.push(y - 13);
      });
      y += 4;
    });

    y += 10;
    parts.push(line(PAD, y, W - PAD, y, '#e6dfd1'));
    breaks.push(y + 8);
    y += 24;
    parts.push(text('断法：以《卜筮正宗》取用神，看日月旺衰与动变世应。', PAD, 11, '#9a938a', { y: y }));
    y += 4;

    var H = y + 24;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H +
      '" viewBox="0 0 ' + W + ' ' + H + '"><rect width="' + W + '" height="' + H + '" fill="#fffdf8"/>' +
      parts.join('') + '</svg>';
    breaks.sort(function (p, q) { return p - q; });
    return { svg: svg, w: W, h: H, breaks: breaks };
  }

  function renderShotCanvas(cb) {
    var built = buildShotSvg();
    var img = new Image();
    img.onload = function () {
      var scale = 2;
      var canvas = document.createElement('canvas');
      canvas.width = built.w * scale;
      canvas.height = built.h * scale;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      shotState.breaks = (built.breaks || []).map(function (b) { return b * scale; });
      cb(canvas);
    };
    img.onerror = function () { cb(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(built.svg);
  }

  function pdfFromJpeg(jpeg, w, h, breaks) {
    function bytesOf(str) {
      var a = new Uint8Array(str.length);
      for (var i = 0; i < str.length; i++) { a[i] = str.charCodeAt(i) & 0xff; }
      return a;
    }
    var PW = 595.28, PH = 841.89;
    var PX = PW / w;                 /* 图片像素 → PDF 点 */
    var ih = h * PX;
    var maxSeg = PH / PX;            /* 一页最多装多少图片像素 */
    /* 只在这些「行与行之间」的位置落页，避免把某一爻或某行字切成两半 */
    var pts = [0];
    (breaks || []).forEach(function (b) {
      b = Math.round(Math.max(1, Math.min(h - 1, b)) * 100) / 100;
      if (b > pts[pts.length - 1] + 1) { pts.push(b); }
    });
    pts.push(h);
    var segs = [], cur = 0;
    while (h - cur > maxSeg) {
      var cut = cur + maxSeg;
      for (var i = 0; i < pts.length; i++) {
        if (pts[i] > cur && pts[i] <= cur + maxSeg) { cut = pts[i]; }
      }
      segs.push([cur, cut]);
      cur = cut;
    }
    segs.push([cur, h]);
    if (segs.length > 1 && (segs[segs.length - 1][1] - segs[segs.length - 1][0]) < 24) {
      segs[segs.length - 2][1] = segs[segs.length - 1][1];
      segs.pop();
    }
    var pages = segs.length;
    var kids = [], k;
    for (k = 0; k < pages; k++) { kids.push((4 + k) + ' 0 R'); }
    var bodies = [];
    function add(body, stream) { bodies.push({ body: body, stream: stream }); }
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages + ' >>');
    add('<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
    for (k = 0; k < pages; k++) {
      var phk = Math.round((segs[k][1] - segs[k][0]) * PX * 100) / 100;
      add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + phk + ']' +
        ' /Resources << /XObject << /Im0 3 0 R >> >> /Contents ' + (4 + pages + k) + ' 0 R >>');
    }
    for (k = 0; k < pages; k++) {
      var ph = Math.round((segs[k][1] - segs[k][0]) * PX * 100) / 100;
      var shift = Math.round((segs[k][1] * PX - ih) * 100) / 100;
      var content = 'q 0 0 ' + PW + ' ' + ph + ' re W n 1 0 0 1 0 ' + shift +
        ' cm ' + PW + ' 0 0 ' + Math.round(ih * 100) / 100 + ' 0 0 cm /Im0 Do Q';
      add('<< /Length ' + content.length + ' >>', bytesOf(content));
    }
    var total = bodies.length;
    var offs = [0], len = 0, chunks = [];
    function put(x) { chunks.push(x); len += x.length; }
    put(bytesOf('%PDF-1.4\n'));
    for (var n = 1; n <= total; n++) {
      offs[n] = len;
      var b = bodies[n - 1];
      put(bytesOf(n + ' 0 obj\n' + b.body + '\n'));
      if (b.stream) { put(bytesOf('stream\n')); put(b.stream); put(bytesOf('\nendstream\n')); }
      put(bytesOf('endobj\n'));
    }
    var xref = len;
    var table = 'xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n';
    for (var i = 1; i <= total; i++) { table += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n'; }
    put(bytesOf(table + 'trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n'));
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function jpegBytesOf(canvas) {
    var dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    var bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) { out[i] = bin.charCodeAt(i); }
    return out;
  }

  function download(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  var shotLastFocus = null;
  function openShot() {
    if (!shotState.canvas) { return; }
    var shot = $('#shot');
    shotLastFocus = document.activeElement;
    var img = $('#shot-img');
    var pl = state.result;
    img.src = shotState.dataUrl;
    img.alt = pl
      ? '起卦结果图：' + pl.primary.name + (pl.moving.length ? '，变 ' + pl.changed.name : '，六爻安静')
      : '起卦结果图';
    shot.classList.add('show');
    shot.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    var mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.setAttribute('aria-hidden', 'true');
      if ('inert' in mainEl) { mainEl.inert = true; }
    }
    var body = $('#shot-body');
    if (body) { body.scrollTop = 0; }
    setTimeout(function () {
      var x = $('#shot-close');
      if (x) { x.focus(); }
    }, 30);
  }
  function closeShot() {
    var shot = $('#shot');
    if (!shot || !shot.classList.contains('show')) { return; }
    shot.classList.remove('show');
    shot.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    var mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.removeAttribute('aria-hidden');
      if ('inert' in mainEl) { mainEl.inert = false; }
    }
    if (shotLastFocus && shotLastFocus.focus) { shotLastFocus.focus(); }
    shotLastFocus = null;
  }

  function saveShot() {
    if (!state.result) { return; }
    var btn = $('#btn-save');
    var original = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '正在生成图片…'; }
    var base = state.result.primary.name;
    renderShotCanvas(function (canvas) {
      if (btn) { btn.disabled = false; btn.textContent = original; }
      if (!canvas) {
        window.alert('图片生成失败，请重试。');
        return;
      }
      shotState.canvas = canvas;
      shotState.name = '纳甲六爻-' + base;
      shotState.dataUrl = canvas.toDataURL('image/png');
      openShot();
    });
  }

  function shotPng() {
    if (!shotState.canvas) { return; }
    var c = shotState.canvas;
    if (c.toBlob) {
      c.toBlob(function (b) { if (b) { download(b, shotState.name + '.png'); } }, 'image/png');
    } else {
      download(new Blob([c.toDataURL('image/png')], { type: 'image/png' }), shotState.name + '.png');
    }
  }

  function shotPdf() {
    if (!shotState.canvas) { return; }
    try {
      download(pdfFromJpeg(jpegBytesOf(shotState.canvas), shotState.canvas.width, shotState.canvas.height,
        shotState.breaks), shotState.name + '.pdf');
    } catch (e) {
      $('#shot-tip').textContent = '这个浏览器生成 PDF 失败，请改用「保存图片」。';
    }
  }

  /* ---------------- 页面切换 ---------------- */
  function switchScreen(name) {
    $$('.screen').forEach(function (el) {
      el.classList.toggle('active', el.id === 'screen-' + name);
    });
    document.body.classList.toggle('on-result', name === 'result' || name === 'tell');
    window.scrollTo(0, 0);
    /* 切页后把焦点带到新页的标题上，读屏才知道换了一屏 */
    var cur = $('#screen-' + name);
    if (cur) {
      var t = cur.querySelector('.res-name, .sec-title');
      if (t) {
        t.setAttribute('tabindex', '-1');
        try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
      }
    }
  }

  function resetAll() {
    closeShot();
    state.values = [];
    state.coins = [null, null, null];
    state.result = null;
    state.track = null;
    state.sel = { time: 1, dir: 1, rel: 1, fix: 1 };
    state.span = 30;
    state.busy = false;
    state.mode = 'hand';
    $('#coins').classList.remove('locked');
    $('#cast-result').hidden = true;
    $('#cast-nudge').hidden = true;
    renderCoins();
    renderMini();
    switchScreen('start');
  }

  function enterCast(mode) {
    state.mode = mode === 'auto' ? 'auto' : 'hand';
    state.busy = false;
    state.values = [];
    state.coins = [null, null, null];
    $('#cast-nudge').hidden = true;
    var auto = state.mode === 'auto';
    $('#cast-tip').textContent = auto
      ? '点「摇这一次」，三枚由程序摇出；摇六次，六个数字依次成六爻。'
      : '三枚先都点一遍：哪枚是「字」就点一下，再点一下变「背」。三枚都点好，才能「记下这一次」。';
    $('#btn-confirm').textContent = auto ? '摇这一次' : '记下这一次';
    $('#btn-clear').hidden = auto;
    $('#coins').classList.toggle('locked', auto);
    var box = $('#cast-result');
    box.hidden = true;
    box.textContent = '';
    renderCoins();
    renderMini();
    switchScreen('cast');
  }

  function markGuideSeen() {
    try { localStorage.setItem(GUIDE_KEY, '1'); } catch (e) {}
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    renderCats();
    setTimeNow();
    renderCoins();
    renderMini();

    $('#in-date').addEventListener('change', updateTimeLabel);
    $('#in-hour').addEventListener('change', updateTimeLabel);
    $('#btn-time-now').addEventListener('click', function () {
      setTimeNow();
      $('#time-fold').open = false;
    });

    $('#btn-hand').addEventListener('click', function () { enterCast('hand'); });
    $('#btn-auto').addEventListener('click', function () { enterCast('auto'); });
    $('#btn-open-guide').addEventListener('click', function () { switchScreen('guide'); });
    $('#btn-guide-done').addEventListener('click', function () { markGuideSeen(); switchScreen('start'); });
    $('#btn-guide-skip').addEventListener('click', function () { markGuideSeen(); switchScreen('start'); });

    /* 硬币：未选 → 字 → 背 → 未选，三枚都点过才允许记下 */
    var COIN_CYCLE = { none: 'zi', zi: 'bei', bei: null };
    $$('#coins .coin').forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        if (state.mode === 'auto') { return; }
        state.coins[i] = COIN_CYCLE[state.coins[i] || 'none'] || null;
        renderCoins();
        var nd = $('#cast-nudge');
        nd.hidden = false;
        nd.textContent = coinsReady()
          ? '三枚都点好了？点下面的「记下这一次」。'
          : '三枚都要点：点一下是「字」，再点一下是「背」。';
      });
    });
    $('#btn-confirm').addEventListener('click', function () {
      if (state.mode === 'auto') { autoToss(); } else { commitCast(); }
    });
    $('#btn-clear').addEventListener('click', function () {
      state.coins = [null, null, null];
      renderCoins();
      $('#cast-nudge').hidden = true;
    });
    $('#btn-to-start').addEventListener('click', function () { switchScreen('start'); });

    $('#btn-track-go').addEventListener('click', goTrack);
    var optAll = $('#opt-all');
    if (optAll) {
      optAll.addEventListener('click', function () {
        TRACK_OPTS.forEach(function (o) { state.sel[o.k] = 1; });
        renderOpts();
      });
    }
    var optClear = $('#opt-clear');
    if (optClear) {
      optClear.addEventListener('click', function () {
        TRACK_OPTS.forEach(function (o) { state.sel[o.k] = 0; });
        renderOpts();
      });
    }
    $('#btn-track-back').addEventListener('click', function () { switchScreen('result'); });
    $('#btn-tell-back').addEventListener('click', function () { switchScreen('result'); });
    $('#btn-tell-restart').addEventListener('click', resetAll);

    $('#btn-save').addEventListener('click', saveShot);
    $('#btn-restart').addEventListener('click', resetAll);
    $('#shot-close').addEventListener('click', closeShot);
    $('#shot-png').addEventListener('click', shotPng);
    $('#shot-pdf').addEventListener('click', shotPdf);

    window.addEventListener('keydown', function (e) {
      var shot = $('#shot');
      var shotOpen = !!(shot && shot.classList.contains('show'));
      if (shotOpen) {
        if (e.key === 'Escape') { e.preventDefault(); closeShot(); return; }
        if (e.key === 'Tab') {
          var items = $$('#shot button, #shot a[href]').filter(function (el) { return el.offsetParent !== null; });
          if (!items.length) { return; }
          var first = items[0], last = items[items.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
        return;
      }
      if (e.key !== 'Enter' || e.isComposing) { return; }
      /* 焦点在按钮、链接、输入框上时，交给控件自己处理，不抢回车 */
      var t = e.target;
      if (t && t.closest && t.closest('button, a, input, select, textarea, summary, [contenteditable]')) { return; }
      if ($('#screen-cast').classList.contains('active')) {
        if (state.mode === 'auto') { autoToss(); } else { commitCast(); }
      }
    });

    var seen = false;
    try { seen = localStorage.getItem(GUIDE_KEY) === '1'; } catch (e) {}
    switchScreen(seen ? 'start' : 'guide');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
