(function () {
  'use strict';

  var dataEl = document.getElementById('problemData');
  if (!dataEl) return;

  var problem;
  try {
    problem = JSON.parse(dataEl.textContent || '{}');
  } catch (err) {
    console.error('题目数据解析失败', err);
    return;
  }

  var solutions = Array.isArray(problem.solutions) ? problem.solutions : [];
  if (!solutions.length) return;

  solutions.forEach(function (solution) {
    if (!Array.isArray(solution.cases) || !solution.cases.length) {
      solution.cases = [{
        label: '',
        input: problem.example ? problem.example.input : '',
        output: problem.example ? problem.example.output : '',
        scene: solution.scene,
        states: solution.states || []
      }];
    }
  });

  var ICONS = {
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.8 2.7c0-.5.55-.8.98-.55l7.1 4.75c.4.27.4.85 0 1.12l-7.1 4.75a.65.65 0 0 1-.98-.55V2.7Z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.7" y="2.7" width="3" height="10.6" rx=".8"/><rect x="9.3" y="2.7" width="3" height="10.6" rx=".8"/></svg>',
    replay: '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.3 6.1A5 5 0 1 1 3.2 9.7" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/><path d="M3.4 2.6v3.7h3.7" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  var KEYWORDS = new Set([
    'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class',
    'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'false',
    'final', 'finally', 'float', 'for', 'goto', 'if', 'implements', 'import', 'instanceof',
    'int', 'interface', 'long', 'native', 'new', 'null', 'package', 'permits', 'private',
    'protected', 'public', 'record', 'return', 'sealed', 'short', 'static', 'strictfp',
    'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'true',
    'try', 'var', 'void', 'volatile', 'while', 'yield'
  ]);

  var TOKEN_RE = /\/\/.*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|\s+|./g;

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightJava(line) {
    var tokens = line.match(TOKEN_RE) || [];
    var out = '';

    for (var i = 0; i < tokens.length; i++) {
      var token = tokens[i];

      if (/^\s+$/.test(token)) {
        out += token;
        continue;
      }
      if (token.indexOf('//') === 0 || token.indexOf('/*') === 0) {
        out += '<span class="tk-cmt">' + escapeHtml(token) + '</span>';
        continue;
      }
      if (token.charAt(0) === '"' || token.charAt(0) === "'") {
        out += '<span class="tk-str">' + escapeHtml(token) + '</span>';
        continue;
      }
      if (KEYWORDS.has(token)) {
        out += '<span class="tk-kw">' + token + '</span>';
        continue;
      }
      if (/^\d/.test(token)) {
        out += '<span class="tk-num">' + token + '</span>';
        continue;
      }
      if (/^[A-Za-z_$]/.test(token)) {
        if (/^[A-Z]/.test(token)) {
          out += '<span class="tk-type">' + token + '</span>';
          continue;
        }
        var next = '';
        for (var j = i + 1; j < tokens.length; j++) {
          if (!/^\s+$/.test(tokens[j])) {
            next = tokens[j];
            break;
          }
        }
        if (next === '(') {
          out += '<span class="tk-fn">' + token + '</span>';
        } else {
          out += escapeHtml(token);
        }
        continue;
      }
      out += escapeHtml(token);
    }

    return out;
  }

  function num(id) {
    return Number(String(id).slice(1));
  }

  /* ───────────────── Node scene renderer (linked-list / array) ───────────────── */

  class NodeScene {
    constructor(stage, solution) {
      this.stage = stage;
      this.solution = solution;
      this.scene = solution.scene || {};
      if (this.scene.nodeSize != null) {
        this.stage.style.setProperty('--node-size', String(this.scene.nodeSize));
      } else {
        this.stage.style.removeProperty('--node-size');
      }
      this.nodeDefs = Array.isArray(this.scene.nodes) ? this.scene.nodes : [];
      this.nodeEls = {};
      this.edgeEls = new Map();
      this.pointerEls = new Map();
      this.frameEls = new Map();
      this.mapChipEls = new Map();
      this.mapEmptyEl = null;
      this.pointerStates = [];
      this.edgeStates = new Map();
      this.state = null;
      this.raf = null;
      this.ro = null;
      this.build();
    }

    build() {
      var legendItems = Array.isArray(this.solution.legend) ? this.solution.legend : [];
      var legend = legendItems.map(function (item) {
        return '<span class="legend-item"><i class="legend-swatch ' + item.kind + '"></i>' + item.label + '</span>';
      }).join('');

      this.stage.innerHTML =
        '<div class="hud"><span class="hud-label"></span><b class="hud-value"></b></div>' +
        '<div class="legend">' + legend + '</div>' +
        '<svg class="edge-layer" aria-hidden="true">' +
          '<defs>' +
            '<marker id="arrowFwd" viewBox="0 0 9 9" refX="8" refY="4.5" markerWidth="5.5" markerHeight="5.5" orient="auto">' +
              '<path d="M0 0 L9 4.5 L0 9 Z" fill="#a9b7c9"></path>' +
            '</marker>' +
            '<marker id="arrowRev" viewBox="0 0 9 9" refX="8" refY="4.5" markerWidth="5.5" markerHeight="5.5" orient="auto">' +
              '<path d="M0 0 L9 4.5 L0 9 Z" fill="#f5a623"></path>' +
            '</marker>' +
          '</defs>' +
        '</svg>' +
        '<div class="node-layer"></div>' +
        '<div class="pointer-layer"></div>' +
        '<div class="stack-layer"><div class="stack-row"></div></div>' +
        '<div class="map-panel" style="display:none"><span class="map-title"></span><div class="map-chips"></div></div>';

      this.hudLabel = this.stage.querySelector('.hud-label');
      this.hudValue = this.stage.querySelector('.hud-value');
      this.legendEl = this.stage.querySelector('.legend');
      this.edgeLayer = this.stage.querySelector('.edge-layer');
      this.nodeLayer = this.stage.querySelector('.node-layer');
      this.pointerLayer = this.stage.querySelector('.pointer-layer');
      this.stackRow = this.stage.querySelector('.stack-row');
      this.mapPanel = this.stage.querySelector('.map-panel');
      this.mapTitle = this.stage.querySelector('.map-title');
      this.mapChipsEl = this.stage.querySelector('.map-chips');

      if (!legendItems.length) this.legendEl.style.display = 'none';

      var rowLabels = Array.isArray(this.scene.rowLabels) ? this.scene.rowLabels : [];
      rowLabels.forEach(function (row) {
        var el = document.createElement('div');
        el.className = 'row-label ' + (row.cls || '');
        el.textContent = row.text;
        el.style.top = row.top + '%';
        this.stage.appendChild(el);
      }, this);

      var self = this;
      this.nodeDefs.forEach(function (def) {
        var el = document.createElement('div');
        el.className = 'node' + (def.ghost ? ' ghost' : '') + (def.cell ? ' array-cell' : '');
        el.dataset.node = def.id;
        var content = def.ghost ? (def.label || '∅') : (def.label != null ? def.label : def.value);
        var inner = '<span class="node-val">' + escapeHtml(content) + '</span>';
        if (def.index != null) {
          inner += '<span class="node-idx">' + escapeHtml(def.index) + '</span>';
        }
        el.innerHTML = inner;
        self.nodeLayer.appendChild(el);
        self.nodeEls[def.id] = el;
      });

      if (typeof ResizeObserver !== 'undefined') {
        this.ro = new ResizeObserver(function () { self.updateGeometry(); });
        this.ro.observe(this.stage);
      }
    }

    render(state) {
      this.state = state;
      var self = this;

      Object.keys(this.nodeEls).forEach(function (id) {
        var el = self.nodeEls[id];
        var data = state.nodes && state.nodes[id];
        var def = self.nodeDefs.find(function (n) { return n.id === id; });
        if (!data) return;
        el.style.left = data.x + '%';
        el.style.top = data.y + '%';
        el.className = 'node' + (def && def.ghost ? ' ghost' : '') + (def && def.cell ? ' array-cell' : '') + ' ' + (data.state || 'idle');
      });

      this.hudLabel.textContent = state.hud ? state.hud.label : '';
      this.hudValue.textContent = state.hud ? state.hud.value : '';

      this.renderEdges(state.edges || []);
      this.renderPointers(state.pointers || []);
      this.renderFrames(state.frames || []);
      this.renderMap(state.map);

      this.updateGeometry();
      this.follow(680);
    }

    renderMap(mapData) {
      if (!this.mapPanel) return;
      if (!mapData) {
        this.mapPanel.style.display = 'none';
        return;
      }

      this.mapPanel.style.display = '';
      this.mapTitle.textContent = mapData.title || '';

      var entries = Array.isArray(mapData.entries) ? mapData.entries : [];
      var present = new Set();
      var self = this;

      entries.forEach(function (entry) {
        var key = 'k:' + entry.key;
        present.add(key);
        var el = self.mapChipEls.get(key);
        if (!el) {
          el = document.createElement('span');
          el.innerHTML = '<span class="mc-key"></span><span class="mc-arrow">→</span><span class="mc-val"></span>';
          self.mapChipsEl.appendChild(el);
          self.mapChipEls.set(key, el);
        }
        el.querySelector('.mc-key').textContent = entry.key;
        el.querySelector('.mc-val').textContent = entry.value;
        el.className = 'map-chip' + (entry.state ? ' is-' + entry.state : '');
      });

      this.mapChipEls.forEach(function (el, key) {
        if (!present.has(key)) {
          el.remove();
          self.mapChipEls.delete(key);
        }
      });

      if (!this.mapEmptyEl) {
        this.mapEmptyEl = document.createElement('span');
        this.mapEmptyEl.className = 'map-empty';
        this.mapEmptyEl.textContent = '（空）';
        this.mapChipsEl.appendChild(this.mapEmptyEl);
      }
      this.mapEmptyEl.style.display = entries.length ? 'none' : '';
    }

    renderEdges(edges) {
      var self = this;
      var incoming = new Map();
      edges.forEach(function (edge) {
        incoming.set(edge.kind + ':' + edge.from + ':' + edge.to, edge);
      });

      Array.from(this.edgeEls.keys()).forEach(function (key) {
        if (!incoming.has(key)) {
          var p = self.edgeEls.get(key);
          if (p) p.remove();
          self.edgeEls.delete(key);
        }
      });

      incoming.forEach(function (edge, key) {
        var path = self.edgeEls.get(key);
        if (!path) {
          path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('class', 'edge ' + edge.kind);
          path.style.opacity = '0';
          self.edgeLayer.appendChild(path);
          self.edgeEls.set(key, path);
          requestAnimationFrame(function () { path.style.opacity = '1'; });
        }
        path.setAttribute('class', 'edge ' + edge.kind);
      });

      this.edgeStates = incoming;
    }

    renderPointers(pointers) {
      var self = this;
      var incoming = new Map(pointers.map(function (p) { return [p.key, p]; }));

      Array.from(this.pointerEls.keys()).forEach(function (key) {
        if (!incoming.has(key)) {
          var el = self.pointerEls.get(key);
          if (el) el.remove();
          self.pointerEls.delete(key);
        }
      });

      pointers.forEach(function (p) {
        var el = self.pointerEls.get(p.key);
        if (!el) {
          el = document.createElement('div');
          el.innerHTML = '<span class="ptr-text"></span>';
          self.pointerLayer.appendChild(el);
          self.pointerEls.set(p.key, el);
          el.style.opacity = '0';
        }
        el.className = 'ptr p-' + p.cls;
        el.dataset.placement = p.placement || 'above';
        el.querySelector('.ptr-text').textContent = p.text;
      });

      this.pointerStates = pointers.slice();
    }

    renderFrames(frames) {
      var self = this;
      var present = new Set(frames.map(function (f) { return f.key; }));

      frames.forEach(function (frame) {
        var el = self.frameEls.get(frame.key);
        if (!el) {
          el = document.createElement('div');
          el.className = 'stack-frame';
          el.innerHTML = '<span class="f-name"></span><span class="f-sub"></span><span class="f-check">✓</span>';
          self.stackRow.appendChild(el);
          self.frameEls.set(frame.key, el);
        }
        el.style.display = '';
        el.className = 'stack-frame ' + frame.status;
        el.querySelector('.f-name').textContent = frame.name;
        el.querySelector('.f-sub').textContent = frame.sub;
      });

      this.frameEls.forEach(function (el, key) {
        if (!present.has(key)) el.style.display = 'none';
      });
    }

    rect(el) {
      var r = el.getBoundingClientRect();
      var s = this.stage.getBoundingClientRect();
      return {
        x: r.left - s.left,
        y: r.top - s.top,
        w: r.width,
        h: r.height,
        cx: r.left - s.left + r.width / 2,
        cy: r.top - s.top + r.height / 2
      };
    }

    edgePath(kind, fromEl, toEl) {
      var a = this.rect(fromEl);
      var b = this.rect(toEl);

      if (kind === 'rev') {
        var leftward = b.cx < a.cx;
        var sx = a.cx + (leftward ? -a.w * 0.17 : a.w * 0.17);
        var tx = b.cx + (leftward ? b.w * 0.17 : -b.w * 0.17);
        var sy = a.y + a.h - 1;
        var ty = b.y + b.h - 1;
        var dip = Math.min(84, 32 + Math.abs(tx - sx) * 0.26);
        var bottom = Math.max(sy, ty) + dip;
        return 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
          ' C ' + sx.toFixed(1) + ' ' + bottom.toFixed(1) + ', ' +
          tx.toFixed(1) + ' ' + bottom.toFixed(1) + ', ' +
          tx.toFixed(1) + ' ' + ty.toFixed(1);
      }

      if (b.cx >= a.cx) {
        var x1 = a.x + a.w + 2;
        var x2 = Math.max(x1 + 5, b.x - 7);
        var y1 = a.cy;
        var y2 = b.cy;
        if (Math.abs(y1 - y2) < 1.4) {
          return 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
        }
        var mx = (x1 + x2) / 2;
        return 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
          ' C ' + mx.toFixed(1) + ' ' + y1.toFixed(1) + ', ' +
          mx.toFixed(1) + ' ' + y2.toFixed(1) + ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
      }

      var leftX = a.x - 2;
      var leftEndX = Math.min(leftX - 5, b.x + b.w + 7);
      return 'M ' + leftX.toFixed(1) + ' ' + a.cy.toFixed(1) + ' L ' + leftEndX.toFixed(1) + ' ' + b.cy.toFixed(1);
    }

    updateGeometry() {
      if (!this.state) return;
      var self = this;

      this.edgeStates.forEach(function (edge, key) {
        var path = self.edgeEls.get(key);
        var fromEl = self.nodeEls[edge.from];
        var toEl = self.nodeEls[edge.to];
        if (path && fromEl && toEl) {
          path.setAttribute('d', self.edgePath(edge.kind, fromEl, toEl));
        }
      });

      this.layoutPointers();
    }

    layoutPointers() {
      var stageW = this.stage.clientWidth;
      var stageH = this.stage.clientHeight;
      var groups = new Map();
      var self = this;

      this.pointerStates.forEach(function (p) {
        var key = p.node
          ? 'n:' + p.node + ':' + (p.placement || 'above')
          : 'u:' + (p.yRef || p.yPct) + ':' + (p.placement || 'above') + ':' + (p.unboundX == null ? 50 : p.unboundX);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(p);
      });

      var fallbackNode = this.nodeEls['n1'];
      var fallbackHalf = fallbackNode ? fallbackNode.offsetHeight / 2 : 22;

      groups.forEach(function (arr) {
        var first = arr[0];
        var anchorX;
        var anchorTop;
        var anchorBottom;

        if (first.node && self.nodeEls[first.node]) {
          var r = self.rect(self.nodeEls[first.node]);
          anchorX = r.cx;
          anchorTop = r.y;
          anchorBottom = r.y + r.h;
        } else {
          anchorX = stageW * ((first.unboundX == null ? 50 : first.unboundX) / 100);
          var rowCenter;
          if (first.yRef && self.nodeEls[first.yRef]) {
            var rr = self.rect(self.nodeEls[first.yRef]);
            rowCenter = rr.cy;
          } else {
            rowCenter = stageH * ((first.yPct == null ? 50 : first.yPct) / 100);
          }
          var ref = self.nodeEls[first.yRef || 'n1'];
          var half = ref ? ref.offsetHeight / 2 : fallbackHalf;
          anchorTop = rowCenter - half;
          anchorBottom = rowCenter + half;
        }

        var widths = arr.map(function (p) {
          var el = self.pointerEls.get(p.key);
          return el ? (el.offsetWidth || 60) : 60;
        });
        var gap = 5;
        var total = widths.reduce(function (sum, w) { return sum + w; }, 0) + gap * (widths.length - 1);
        var start = anchorX - total / 2;
        start = Math.max(6, Math.min(start, stageW - total - 6));

        var cursor = start;
        arr.forEach(function (p, i) {
          var el = self.pointerEls.get(p.key);
          if (!el) return;
          var placement = p.placement || 'above';
          var left = cursor + widths[i] / 2;
          var top = placement === 'below' ? anchorBottom + 6 : anchorTop - 6;
          cursor += widths[i] + gap;
          el.style.left = left + 'px';
          el.style.top = top + 'px';
          el.dataset.placement = placement;
          el.style.opacity = '1';
        });
      });
    }

    follow(duration) {
      var self = this;
      if (this.raf) cancelAnimationFrame(this.raf);
      var start = performance.now();
      var tick = function (now) {
        self.updateGeometry();
        if (now - start < duration) self.raf = requestAnimationFrame(tick);
        else self.raf = null;
      };
      this.raf = requestAnimationFrame(tick);
    }

    destroy() {
      if (this.raf) cancelAnimationFrame(this.raf);
      if (this.ro) this.ro.disconnect();
      this.raf = null;
      this.ro = null;
      this.stage.style.removeProperty('--node-size');
      this.stage.innerHTML = '';
    }
  }

  class TreeScene extends NodeScene {
    constructor(stage, solution) {
      super(stage, solution);
      stage.classList.add('scene-tree');
    }

    edgePath(kind, fromEl, toEl) {
      var a = this.rect(fromEl);
      var b = this.rect(toEl);
      var sx = a.cx;
      var sy = a.y + a.h - 2;
      var tx = b.cx;
      var ty = b.y + 2;
      var mid = (sy + ty) / 2;
      return 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) +
        ' C ' + sx.toFixed(1) + ' ' + mid.toFixed(1) + ', ' +
        tx.toFixed(1) + ' ' + mid.toFixed(1) + ', ' +
        tx.toFixed(1) + ' ' + ty.toFixed(1);
    }

    destroy() {
      this.stage.classList.remove('scene-tree');
      super.destroy();
    }
  }

  class BarsScene extends NodeScene {
    constructor(stage, solution) {
      super(stage, solution);
      stage.classList.add('scene-bars');
      this.waterEls = new Map();
      var width = solution.scene && solution.scene.barWidth;
      if (width != null) {
        this.nodeDefs.forEach(function (def) {
          var el = this.nodeEls[def.id];
          if (el) el.style.width = width + '%';
        }, this);
      }
    }

    waterWidth() {
      var scene = this.scene || {};
      if (scene.waterWidth != null) return scene.waterWidth;
      if (scene.barWidth != null) return scene.barWidth;
      return 14;
    }

    render(state) {
      var scene = this.scene || {};
      var baseline = scene.baseline != null ? scene.baseline : 74;
      var topReserve = scene.topReserve != null ? scene.topReserve : 18;
      var maxValue = 0;
      var self = this;
      var shortIds = [];

      this.nodeDefs.forEach(function (def) {
        var value = Number(def.value);
        if (isFinite(value) && value > maxValue) maxValue = value;
      });

      var nodes = {};
      Object.keys(state.nodes || {}).forEach(function (id) {
        var data = state.nodes[id];
        var def = this.nodeDefs.find(function (n) { return n.id === id; });
        var value = def ? Number(def.value) : 0;
        if (!isFinite(value) || value < 0) value = 0;
        var heightPct = maxValue > 0 ? (value / maxValue) * (baseline - topReserve) : 0;
        heightPct = Math.max(1.6, heightPct);
        if (heightPct < 9) shortIds.push(id);
        nodes[id] = { x: data.x, y: baseline - heightPct / 2, state: data.state };
        var el = this.nodeEls[id];
        if (el) el.style.height = heightPct.toFixed(2) + '%';
      }, this);

      var merged = {};
      Object.keys(state).forEach(function (key) { merged[key] = state[key]; });
      merged.nodes = nodes;
      super.render(merged);

      shortIds.forEach(function (id) {
        if (self.nodeEls[id]) self.nodeEls[id].classList.add('bar-short');
      });

      this.renderWater(state, maxValue, baseline, topReserve);
    }

    renderWater(state, maxValue, baseline, topReserve) {
      var water = state.water || {};
      var width = this.waterWidth();
      var range = baseline - topReserve;
      var self = this;

      this.nodeDefs.forEach(function (def) {
        var el = self.waterEls.get(def.id);
        if (!el) {
          el = document.createElement('div');
          el.className = 'bar-water';
          el.style.width = width + '%';
          self.stage.appendChild(el);
          self.waterEls.set(def.id, el);
        }

        var value = Number(def.value);
        if (!isFinite(value) || value < 0) value = 0;
        var level = water[def.id] != null ? Number(water[def.id]) : NaN;
        var fill = isFinite(level) ? Math.max(0, level - value) : 0;
        var data = state.nodes && state.nodes[def.id];

        if (maxValue <= 0 || fill <= 0 || !data) {
          el.style.opacity = '0';
          return;
        }

        el.style.left = data.x + '%';
        el.style.top = (baseline - ((value + fill) / maxValue) * range) + '%';
        el.style.height = ((fill / maxValue) * range) + '%';
        el.style.opacity = '1';
      });
    }

    destroy() {
      this.stage.classList.remove('scene-bars');
      this.waterEls.clear();
      super.destroy();
    }
  }

  var SCENE_RENDERERS = {
    'linked-list': NodeScene,
    'array': NodeScene,
    'binary-tree': TreeScene,
    'bars': BarsScene
  };

  /* ───────────────── Page controller ───────────────── */

  var tabsEl = document.getElementById('tabs');
  var caseBarEl = document.getElementById('caseBar');
  var caseScrollerEl = document.getElementById('caseScroller');
  var caseOptionsEl = document.getElementById('caseOptions');
  var casePrevEl = document.getElementById('casePrev');
  var caseNextEl = document.getElementById('caseNext');
  var exampleLabelEl = document.getElementById('exampleLabel');
  var exampleInputEl = document.getElementById('exampleInput');
  var exampleOutputEl = document.getElementById('exampleOutput');
  var stageEl = document.getElementById('stage');
  var methodNumEl = document.getElementById('methodNum');
  var methodTitleEl = document.getElementById('methodTitle');
  var methodSubEl = document.getElementById('methodSub');
  var stepPillEl = document.getElementById('stepPill');
  var explainEl = document.getElementById('explain');
  var codeLinesEl = document.getElementById('codeLines');
  var codeBodyEl = document.getElementById('codeBody');
  var fileMethodEl = document.getElementById('fileMethod');
  var metaTimeEl = document.getElementById('metaTime');
  var metaSpaceEl = document.getElementById('metaSpace');
  var metaIdeaEl = document.getElementById('metaIdea');
  var playIconEl = document.getElementById('playIcon');
  var playLabelEl = document.getElementById('playLabel');
  var progressFill = document.getElementById('progressFill');
  var progressTrack = document.getElementById('progressTrack');
  var btnReset = document.getElementById('btnReset');
  var btnPrev = document.getElementById('btnPrev');
  var btnPlay = document.getElementById('btnPlay');
  var btnNext = document.getElementById('btnNext');

  var tabEls = tabsEl ? Array.from(tabsEl.querySelectorAll('.tab')) : [];
  var solutionIndex = 0;
  var caseIndex = 0;
  var stepIndex = 0;
  var view = null;
  var playing = false;
  var playTimer = null;
  var fitRaf = null;

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function currentSolution() {
    return solutions[solutionIndex];
  }

  function currentCases() {
    return currentSolution().cases;
  }

  function clampCaseIndex() {
    var count = currentCases().length;
    if (caseIndex >= count) caseIndex = count - 1;
    if (caseIndex < 0) caseIndex = 0;
  }

  function currentCase() {
    clampCaseIndex();
    return currentCases()[caseIndex];
  }

  function updateExample() {
    var cases = currentCases();
    var item = currentCase();
    if (exampleLabelEl) exampleLabelEl.textContent = cases.length > 1 ? '用例 ' + (caseIndex + 1) : '示例';
    if (exampleInputEl) exampleInputEl.textContent = item.input || '';
    if (exampleOutputEl) {
      exampleOutputEl.textContent = item.output || '';
      exampleOutputEl.classList.toggle('is-false', item.output === 'false');
    }
  }

  function updateCaseScroll() {
    if (!caseOptionsEl || !caseScrollerEl) return;
    var max = caseOptionsEl.scrollWidth - caseOptionsEl.clientWidth;
    var left = caseOptionsEl.scrollLeft;
    var canLeft = max > 2 && left > 2;
    var canRight = max > 2 && left < max - 2;
    caseScrollerEl.classList.toggle('can-left', canLeft);
    caseScrollerEl.classList.toggle('can-right', canRight);
    if (casePrevEl) casePrevEl.disabled = !canLeft;
    if (caseNextEl) caseNextEl.disabled = !canRight;
  }

  function scrollCases(dir) {
    if (!caseOptionsEl) return;
    var amount = Math.max(140, Math.round(caseOptionsEl.clientWidth * 0.72));
    caseOptionsEl.scrollBy({ left: dir * amount, behavior: 'smooth' });
  }

  function revealActiveCase() {
    if (!caseOptionsEl) return;
    var active = caseOptionsEl.querySelector('.case-option.active');
    if (!active) return;
    if (caseOptionsEl.scrollWidth <= caseOptionsEl.clientWidth + 2) return;
    active.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }

  function onCaseWheel(e) {
    if (!caseOptionsEl) return;
    var max = caseOptionsEl.scrollWidth - caseOptionsEl.clientWidth;
    if (max <= 1) return;
    var delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (!delta) return;
    var unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? caseOptionsEl.clientWidth : 1);
    e.preventDefault();
    caseOptionsEl.scrollLeft += delta * unit;
  }

  function renderCaseBar() {
    if (!caseBarEl || !caseOptionsEl) return;
    var cases = currentCases();
    if (cases.length <= 1) {
      caseBarEl.hidden = true;
      caseOptionsEl.innerHTML = '';
      updateExample();
      return;
    }
    caseBarEl.hidden = false;
    caseOptionsEl.innerHTML = cases.map(function (item, index) {
      var active = index === caseIndex;
      return '<button class="case-option' + (active ? ' active' : '') + '" role="tab" aria-selected="' + active + '" data-case-index="' + index + '" id="case-' + index + '" tabindex="' + (active ? 0 : -1) + '">' +
        '<span class="case-num">' + (index + 1) + '</span>' +
        '<span class="case-main"><b>' + escapeHtml(item.input || '') + '</b><small>' + escapeHtml(item.label || ('用例 ' + (index + 1))) + '</small></span>' +
        '<span class="case-out' + (item.output === 'false' ? ' is-false' : '') + '">' + escapeHtml(item.output || '') + '</span>' +
      '</button>';
    }).join('');
    updateExample();
    requestAnimationFrame(function () {
      updateCaseScroll();
      revealActiveCase();
    });
  }

  function updatePlayButton() {
    var last = currentCase().states.length - 1;
    if (playing) {
      playIconEl.innerHTML = ICONS.pause;
      playLabelEl.textContent = '暂停';
    } else if (stepIndex >= last) {
      playIconEl.innerHTML = ICONS.replay;
      playLabelEl.textContent = '重播';
    } else {
      playIconEl.innerHTML = ICONS.play;
      playLabelEl.textContent = '播放';
    }
  }

  function updateControls() {
    var states = currentCase().states;
    var last = states.length - 1;
    stepPillEl.innerHTML = '步骤 <b>' + pad(stepIndex + 1) + '</b> / ' + pad(states.length);
    btnPrev.disabled = stepIndex <= 0;
    btnNext.disabled = stepIndex >= last;
    var pct = last === 0 ? 0 : Math.round((stepIndex / last) * 100);
    progressFill.style.width = pct + '%';
    progressTrack.setAttribute('aria-valuenow', pct);
    updatePlayButton();
  }

  function ensureActiveLineVisible() {
    var active = codeLinesEl.querySelector('.code-line.active');
    if (!active) return;
    var bodyRect = codeBodyEl.getBoundingClientRect();
    var lineRect = active.getBoundingClientRect();
    var pad = 6;
    if (lineRect.top < bodyRect.top + pad) {
      codeBodyEl.scrollTop -= bodyRect.top + pad - lineRect.top;
    } else if (lineRect.bottom > bodyRect.bottom - pad) {
      codeBodyEl.scrollTop += lineRect.bottom - bodyRect.bottom + pad;
    }
  }

  function highlightCode(lines) {
    var wanted = new Set(lines || []);
    codeLinesEl.querySelectorAll('.code-line').forEach(function (el) {
      el.classList.toggle('active', wanted.has(Number(el.dataset.line)));
    });
    ensureActiveLineVisible();
  }

  function applyStep(index) {
    var states = currentCase().states;
    stepIndex = Math.max(0, Math.min(index, states.length - 1));
    var state = states[stepIndex];
    if (view) view.render(state);
    explainEl.innerHTML = state.explain;
    highlightCode(state.line);
    updateControls();
  }

  function stopPlayback() {
    playing = false;
    if (playTimer) {
      clearTimeout(playTimer);
      playTimer = null;
    }
    updatePlayButton();
  }

  function startPlayback(delay) {
    if (playing) return;
    var states = currentCase().states;
    var last = states.length - 1;
    if (stepIndex >= last) applyStep(0);
    playing = true;
    updatePlayButton();
    if (playTimer) clearTimeout(playTimer);

    var tick = function () {
      if (!playing) return;
      var lastNow = currentCase().states.length - 1;
      if (stepIndex >= lastNow) {
        stopPlayback();
        return;
      }
      applyStep(stepIndex + 1);
      if (stepIndex >= lastNow) {
        stopPlayback();
        return;
      }
      playTimer = setTimeout(tick, currentSolution().speed || 900);
    };

    playTimer = setTimeout(tick, delay == null ? 100 : delay);
  }

  function renderCode(solution) {
    codeLinesEl.innerHTML = solution.code.map(function (line, index) {
      return '<div class="code-line" data-line="' + (index + 1) + '">' +
        '<span class="ln">' + (index + 1) + '</span>' +
        '<span class="ct">' + highlightJava(line) + '</span>' +
      '</div>';
    }).join('');
    codeBodyEl.scrollTop = 0;
    fitCode();
  }

  function fitCode() {
    if (fitRaf) cancelAnimationFrame(fitRaf);
    fitRaf = requestAnimationFrame(function () {
      var solution = currentSolution();
      if (!solution) return;
      var lines = solution.code.length;
      var maxChar = Math.max.apply(null, solution.code.map(function (line) { return line.length; }).concat([1]));
      var availH = Math.max(90, codeBodyEl.clientHeight - 12);
      var availW = Math.max(140, codeBodyEl.clientWidth - 60);

      var lh = Math.min(30, availH / lines);
      var fs = Math.min(14.5, lh / 1.9);
      fs = Math.min(fs, availW / (maxChar * 0.62));
      fs = Math.max(9.2, fs);
      lh = Math.min(lh, fs * 2.05);
      lh = Math.max(fs + 4.2, lh);

      codeLinesEl.style.setProperty('--code-fs', fs.toFixed(2) + 'px');
      codeLinesEl.style.setProperty('--code-lh', lh.toFixed(2) + 'px');
      ensureActiveLineVisible();
    });
  }

  function mountCurrentCase() {
    if (view) {
      view.destroy();
      view = null;
    }
    var solution = currentSolution();
    var caseData = currentCase();
    var Renderer = SCENE_RENDERERS[caseData.scene.type];
    if (!Renderer) {
      stageEl.innerHTML = '<div class="scene-error">暂不支持的动画类型：' + escapeHtml(caseData.scene.type) + '</div>';
      return;
    }
    view = new Renderer(stageEl, { scene: caseData.scene, legend: solution.legend });
    applyStep(0);
  }

  function selectSolution(index) {
    stopPlayback();

    solutionIndex = index;
    stepIndex = 0;
    clampCaseIndex();
    var solution = currentSolution();

    tabEls.forEach(function (el, i) {
      var active = i === index;
      el.classList.toggle('active', active);
      el.setAttribute('aria-selected', String(active));
      el.tabIndex = active ? 0 : -1;
    });

    methodNumEl.textContent = solution.num;
    methodTitleEl.textContent = solution.title;
    methodSubEl.textContent = solution.sub;
    fileMethodEl.textContent = solution.file;
    metaTimeEl.textContent = solution.time;
    metaSpaceEl.textContent = solution.space;
    metaIdeaEl.textContent = solution.idea;

    renderCode(solution);
    renderCaseBar();
    mountCurrentCase();
    fitCode();
  }

  function selectCase(index) {
    if (index === caseIndex) return;
    stopPlayback();
    caseIndex = index;
    clampCaseIndex();
    stepIndex = 0;
    renderCaseBar();
    mountCurrentCase();
  }

  function manualStep(delta) {
    stopPlayback();
    applyStep(stepIndex + delta);
  }

  if (btnPrev) btnPrev.addEventListener('click', function () { manualStep(-1); });
  if (btnNext) btnNext.addEventListener('click', function () { manualStep(1); });
  if (btnReset) {
    btnReset.addEventListener('click', function () {
      stopPlayback();
      applyStep(0);
    });
  }
  if (btnPlay) {
    btnPlay.addEventListener('click', function () {
      if (playing) stopPlayback();
      else startPlayback(100);
    });
  }

  tabEls.forEach(function (el) {
    el.addEventListener('click', function () {
      selectSolution(Number(el.dataset.index));
    });
  });

  if (tabsEl) {
    tabsEl.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var next = e.key === 'ArrowRight'
        ? (solutionIndex + 1) % solutions.length
        : (solutionIndex - 1 + solutions.length) % solutions.length;
      selectSolution(next);
      tabEls[next].focus();
    });
  }

  if (caseOptionsEl) {
    caseOptionsEl.addEventListener('scroll', updateCaseScroll, { passive: true });
    caseOptionsEl.addEventListener('wheel', onCaseWheel, { passive: false });
    caseOptionsEl.addEventListener('click', function (e) {
      var target = e.target && e.target.closest ? e.target.closest('.case-option') : null;
      if (!target) return;
      selectCase(Number(target.dataset.caseIndex));
    });
    caseOptionsEl.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var count = currentCases().length;
      var next = e.key === 'ArrowRight'
        ? (caseIndex + 1) % count
        : (caseIndex - 1 + count) % count;
      selectCase(next);
      var el = caseOptionsEl.querySelector('[data-case-index="' + next + '"]');
      if (el) el.focus();
    });
  }

  if (casePrevEl) {
    casePrevEl.addEventListener('click', function () { scrollCases(-1); });
  }
  if (caseNextEl) {
    caseNextEl.addEventListener('click', function () { scrollCases(1); });
  }

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (playing) stopPlayback();
      else startPlayback(100);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      manualStep(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      manualStep(-1);
    }
  });

  var resizeRaf = null;
  window.addEventListener('resize', function () {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      fitCode();
      updateCaseScroll();
      if (view) {
        view.updateGeometry();
        view.follow(120);
      }
    });
  });

  if (typeof ResizeObserver !== 'undefined') {
    var codeRo = new ResizeObserver(function () { fitCode(); });
    codeRo.observe(codeBodyEl);
  }

  selectSolution(0);
})();
