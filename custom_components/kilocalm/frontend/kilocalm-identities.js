const H = globalThis, Q = H.ShadowRoot && (H.ShadyCSS === void 0 || H.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, X = /* @__PURE__ */ Symbol(), ne = /* @__PURE__ */ new WeakMap();
let ye = class {
  constructor(e, t, i) {
    if (this._$cssResult$ = !0, i !== X) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (Q && e === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (e = ne.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && ne.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const Se = (s) => new ye(typeof s == "string" ? s : s + "", void 0, X), ve = (s, ...e) => {
  const t = s.length === 1 ? s[0] : e.reduce((i, r, n) => i + ((o) => {
    if (o._$cssResult$ === !0) return o.cssText;
    if (typeof o == "number") return o;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + o + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(r) + s[n + 1], s[0]);
  return new ye(t, s, X);
}, Ee = (s, e) => {
  if (Q) s.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const i = document.createElement("style"), r = H.litNonce;
    r !== void 0 && i.setAttribute("nonce", r), i.textContent = t.cssText, s.appendChild(i);
  }
}, oe = Q ? (s) => s : (s) => s instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const i of e.cssRules) t += i.cssText;
  return Se(t);
})(s) : s;
const { is: De, defineProperty: Pe, getOwnPropertyDescriptor: Ie, getOwnPropertyNames: Me, getOwnPropertySymbols: Te, getPrototypeOf: Ke } = Object, B = globalThis, ae = B.trustedTypes, Re = ae ? ae.emptyScript : "", Ne = B.reactiveElementPolyfillSupport, T = (s, e) => s, L = { toAttribute(s, e) {
  switch (e) {
    case Boolean:
      s = s ? Re : null;
      break;
    case Object:
    case Array:
      s = s == null ? s : JSON.stringify(s);
  }
  return s;
}, fromAttribute(s, e) {
  let t = s;
  switch (e) {
    case Boolean:
      t = s !== null;
      break;
    case Number:
      t = s === null ? null : Number(s);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(s);
      } catch {
        t = null;
      }
  }
  return t;
} }, Y = (s, e) => !De(s, e), le = { attribute: !0, type: String, converter: L, reflect: !1, useDefault: !1, hasChanged: Y };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), B.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let S = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = le) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const i = /* @__PURE__ */ Symbol(), r = this.getPropertyDescriptor(e, i, t);
      r !== void 0 && Pe(this.prototype, e, r);
    }
  }
  static getPropertyDescriptor(e, t, i) {
    const { get: r, set: n } = Ie(this.prototype, e) ?? { get() {
      return this[t];
    }, set(o) {
      this[t] = o;
    } };
    return { get: r, set(o) {
      const d = r?.call(this);
      n?.call(this, o), this.requestUpdate(e, d, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? le;
  }
  static _$Ei() {
    if (this.hasOwnProperty(T("elementProperties"))) return;
    const e = Ke(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(T("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(T("properties"))) {
      const t = this.properties, i = [...Me(t), ...Te(t)];
      for (const r of i) this.createProperty(r, t[r]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [i, r] of t) this.elementProperties.set(i, r);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const r = this._$Eu(t, i);
      r !== void 0 && this._$Eh.set(r, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const r of i) t.unshift(oe(r));
    } else e !== void 0 && t.push(oe(e));
    return t;
  }
  static _$Eu(e, t) {
    const i = t.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
    for (const i of t.keys()) this.hasOwnProperty(i) && (e.set(i, this[i]), delete this[i]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Ee(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, i) {
    this._$AK(e, i);
  }
  _$ET(e, t) {
    const i = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, i);
    if (r !== void 0 && i.reflect === !0) {
      const n = (i.converter?.toAttribute !== void 0 ? i.converter : L).toAttribute(t, i.type);
      this._$Em = e, n == null ? this.removeAttribute(r) : this.setAttribute(r, n), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const i = this.constructor, r = i._$Eh.get(e);
    if (r !== void 0 && this._$Em !== r) {
      const n = i.getPropertyOptions(r), o = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : L;
      this._$Em = r;
      const d = o.fromAttribute(t, n.type);
      this[r] = d ?? this._$Ej?.get(r) ?? d, this._$Em = null;
    }
  }
  requestUpdate(e, t, i, r = !1, n) {
    if (e !== void 0) {
      const o = this.constructor;
      if (r === !1 && (n = this[e]), i ??= o.getPropertyOptions(e), !((i.hasChanged ?? Y)(n, t) || i.useDefault && i.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(o._$Eu(e, i)))) return;
      this.C(e, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: i, reflect: r, wrapped: n }, o) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, o ?? t ?? this[e]), n !== !0 || o !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (t = void 0), this._$AL.set(e, t)), r === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (t) {
      Promise.reject(t);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [r, n] of this._$Ep) this[r] = n;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [r, n] of i) {
        const { wrapped: o } = n, d = this[r];
        o !== !0 || this._$AL.has(r) || d === void 0 || this.C(r, void 0, n, d);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (i) {
      throw e = !1, this._$EM(), i;
    }
    e && this._$AE(t);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((t) => t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((t) => this._$ET(t, this[t])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
S.elementStyles = [], S.shadowRootOptions = { mode: "open" }, S[T("elementProperties")] = /* @__PURE__ */ new Map(), S[T("finalized")] = /* @__PURE__ */ new Map(), Ne?.({ ReactiveElement: S }), (B.reactiveElementVersions ??= []).push("2.1.2");
const ee = globalThis, de = (s) => s, j = ee.trustedTypes, ce = j ? j.createPolicy("lit-html", { createHTML: (s) => s }) : void 0, $e = "$lit$", $ = `lit$${Math.random().toFixed(9).slice(2)}$`, be = "?" + $, Oe = `<${be}>`, A = document, K = () => A.createComment(""), R = (s) => s === null || typeof s != "object" && typeof s != "function", te = Array.isArray, Ue = (s) => te(s) || typeof s?.[Symbol.iterator] == "function", V = `[ 	
\f\r]`, M = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, he = /-->/g, ue = />/g, w = RegExp(`>|${V}(?:([^\\s"'>=/]+)(${V}*=${V}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), pe = /'/g, fe = /"/g, we = /^(?:script|style|textarea|title)$/i, ze = (s) => (e, ...t) => ({ _$litType$: s, strings: e, values: t }), c = ze(1), D = /* @__PURE__ */ Symbol.for("lit-noChange"), h = /* @__PURE__ */ Symbol.for("lit-nothing"), _e = /* @__PURE__ */ new WeakMap(), x = A.createTreeWalker(A, 129);
function xe(s, e) {
  if (!te(s) || !s.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return ce !== void 0 ? ce.createHTML(e) : e;
}
const He = (s, e) => {
  const t = s.length - 1, i = [];
  let r, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", o = M;
  for (let d = 0; d < t; d++) {
    const l = s[d];
    let u, _, p = -1, y = 0;
    for (; y < l.length && (o.lastIndex = y, _ = o.exec(l), _ !== null); ) y = o.lastIndex, o === M ? _[1] === "!--" ? o = he : _[1] !== void 0 ? o = ue : _[2] !== void 0 ? (we.test(_[2]) && (r = RegExp("</" + _[2], "g")), o = w) : _[3] !== void 0 && (o = w) : o === w ? _[0] === ">" ? (o = r ?? M, p = -1) : _[1] === void 0 ? p = -2 : (p = o.lastIndex - _[2].length, u = _[1], o = _[3] === void 0 ? w : _[3] === '"' ? fe : pe) : o === fe || o === pe ? o = w : o === he || o === ue ? o = M : (o = w, r = void 0);
    const v = o === w && s[d + 1].startsWith("/>") ? " " : "";
    n += o === M ? l + Oe : p >= 0 ? (i.push(u), l.slice(0, p) + $e + l.slice(p) + $ + v) : l + $ + (p === -2 ? d : v);
  }
  return [xe(s, n + (s[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class N {
  constructor({ strings: e, _$litType$: t }, i) {
    let r;
    this.parts = [];
    let n = 0, o = 0;
    const d = e.length - 1, l = this.parts, [u, _] = He(e, t);
    if (this.el = N.createElement(u, i), x.currentNode = this.el.content, t === 2 || t === 3) {
      const p = this.el.content.firstChild;
      p.replaceWith(...p.childNodes);
    }
    for (; (r = x.nextNode()) !== null && l.length < d; ) {
      if (r.nodeType === 1) {
        if (r.hasAttributes()) for (const p of r.getAttributeNames()) if (p.endsWith($e)) {
          const y = _[o++], v = r.getAttribute(p).split($), U = /([.?@])?(.*)/.exec(y);
          l.push({ type: 1, index: n, name: U[2], strings: v, ctor: U[1] === "." ? je : U[1] === "?" ? Be : U[1] === "@" ? Fe : F }), r.removeAttribute(p);
        } else p.startsWith($) && (l.push({ type: 6, index: n }), r.removeAttribute(p));
        if (we.test(r.tagName)) {
          const p = r.textContent.split($), y = p.length - 1;
          if (y > 0) {
            r.textContent = j ? j.emptyScript : "";
            for (let v = 0; v < y; v++) r.append(p[v], K()), x.nextNode(), l.push({ type: 2, index: ++n });
            r.append(p[y], K());
          }
        }
      } else if (r.nodeType === 8) if (r.data === be) l.push({ type: 2, index: n });
      else {
        let p = -1;
        for (; (p = r.data.indexOf($, p + 1)) !== -1; ) l.push({ type: 7, index: n }), p += $.length - 1;
      }
      n++;
    }
  }
  static createElement(e, t) {
    const i = A.createElement("template");
    return i.innerHTML = e, i;
  }
}
function P(s, e, t = s, i) {
  if (e === D) return e;
  let r = i !== void 0 ? t._$Co?.[i] : t._$Cl;
  const n = R(e) ? void 0 : e._$litDirective$;
  return r?.constructor !== n && (r?._$AO?.(!1), n === void 0 ? r = void 0 : (r = new n(s), r._$AT(s, t, i)), i !== void 0 ? (t._$Co ??= [])[i] = r : t._$Cl = r), r !== void 0 && (e = P(s, r._$AS(s, e.values), r, i)), e;
}
class Le {
  constructor(e, t) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: t }, parts: i } = this._$AD, r = (e?.creationScope ?? A).importNode(t, !0);
    x.currentNode = r;
    let n = x.nextNode(), o = 0, d = 0, l = i[0];
    for (; l !== void 0; ) {
      if (o === l.index) {
        let u;
        l.type === 2 ? u = new O(n, n.nextSibling, this, e) : l.type === 1 ? u = new l.ctor(n, l.name, l.strings, this, e) : l.type === 6 && (u = new We(n, this, e)), this._$AV.push(u), l = i[++d];
      }
      o !== l?.index && (n = x.nextNode(), o++);
    }
    return x.currentNode = A, r;
  }
  p(e) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, t), t += i.strings.length - 2) : i._$AI(e[t])), t++;
  }
}
class O {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, i, r) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = i, this.options = r, this._$Cv = r?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const t = this._$AM;
    return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, t = this) {
    e = P(this, e, t), R(e) ? e === h || e == null || e === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : e !== this._$AH && e !== D && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Ue(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== h && R(this._$AH) ? this._$AA.nextSibling.data = e : this.T(A.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: i } = e, r = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = N.createElement(xe(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === r) this._$AH.p(t);
    else {
      const n = new Le(r, this), o = n.u(this.options);
      n.p(t), this.T(o), this._$AH = n;
    }
  }
  _$AC(e) {
    let t = _e.get(e.strings);
    return t === void 0 && _e.set(e.strings, t = new N(e)), t;
  }
  k(e) {
    te(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, r = 0;
    for (const n of e) r === t.length ? t.push(i = new O(this.O(K()), this.O(K()), this, this.options)) : i = t[r], i._$AI(n), r++;
    r < t.length && (this._$AR(i && i._$AB.nextSibling, r), t.length = r);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const i = de(e).nextSibling;
      de(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class F {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, i, r, n) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = n, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = h;
  }
  _$AI(e, t = this, i, r) {
    const n = this.strings;
    let o = !1;
    if (n === void 0) e = P(this, e, t, 0), o = !R(e) || e !== this._$AH && e !== D, o && (this._$AH = e);
    else {
      const d = e;
      let l, u;
      for (e = n[0], l = 0; l < n.length - 1; l++) u = P(this, d[i + l], t, l), u === D && (u = this._$AH[l]), o ||= !R(u) || u !== this._$AH[l], u === h ? e = h : e !== h && (e += (u ?? "") + n[l + 1]), this._$AH[l] = u;
    }
    o && !r && this.j(e);
  }
  j(e) {
    e === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class je extends F {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === h ? void 0 : e;
  }
}
class Be extends F {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== h);
  }
}
class Fe extends F {
  constructor(e, t, i, r, n) {
    super(e, t, i, r, n), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = P(this, e, t, 0) ?? h) === D) return;
    const i = this._$AH, r = e === h && i !== h || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, n = e !== h && (i === h || r);
    r && this.element.removeEventListener(this.name, this, i), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class We {
  constructor(e, t, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    P(this, e);
  }
}
const Ve = ee.litHtmlPolyfillSupport;
Ve?.(N, O), (ee.litHtmlVersions ??= []).push("3.3.3");
const qe = (s, e, t) => {
  const i = t?.renderBefore ?? e;
  let r = i._$litPart$;
  if (r === void 0) {
    const n = t?.renderBefore ?? null;
    i._$litPart$ = r = new O(e.insertBefore(K(), n), n, void 0, t ?? {});
  }
  return r._$AI(s), r;
};
const ie = globalThis;
class E extends S {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = qe(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return D;
  }
}
E._$litElement$ = !0, E.finalized = !0, ie.litElementHydrateSupport?.({ LitElement: E });
const Ge = ie.litElementPolyfillSupport;
Ge?.({ LitElement: E });
(ie.litElementVersions ??= []).push("4.2.2");
const Ze = { attribute: !0, type: String, converter: L, reflect: !1, hasChanged: Y }, Je = (s = Ze, e, t) => {
  const { kind: i, metadata: r } = t;
  let n = globalThis.litPropertyMetadata.get(r);
  if (n === void 0 && globalThis.litPropertyMetadata.set(r, n = /* @__PURE__ */ new Map()), i === "setter" && ((s = Object.create(s)).wrapped = !0), n.set(t.name, s), i === "accessor") {
    const { name: o } = t;
    return { set(d) {
      const l = e.get.call(this);
      e.set.call(this, d), this.requestUpdate(o, l, s, !0, d);
    }, init(d) {
      return d !== void 0 && this.C(o, void 0, s, d), d;
    } };
  }
  if (i === "setter") {
    const { name: o } = t;
    return function(d) {
      const l = this[o];
      e.call(this, d), this.requestUpdate(o, l, s, !0, d);
    };
  }
  throw Error("Unsupported decorator location: " + i);
};
function se(s) {
  return (e, t) => typeof t == "object" ? Je(s, e, t) : ((i, r, n) => {
    const o = r.hasOwnProperty(n);
    return r.constructor.createProperty(n, i), o ? Object.getOwnPropertyDescriptor(r, n) : void 0;
  })(s, e, t);
}
function m(s) {
  return se({ ...s, state: !0, attribute: !1 });
}
const Qe = (s, e, t) => (t.configurable = !0, t.enumerable = !0, Reflect.decorate && typeof e != "object" && Object.defineProperty(s, e, t), t);
function Xe(s, e) {
  return (t, i, r) => {
    const n = (o) => o.renderRoot?.querySelector(s) ?? null;
    return Qe(t, i, { get() {
      return n(this);
    } });
  };
}
const Ae = {
  "card.title": "KiloCalm identities",
  "card.loading": "Loading identities…",
  "card.empty": "No KiloCalm accounts yet",
  "card.empty_hint": "Add the KiloCalm integration and configure an API key.",
  "card.no_person": "No KiloCalm account linked to your user",
  "card.no_person_hint": "Link a KiloCalm account to your person in Settings → Devices & services → KiloCalm.",
  "card.error": "Could not load identities",
  "card.retry": "Retry",
  "card.open_settings": "Open settings",
  "card.demo": "Demo",
  "card.weight": "Weight",
  "card.body_fat": "Body fat",
  "card.gender": "Gender",
  "card.height": "Height",
  "card.goal": "Goal",
  "card.activity": "Activity",
  "card.targets": "Targets",
  "card.today": "Today",
  "card.calories": "Calories",
  "card.protein": "Protein",
  "card.carbs": "Carbs",
  "card.fat": "Fat",
  "card.water": "Water",
  "card.fiber": "Fiber",
  "card.steps": "Steps",
  "card.sleep": "Sleep",
  "card.fasting": "Fasting",
  "card.fasting_active": "Fasting active",
  "card.trend": "Trend (7 days)",
  "card.open_view": "Open personal view",
  "card.close": "Close",
  "card.unavailable": "Profile unavailable",
  "card.onboarding_incomplete": "Profile incomplete",
  "card.no_targets": "No targets",
  "label.gender.male": "Male",
  "label.gender.female": "Female",
  "label.goal.lose_weight": "Lose weight",
  "label.goal.build_muscle": "Build muscle",
  "label.goal.healthy_lifestyle": "Healthy lifestyle",
  "label.activity.sedentary": "Sedentary",
  "label.activity.light": "Light",
  "label.activity.moderate": "Moderate",
  "label.activity.active": "Active",
  "editor.title": "KiloCalm identities",
  "editor.description": "Show one or more KiloCalm base identities.",
  "editor.layout": "Layout",
  "editor.compact": "Compact",
  "editor.detailed": "Detailed",
  "editor.columns": "Columns",
  "editor.auto": "Automatic",
  "editor.mode": "Mode",
  "editor.mode_list": "Selected identities",
  "editor.mode_current_user": "Current Home Assistant user",
  "editor.card_title": "Card title",
  "editor.identities": "Identities",
  "editor.selected": "Shown",
  "editor.available": "More accounts",
  "editor.add": "Add",
  "editor.remove": "Remove",
  "editor.move_up": "Move up",
  "editor.move_down": "Move down",
  "editor.no_identities": "No KiloCalm accounts found. Set up the integration first.",
  "editor.current_user_hint": "This mode shows the identity linked to the logged-in Home Assistant user. The selection below is ignored.",
  "editor.person": "Person",
  "editor.no_person": "No person linked",
  "editor.loading": "Loading accounts…",
  "editor.error": "Could not load accounts",
  "editor.retry": "Retry",
  "editor.source_fallback": "Demo data",
  "strategy.title": "KiloCalm identities",
  "strategy.overview": "Overview",
  "strategy.error": "The KiloCalm integration is not set up. Add it under Settings → Devices & services.",
  "strategy.macros_today": "Macros (today)",
  "strategy.fasting": "Fasting",
  "strategy.tracker": "Tracker",
  "strategy.add_water": "Add water (250 ml)"
}, Ye = {
  "card.title": "KiloCalm-Identitäten",
  "card.loading": "Identitäten werden geladen…",
  "card.empty": "Noch keine KiloCalm-Konten",
  "card.empty_hint": "Richte die KiloCalm-Integration ein und hinterlege einen API-Key.",
  "card.no_person": "Kein KiloCalm-Konto mit Deinem Benutzer verknüpft",
  "card.no_person_hint": "Verknüpfe ein KiloCalm-Konto unter Einstellungen → Geräte & Dienste → KiloCalm mit Deiner Person.",
  "card.error": "Identitäten konnten nicht geladen werden",
  "card.retry": "Erneut versuchen",
  "card.open_settings": "Einstellungen öffnen",
  "card.demo": "Demo",
  "card.weight": "Gewicht",
  "card.body_fat": "KFA",
  "card.gender": "Geschlecht",
  "card.height": "Größe",
  "card.goal": "Ziel",
  "card.activity": "Aktivität",
  "card.targets": "Ziele",
  "card.today": "Heute",
  "card.calories": "Kalorien",
  "card.protein": "Protein",
  "card.carbs": "Kohlenhydrate",
  "card.fat": "Fett",
  "card.water": "Wasser",
  "card.fiber": "Ballaststoffe",
  "card.steps": "Schritte",
  "card.sleep": "Schlaf",
  "card.fasting": "Essenspause",
  "card.fasting_active": "Essenspause aktiv",
  "card.trend": "Tendenz (7 Tage)",
  "card.open_view": "Persönliche Ansicht öffnen",
  "card.close": "Schließen",
  "card.unavailable": "Profil nicht verfügbar",
  "card.onboarding_incomplete": "Profil unvollständig",
  "card.no_targets": "Keine Ziele",
  "label.gender.male": "Männlich",
  "label.gender.female": "Weiblich",
  "label.goal.lose_weight": "Abnehmen",
  "label.goal.build_muscle": "Muskelaufbau",
  "label.goal.healthy_lifestyle": "Gesünder leben",
  "label.activity.sedentary": "Sitzend",
  "label.activity.light": "Leicht aktiv",
  "label.activity.moderate": "Moderat aktiv",
  "label.activity.active": "Sehr aktiv",
  "editor.title": "KiloCalm-Identitäten",
  "editor.description": "Zeige eine oder mehrere KiloCalm-Basisidentitäten an.",
  "editor.layout": "Darstellung",
  "editor.compact": "Kompakt",
  "editor.detailed": "Detailliert",
  "editor.columns": "Spalten",
  "editor.auto": "Automatisch",
  "editor.mode": "Modus",
  "editor.mode_list": "Ausgewählte Identitäten",
  "editor.mode_current_user": "Aktueller Home-Assistant-Benutzer",
  "editor.card_title": "Kartentitel",
  "editor.identities": "Identitäten",
  "editor.selected": "Angezeigt",
  "editor.available": "Weitere Konten",
  "editor.add": "Hinzufügen",
  "editor.remove": "Entfernen",
  "editor.move_up": "Nach oben",
  "editor.move_down": "Nach unten",
  "editor.no_identities": "Keine KiloCalm-Konten gefunden. Richte zuerst die Integration ein.",
  "editor.current_user_hint": "Dieser Modus zeigt die mit dem angemeldeten Home-Assistant-Benutzer verknüpfte Identität. Die Auswahl unten wird ignoriert.",
  "editor.person": "Person",
  "editor.no_person": "Keine Person verknüpft",
  "editor.loading": "Konten werden geladen…",
  "editor.error": "Konten konnten nicht geladen werden",
  "editor.retry": "Erneut versuchen",
  "editor.source_fallback": "Demo-Daten",
  "strategy.title": "KiloCalm-Identitäten",
  "strategy.overview": "Übersicht",
  "strategy.error": "Die KiloCalm-Integration ist nicht eingerichtet. Füge sie unter Einstellungen → Geräte & Dienste hinzu.",
  "strategy.macros_today": "Makros (Heute)",
  "strategy.fasting": "Essenspause",
  "strategy.tracker": "Basis-Tracker",
  "strategy.add_water": "Wasser hinzufügen (250 ml)"
}, et = {
  en: Ae,
  de: Ye
};
function re(s) {
  return (s.locale?.language || s.language || "en").toLowerCase().split(/[-_]/)[0] === "de" ? "de" : "en";
}
function a(s, e, t) {
  let i = et[re(s)][e] ?? Ae[e] ?? e;
  for (const [r, n] of Object.entries({}))
    i = i.split(`{${r}}`).join(String(n));
  return i;
}
function q(s, e, t) {
  return t ? a(s, `label.${e}.${t}`) : "";
}
function g(s, e, t = 0) {
  return new Intl.NumberFormat(re(s), {
    maximumFractionDigits: t,
    minimumFractionDigits: 0
  }).format(e);
}
function W(s, e) {
  return (s.config.unit_system?.[e] || "").toLowerCase();
}
function tt(s) {
  return s === "mi" || s === "yd" || s === "ft" || s === "in";
}
function it(s) {
  return s === "lb" || s === "oz" || s === "st";
}
function st(s, e) {
  if (e == null || !Number.isFinite(e)) return "–";
  const t = W(s, "mass");
  return t === "lb" ? `${g(s, e * 2.2046226218, 1)} lb` : t === "oz" ? `${g(s, e * 35.27396195, 1)} oz` : t === "st" ? `${g(s, e * 0.1574730444, 1)} st` : `${g(s, e, 1)} kg`;
}
function rt(s, e) {
  if (e == null || !Number.isFinite(e)) return "–";
  if (!tt(W(s, "length")))
    return `${g(s, e, 0)} cm`;
  const t = e / 2.54;
  let i = Math.floor(t / 12), r = Math.round(t - i * 12);
  return r === 12 && (i += 1, r = 0), `${i}' ${r}"`;
}
function nt(s, e) {
  return e == null || !Number.isFinite(e) ? "–" : `${g(s, e, 1)} %`;
}
function G(s, e) {
  if (e == null || !Number.isFinite(e)) return "–";
  const t = W(s, "volume");
  return t === "gal" ? `${g(s, e / 3785.411784, 2)} gal` : t === "fl_oz" ? `${g(s, e / 29.5735295625, 1)} fl oz` : t === "ml" ? `${g(s, e, 0)} ml` : `${g(s, e / 1e3, 2)} L`;
}
function z(s, e) {
  if (e == null || !Number.isFinite(e))
    return "–";
  const t = W(s, "mass");
  return it(t) ? `${g(s, e * 0.03527396195, 1)} oz` : `${g(s, e, 0)} g`;
}
function Z(s, e) {
  return e == null || !Number.isFinite(e) ? "–" : `${g(s, e, 0)} kcal`;
}
function ot(s, e) {
  return e == null || !Number.isFinite(e) ? "–" : g(s, e, 0);
}
function at(s, e) {
  if (e == null || !Number.isFinite(e))
    return "–";
  const t = Math.floor(e / 60), i = Math.round(e - t * 60);
  return t === 0 ? `${i} min` : `${t} h ${i} min`;
}
function lt(s, e) {
  if (!e) return "–";
  const t = new Date(e);
  return Number.isNaN(t.getTime()) ? "–" : t.toLocaleTimeString(re(s), {
    hour: "2-digit",
    minute: "2-digit"
  });
}
function dt(s) {
  const e = s.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return e.length === 0 ? "?" : e.map((t) => t[0]?.toUpperCase() ?? "").join("");
}
function f(s) {
  return s.user_id || s.entry_id;
}
function ct(s) {
  const e = s.user?.id;
  return e ? Object.values(s.states).filter(
    (t) => t.entity_id.startsWith("person.") && t.attributes.user_id === e
  ).map((t) => t.entity_id) : [];
}
function ke(s, e, t) {
  if ((e.mode ?? "list") === "current_user") {
    const d = new Set(ct(t));
    return s.filter(
      (l) => !!l.person_entity && d.has(l.person_entity)
    );
  }
  const i = e.identities;
  if (i === void 0) return s;
  const r = /* @__PURE__ */ new Map();
  for (const d of s)
    d.user_id && r.set(d.user_id, d), r.set(d.entry_id, d);
  const n = /* @__PURE__ */ new Set(), o = [];
  for (const d of i) {
    const l = r.get(d);
    if (!l) continue;
    const u = f(l);
    n.has(u) || (n.add(u), o.push(l));
  }
  return o;
}
function ht(s, e) {
  const t = new Set(e.map(f));
  return s.filter((i) => !t.has(f(i)));
}
function ge(s, e, t) {
  if (e === t || e < 0 || t < 0 || e >= s.length || t >= s.length)
    return s.slice();
  const i = s.slice(), [r] = i.splice(e, 1);
  return r === void 0 ? s.slice() : (i.splice(t, 0, r), i);
}
function ut(s) {
  return s === "auto" || s === void 0 || !Number.isFinite(s) ? "auto" : Math.min(6, Math.max(1, Math.round(s)));
}
function pt(s, e) {
  if (e.view_paths)
    return e.view_paths[f(s)] ?? e.view_paths[s.entry_id];
}
var ft = Object.defineProperty, k = (s, e, t, i) => {
  for (var r = void 0, n = s.length - 1, o; n >= 0; n--)
    (o = s[n]) && (r = o(e, t, r) || r);
  return r && ft(e, t, r), r;
};
class b extends E {
  constructor() {
    super(...arguments), this._identities = [], this._loading = !0, this._error = null, this._dialogIdentity = null, this._subscribed = !1;
  }
  setConfig(e) {
    if (!e || typeof e != "object")
      throw new Error("Invalid KiloCalm identities card configuration");
    this._config = {
      layout: "compact",
      columns: "auto",
      mode: "list",
      show_demo_badge: !0,
      ...e
    };
  }
  static getStubConfig() {
    return {
      layout: "compact",
      columns: "auto",
      mode: "list",
      show_demo_badge: !0
    };
  }
  static getConfigElement() {
    return document.createElement("kilocalm-identities-card-editor");
  }
  getCardSize() {
    return this._config?.layout === "detailed" ? 7 : 3;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6, min_rows: 2 };
  }
  connectedCallback() {
    super.connectedCallback(), this.hass && this._subscribe();
  }
  disconnectedCallback() {
    this._unsubscribe?.(), this._unsubscribe = void 0, this._subscribed = !1, super.disconnectedCallback();
  }
  updated(e) {
    e.has("hass") && this.hass && !this._subscribed && !this._error && this._subscribe(), e.has("_dialogIdentity") && this._syncDialog();
  }
  async _subscribe(e = !1) {
    if (!(!this.hass || this._subscribed && !e)) {
      this._unsubscribe?.(), this._subscribed = !0, this._loading = !0, this._error = null;
      try {
        const t = await this.hass.connection.subscribeMessage(
          (i) => {
            this._identities = i.identities ?? [], this._loading = !1;
          },
          { type: "kilocalm/identities/subscribe" }
        );
        if (!this.isConnected) {
          t(), this._subscribed = !1;
          return;
        }
        this._unsubscribe = t;
      } catch (t) {
        this._subscribed = !1, this._loading = !1, this._error = String(t);
      }
    }
  }
  _syncDialog() {
    this.updateComplete.then(() => {
      this._dialogIdentity ? this._dialog && !this._dialog.open && this._dialog.showModal() : this._dialog?.open && this._dialog.close();
    });
  }
  get _visibleIdentities() {
    return !this._config || !this.hass ? [] : ke(this._identities, this._config, this.hass);
  }
  render() {
    if (!this._config || !this.hass) return h;
    const e = this._visibleIdentities;
    return c`
      <ha-card>
        ${this._config.title ? c`<h1 class="card-header">${this._config.title}</h1>` : h}
        <div class="card-content">
          ${this._loading ? this._renderLoading() : this._error ? this._renderError() : this._renderBody(e)}
        </div>
      </ha-card>
      ${this._renderDialog()}
    `;
  }
  _renderLoading() {
    return c`
      <div class="state">
        <span class="spinner" aria-hidden="true"></span>
        <span>${a(this.hass, "card.loading")}</span>
      </div>
    `;
  }
  _renderError() {
    return c`
      <div class="state error">
        <span>${a(this.hass, "card.error")}</span>
        <button @click=${() => this._subscribe(!0)}>
          ${a(this.hass, "card.retry")}
        </button>
      </div>
    `;
  }
  _renderBody(e) {
    if (e.length === 0) {
      const r = {
        label: "card.open_settings",
        path: "/config/integrations/integration/kilocalm"
      };
      return (this._config?.mode ?? "list") === "current_user" ? this._renderState(
        "card.no_person",
        "card.no_person_hint",
        r
      ) : this._renderState("card.empty", "card.empty_hint", r);
    }
    const t = ut(this._config?.columns), i = t === "auto" ? "" : `--kc-columns: ${String(t)};`;
    return c`
      <div class="grid ${t === "auto" ? "auto" : "fixed"}" style=${i}>
        ${e.map((r) => this._renderTile(r))}
      </div>
    `;
  }
  _renderState(e, t, i) {
    return c`
      <div class="state empty">
        <strong>${a(this.hass, e)}</strong>
        <span>${a(this.hass, t)}</span>
        ${i ? c`<button @click=${() => this._navigate(i.path)}>
              ${a(this.hass, i.label)}
            </button>` : h}
      </div>
    `;
  }
  _renderTile(e) {
    return c`
      <div
        class="tile"
        role="button"
        tabindex="0"
        @click=${() => this._openDialog(e)}
        @keydown=${(t) => this._tileKeyDown(t, e)}
      >
        <div class="tile-head">
          ${this._renderAvatar(e)}
          <span class="tile-title">
            <span class="name">${e.name}</span>
            ${this._renderDemoBadge(e)}
          </span>
        </div>
        ${e.source === "unavailable" ? c`<p class="muted">${a(this.hass, "card.unavailable")}</p>` : h}
        ${(this._config?.layout ?? "compact") === "detailed" ? this._renderDetailed(e) : this._renderCompact(e)}
      </div>
    `;
  }
  _renderAvatar(e) {
    const i = (e.person_entity ? this.hass.states[e.person_entity] : void 0)?.attributes.entity_picture;
    return typeof i == "string" && i ? c`<img class="avatar" src=${i} alt="" />` : c`<span class="avatar initials">${dt(e.name)}</span>`;
  }
  _renderDemoBadge(e) {
    return e.source !== "fallback" || this._config?.show_demo_badge === !1 ? h : c`<span class="badge">${a(this.hass, "card.demo")}</span>`;
  }
  _renderCompact(e) {
    const t = e.targets ?? {};
    return c`
      <div class="primary">
        <div class="metric">
          <span class="value"
            >${st(this.hass, e.weight_kg)}</span
          >
          <span class="metric-label">${a(this.hass, "card.weight")}</span>
        </div>
        <div class="metric">
          <span class="value"
            >${nt(this.hass, e.body_fat_percent)}</span
          >
          <span class="metric-label">${a(this.hass, "card.body_fat")}</span>
        </div>
      </div>
      <div class="chips">
        ${t.calories_kcal != null ? this._renderChip(
      Z(this.hass, t.calories_kcal),
      a(this.hass, "card.calories")
    ) : h}
        ${t.protein_g != null ? this._renderChip(
      z(this.hass, t.protein_g),
      a(this.hass, "card.protein")
    ) : h}
        ${t.water_ml != null ? this._renderChip(
      G(this.hass, t.water_ml),
      a(this.hass, "card.water")
    ) : h}
      </div>
    `;
  }
  _renderChip(e, t) {
    return c`<span class="chip" title=${t}>${e}</span>`;
  }
  _renderDetailed(e) {
    return c`
      <div class="detail-grid">
        ${this._renderDetailRow(
      a(this.hass, "card.gender"),
      q(this.hass, "gender", e.gender) || "–"
    )}
        ${this._renderDetailRow(
      a(this.hass, "card.height"),
      rt(this.hass, e.height_cm)
    )}
        ${this._renderDetailRow(
      a(this.hass, "card.goal"),
      q(this.hass, "goal", e.goal_type) || "–"
    )}
        ${this._renderDetailRow(
      a(this.hass, "card.activity"),
      q(this.hass, "activity", e.activity_level) || "–"
    )}
      </div>

      <h3 class="section">${a(this.hass, "card.targets")}</h3>
      ${this._renderTargets(e)}

      <h3 class="section">${a(this.hass, "card.today")}</h3>
      ${this._renderToday(e)}
    `;
  }
  _renderTargets(e) {
    const t = e.targets ?? {}, i = [
      [a(this.hass, "card.calories"), Z(this.hass, t.calories_kcal)],
      [a(this.hass, "card.protein"), z(this.hass, t.protein_g)],
      [a(this.hass, "card.water"), G(this.hass, t.water_ml)],
      [a(this.hass, "card.fiber"), z(this.hass, t.fiber_g)],
      [a(this.hass, "card.steps"), ot(this.hass, t.steps)],
      [a(this.hass, "card.sleep"), at(this.hass, t.sleep_min)]
    ];
    return t.calories_kcal == null && t.protein_g == null && t.water_ml == null && t.fiber_g == null && t.steps == null && t.sleep_min == null ? c`<p class="muted">${a(this.hass, "card.no_targets")}</p>` : c`
      <div class="detail-grid">
        ${i.map(
      ([r, n]) => this._renderDetailRow(r, n)
    )}
      </div>
    `;
  }
  _renderToday(e) {
    const t = e.today ?? {};
    return c`
      <div class="detail-grid">
        ${this._renderDetailRow(
      a(this.hass, "card.water"),
      G(this.hass, t.water_ml)
    )}
        ${this._renderDetailRow(
      a(this.hass, "card.calories"),
      Z(this.hass, t.calories_kcal)
    )}
        ${this._renderDetailRow(
      a(this.hass, "card.protein"),
      z(this.hass, t.protein_g)
    )}
        ${this._renderDetailRow(
      a(this.hass, "card.fasting"),
      t.fasting_start ? lt(this.hass, t.fasting_start) : "–"
    )}
      </div>
    `;
  }
  _renderDetailRow(e, t) {
    return c`
      <div class="detail-row">
        <span class="detail-name">${e}</span>
        <span class="detail-value">${t}</span>
      </div>
    `;
  }
  _tileKeyDown(e, t) {
    (e.key === "Enter" || e.key === " ") && (e.preventDefault(), this._openDialog(t));
  }
  _openDialog(e) {
    this._dialogIdentity = e;
  }
  _closeDialog() {
    this._dialog?.close();
  }
  _renderDialog() {
    const e = this._dialogIdentity;
    if (!e || !this._config) return h;
    const t = pt(e, this._config);
    return c`
      <dialog
        @close=${() => {
      this._dialogIdentity = null;
    }}
      >
        <div class="dialog-content">
          <div class="dialog-head">
            <div class="tile-head">
              ${this._renderAvatar(e)}
              <span class="tile-title">
                <span class="name">${e.name}</span>
                ${this._renderDemoBadge(e)}
              </span>
            </div>
            <button
              class="close"
              aria-label=${a(this.hass, "card.close")}
              @click=${this._closeDialog}
            >
              ✕
            </button>
          </div>

          ${e.source === "unavailable" ? c`<p class="muted">${a(this.hass, "card.unavailable")}</p>` : h}
          ${this._renderDetailed(e)}
          ${t ? c`<button
                class="primary-button"
                @click=${() => this._navigate(t)}
              >
                ${a(this.hass, "card.open_view")}
              </button>` : h}
        </div>
      </dialog>
    `;
  }
  _navigate(e) {
    const t = this._resolveViewUrl(e);
    this._dialog?.close(), window.history.pushState(null, "", t), window.dispatchEvent(new CustomEvent("location-changed"));
  }
  _resolveViewUrl(e) {
    if (e.startsWith("/")) return e;
    const t = window.location.pathname.split("/").filter(Boolean);
    return t.length >= 3 ? `/${[...t.slice(0, -1), e].join("/")}` : `/${[...t, e].join("/")}`;
  }
  static {
    this.styles = ve`
    :host {
      display: block;
    }
    ha-card {
      overflow: hidden;
    }
    .card-header {
      margin: 0;
      padding: 16px 16px 0;
      font-size: 1.15rem;
      font-weight: 500;
      color: var(--primary-text-color);
    }
    .card-content {
      padding: 16px;
    }
    .grid {
      display: grid;
      gap: 12px;
    }
    .grid.auto {
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    }
    .grid.fixed {
      grid-template-columns: repeat(var(--kc-columns, 1), minmax(0, 1fr));
    }
    .tile {
      box-sizing: border-box;
      padding: 14px;
      border: 1px solid var(--divider-color);
      border-radius: var(--ha-card-border-radius, 12px);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      cursor: pointer;
      text-align: left;
      transition:
        border-color 120ms ease,
        box-shadow 120ms ease;
    }
    .tile:hover,
    .tile:focus-visible {
      border-color: var(--primary-color);
      outline: none;
      box-shadow: 0 0 0 1px var(--primary-color);
    }
    .tile-head {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 42px;
      height: 42px;
      flex: 0 0 42px;
      border-radius: 50%;
      object-fit: cover;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-weight: 600;
    }
    .tile-title {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
    }
    .badge {
      align-self: flex-start;
      padding: 1px 6px;
      border-radius: 999px;
      background: var(--warning-color, #ff9800);
      color: #fff;
      font-size: 0.7em;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .primary {
      display: flex;
      gap: 20px;
      margin-top: 12px;
    }
    .metric {
      display: flex;
      flex-direction: column;
    }
    .value {
      font-size: 1.3rem;
      font-weight: 600;
      color: var(--primary-text-color);
    }
    .metric-label {
      color: var(--secondary-text-color);
      font-size: 0.8em;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }
    .chip {
      padding: 3px 8px;
      border-radius: 999px;
      background: var(--secondary-background-color, rgba(128, 128, 128, 0.12));
      color: var(--secondary-text-color);
      font-size: 0.8em;
      white-space: nowrap;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
      margin-top: 10px;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      min-width: 0;
    }
    .detail-name {
      color: var(--secondary-text-color);
      font-size: 0.85em;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .detail-value {
      font-size: 0.85em;
      font-weight: 500;
      text-align: right;
      white-space: nowrap;
    }
    .section {
      margin: 14px 0 0;
      font-size: 0.75em;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--secondary-text-color);
    }
    .muted {
      margin: 10px 0 0;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }
    .state {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      color: var(--secondary-text-color);
    }
    .state.error {
      color: var(--error-color, #db4437);
    }
    .state button {
      padding: 6px 10px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .state.empty strong {
      color: var(--primary-text-color);
    }
    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid var(--divider-color);
      border-top-color: var(--primary-color);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    dialog {
      width: min(560px, 92vw);
      max-height: 88vh;
      padding: 0;
      border: none;
      border-radius: var(--ha-card-border-radius, 14px);
      background: var(--card-background-color);
      color: var(--primary-text-color);
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.35);
    }
    dialog::backdrop {
      background: rgba(0, 0, 0, 0.5);
    }
    .dialog-content {
      max-height: 88vh;
      overflow: auto;
      padding: 18px;
    }
    .dialog-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .close {
      flex: 0 0 auto;
      width: 32px;
      height: 32px;
      border: 1px solid var(--divider-color);
      border-radius: 50%;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .primary-button {
      width: 100%;
      margin-top: 16px;
      padding: 10px 14px;
      border: none;
      border-radius: 8px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    @media (max-width: 600px) {
      .grid {
        grid-template-columns: 1fr;
      }
      .detail-grid {
        grid-template-columns: 1fr;
      }
    }
  `;
  }
}
k([
  se({ attribute: !1 })
], b.prototype, "hass");
k([
  m()
], b.prototype, "_config");
k([
  m()
], b.prototype, "_identities");
k([
  m()
], b.prototype, "_loading");
k([
  m()
], b.prototype, "_error");
k([
  m()
], b.prototype, "_dialogIdentity");
k([
  Xe("dialog")
], b.prototype, "_dialog");
customElements.get("kilocalm-identities-card") || customElements.define("kilocalm-identities-card", b);
const _t = window.customCards ??= [];
_t.push({
  type: "kilocalm-identities-card",
  name: "KiloCalm identities",
  description: "Show one or more KiloCalm base identities.",
  preview: !0,
  documentationURL: "https://kilocalm.de"
});
var gt = Object.defineProperty, I = (s, e, t, i) => {
  for (var r = void 0, n = s.length - 1, o; n >= 0; n--)
    (o = s[n]) && (r = o(e, t, r) || r);
  return r && gt(e, t, r), r;
};
class C extends E {
  constructor() {
    super(...arguments), this._identities = [], this._selected = null, this._loading = !0, this._error = null, this._loaded = !1, this._dragIndex = null;
  }
  setConfig(e) {
    this._config = { ...e }, e.identities !== void 0 ? (this._selected = [...e.identities], this._normalizeSelected()) : this._identities.length > 0 && (this._selected = this._identities.map(f)), this.hass && this._loadIdentities();
  }
  updated(e) {
    e.has("hass") && this.hass && this._loadIdentities();
  }
  async _loadIdentities(e = !1) {
    if (!(!this.hass || this._loaded && !e || this._error && !e)) {
      this._loaded = !0, this._loading = !0, this._error = null;
      try {
        const t = await this.hass.callWS({
          type: "kilocalm/identities/list"
        });
        this._identities = t.identities ?? [], this._normalizeSelected(), this._selected === null && (this._selected = this._identities.map(f)), this._loading = !1;
      } catch (t) {
        this._loaded = !1, this._loading = !1, this._error = String(t);
      }
    }
  }
  _normalizeSelected() {
    if (this._selected === null) return;
    const e = /* @__PURE__ */ new Map();
    for (const t of this._identities)
      t.user_id && e.set(t.user_id, t), e.set(t.entry_id, t);
    this._selected = this._selected.map((t) => {
      const i = e.get(t);
      return i ? f(i) : t;
    });
  }
  get _selectedIdentities() {
    if (this._selected === null) return this._identities;
    const e = /* @__PURE__ */ new Map();
    for (const r of this._identities)
      r.user_id && e.set(r.user_id, r), e.set(r.entry_id, r);
    const t = /* @__PURE__ */ new Set(), i = [];
    for (const r of this._selected) {
      const n = e.get(r);
      if (!n) continue;
      const o = f(n);
      t.has(o) || (t.add(o), i.push(n));
    }
    return i;
  }
  _commit(e = {}) {
    if (!this._config) return;
    const t = { ...this._config, ...e };
    if (this._selected !== null) {
      const i = this._identities.map(f);
      this._config.identities === void 0 && this._selected.length === i.length && this._selected.every((n, o) => n === i[o]) ? delete t.identities : t.identities = this._selected.slice();
    }
    this._config = t, this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: t },
        bubbles: !0,
        composed: !0
      })
    );
  }
  _add(e) {
    const t = f(e), i = this._selected ?? this._identities.map(f);
    i.includes(t) || (this._selected = [...i, t], this._commit());
  }
  _remove(e) {
    if (this._selected === null) return;
    const t = f(e);
    this._selected = this._selected.filter((i) => i !== t), this._commit();
  }
  _move(e, t) {
    const i = this._selectedIdentities, r = i[e], n = i[e + t];
    if (!r || !n || !this._selected) return;
    const o = this._selected.slice(), d = f(r), l = f(n), u = o.indexOf(d), _ = o.indexOf(l);
    u < 0 || _ < 0 || (this._selected = ge(o, u, _), this._commit());
  }
  _drop(e, t) {
    t.preventDefault();
    const i = this._dragIndex ?? Number(t.dataTransfer?.getData("text/plain"));
    if (this._dragIndex = null, !Number.isInteger(i) || i === e) return;
    const r = this._selectedIdentities, n = r[i], o = r[e];
    if (!n || !o || !this._selected) return;
    const d = this._selected.slice(), l = d.indexOf(f(n)), u = d.indexOf(f(o));
    l < 0 || u < 0 || (this._selected = ge(d, l, u), this._commit());
  }
  _onKeyDown(e, t) {
    t.altKey && (t.key === "ArrowUp" ? (t.preventDefault(), this._move(e, -1)) : t.key === "ArrowDown" && (t.preventDefault(), this._move(e, 1)));
  }
  render() {
    return !this._config || !this.hass ? h : c`
      <div class="editor">
        <h3>${a(this.hass, "editor.title")}</h3>
        <p class="hint">${a(this.hass, "editor.description")}</p>

        <label class="field">
          <span>${a(this.hass, "editor.card_title")}</span>
          <input
            class="text"
            .value=${this._config.title ?? ""}
            @input=${(e) => this._commit({
      title: e.target.value
    })}
          />
        </label>

        <div class="row">
          <label class="field">
            <span>${a(this.hass, "editor.layout")}</span>
            <select
              .value=${this._config.layout ?? "compact"}
              @change=${(e) => this._commit({
      layout: e.target.value
    })}
            >
              <option value="compact">${a(this.hass, "editor.compact")}</option>
              <option value="detailed">
                ${a(this.hass, "editor.detailed")}
              </option>
            </select>
          </label>

          <label class="field">
            <span>${a(this.hass, "editor.columns")}</span>
            <select
              .value=${String(this._config.columns ?? "auto")}
              @change=${(e) => {
      const t = e.target.value;
      this._commit({
        columns: t === "auto" ? "auto" : Number(t)
      });
    }}
            >
              <option value="auto">${a(this.hass, "editor.auto")}</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>
          </label>
        </div>

        <label class="field">
          <span>${a(this.hass, "editor.mode")}</span>
          <select
            .value=${this._config.mode ?? "list"}
            @change=${(e) => this._commit({
      mode: e.target.value
    })}
          >
            <option value="list">${a(this.hass, "editor.mode_list")}</option>
            <option value="current_user">
              ${a(this.hass, "editor.mode_current_user")}
            </option>
          </select>
        </label>

        ${this._config.mode === "current_user" ? c`<p class="hint">${a(this.hass, "editor.current_user_hint")}</p>` : h}

        <h4>${a(this.hass, "editor.identities")}</h4>
        ${this._renderIdentities()}
      </div>
    `;
  }
  _renderIdentities() {
    if (this._loading)
      return c`<p class="hint">${a(this.hass, "editor.loading")}</p>`;
    if (this._error)
      return c`
        <div class="error">
          <p>${a(this.hass, "editor.error")}</p>
          <button @click=${() => this._loadIdentities(!0)}>
            ${a(this.hass, "editor.retry")}
          </button>
        </div>
      `;
    if (this._identities.length === 0)
      return c`<p class="hint">${a(this.hass, "editor.no_identities")}</p>`;
    const e = this._selectedIdentities, t = ht(this._identities, e);
    return c`
      <h5>${a(this.hass, "editor.selected")}</h5>
      ${e.length === 0 ? c`<p class="hint">${a(this.hass, "card.empty")}</p>` : c`
            <ul class="list" role="list">
              ${e.map((i, r) => this._renderSelectedRow(i, r))}
            </ul>
          `}
      ${t.length > 0 ? c`
            <h5>${a(this.hass, "editor.available")}</h5>
            <ul class="list" role="list">
              ${t.map((i) => this._renderAvailableRow(i))}
            </ul>
          ` : h}
    `;
  }
  _renderSelectedRow(e, t) {
    return c`
      <li
        class="row-item"
        draggable="true"
        tabindex="0"
        @dragstart=${(i) => {
      this._dragIndex = t, i.dataTransfer?.setData("text/plain", String(t)), i.dataTransfer && (i.dataTransfer.effectAllowed = "move");
    }}
        @dragover=${(i) => {
      i.preventDefault(), i.dataTransfer && (i.dataTransfer.dropEffect = "move");
    }}
        @drop=${(i) => this._drop(t, i)}
        @keydown=${(i) => this._onKeyDown(t, i)}
      >
        <span class="handle" aria-hidden="true">⋮⋮</span>
        <input
          type="checkbox"
          checked
          aria-label=${a(this.hass, "editor.remove")}
          @change=${() => this._remove(e)}
        />
        ${this._renderLabel(e)}
        <button
          class="icon"
          aria-label=${a(this.hass, "editor.move_up")}
          ?disabled=${t === 0}
          @click=${() => this._move(t, -1)}
        >
          ↑
        </button>
        <button
          class="icon"
          aria-label=${a(this.hass, "editor.move_down")}
          ?disabled=${t === this._selectedIdentities.length - 1}
          @click=${() => this._move(t, 1)}
        >
          ↓
        </button>
      </li>
    `;
  }
  _renderAvailableRow(e) {
    return c`
      <li class="row-item">
        <span class="handle" aria-hidden="true"></span>
        <input
          type="checkbox"
          aria-label=${a(this.hass, "editor.add")}
          @change=${() => this._add(e)}
        />
        ${this._renderLabel(e)}
      </li>
    `;
  }
  _renderLabel(e) {
    return c`
      <span class="identity-label">
        <span class="name">${e.name}</span>
        <span class="meta">
          ${e.person_entity ?? a(this.hass, "editor.no_person")}
          ${e.source === "fallback" ? c` · ${a(this.hass, "editor.source_fallback")}` : h}
        </span>
      </span>
    `;
  }
  static {
    this.styles = ve`
    .editor {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 4px 0 12px;
    }
    h3,
    h4,
    h5 {
      margin: 0;
      color: var(--primary-text-color);
    }
    h4 {
      margin-top: 8px;
    }
    h5 {
      margin-top: 8px;
      font-size: 0.9em;
      color: var(--secondary-text-color);
    }
    .hint {
      margin: 0;
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      color: var(--primary-text-color);
      font-size: 0.9em;
    }
    .row {
      display: flex;
      gap: 12px;
    }
    .row .field {
      flex: 1;
    }
    .text,
    select {
      box-sizing: border-box;
      width: 100%;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: var(--card-background-color);
      color: var(--primary-text-color);
      font: inherit;
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .row-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      background: var(--secondary-background-color, var(--card-background-color));
      cursor: grab;
    }
    .row-item:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .handle {
      color: var(--secondary-text-color);
      user-select: none;
      letter-spacing: -2px;
    }
    .identity-label {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-width: 0;
    }
    .name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .meta {
      color: var(--secondary-text-color);
      font-size: 0.8em;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .icon {
      width: 30px;
      height: 30px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
    .icon:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .error {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--error-color, #db4437);
    }
    .error p {
      margin: 0;
    }
    .error button {
      padding: 6px 10px;
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      background: transparent;
      color: var(--primary-text-color);
      cursor: pointer;
    }
  `;
  }
}
I([
  se({ attribute: !1 })
], C.prototype, "hass");
I([
  m()
], C.prototype, "_config");
I([
  m()
], C.prototype, "_identities");
I([
  m()
], C.prototype, "_selected");
I([
  m()
], C.prototype, "_loading");
I([
  m()
], C.prototype, "_error");
customElements.get("kilocalm-identities-card-editor") || customElements.define(
  "kilocalm-identities-card-editor",
  C
);
function Ce(s) {
  return `identity-${f(s).replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "unknown"}`;
}
function mt(s) {
  return {
    type: "custom:kilocalm-identities-card",
    identities: [f(s)],
    layout: "detailed",
    columns: 1,
    mode: "list",
    show_demo_badge: !0
  };
}
function yt(s) {
  return s.entities ?? {};
}
function J(s, e) {
  const t = [];
  for (const { key: i, name: r, icon: n } of e) {
    const o = s[i];
    o && t.push({
      entity: o,
      name: r,
      ...n ? { icon: n } : {}
    });
  }
  return t;
}
function vt(s, e) {
  const t = yt(s), i = [], r = J(t, [
    {
      key: "calories_today",
      name: a(e, "card.calories"),
      icon: "mdi:food-apple"
    },
    {
      key: "protein_today",
      name: a(e, "card.protein"),
      icon: "mdi:food-drumstick"
    },
    { key: "carbs_today", name: a(e, "card.carbs"), icon: "mdi:wheat" },
    { key: "fat_today", name: a(e, "card.fat"), icon: "mdi:butter" }
  ]);
  r.length > 0 && i.push({
    type: "grid",
    columns: 4,
    square: !1,
    title: a(e, "strategy.macros_today"),
    cards: r
  });
  const n = J(t, [
    {
      key: "tre_session",
      name: a(e, "card.fasting"),
      icon: "mdi:timer-outline"
    },
    { key: "tre_session_active", name: a(e, "card.fasting_active") }
  ]);
  n.length > 0 && i.push({
    type: "entities",
    title: a(e, "strategy.fasting"),
    entities: n
  });
  const o = J(t, [
    { key: "water_today", name: a(e, "card.water"), icon: "mdi:cup-water" },
    { key: "weight", name: a(e, "card.weight"), icon: "mdi:scale-bathroom" },
    {
      key: "weight_tendency_7d",
      name: a(e, "card.trend"),
      icon: "mdi:chart-line"
    }
  ]);
  return o.length > 0 && (i.push({
    type: "entities",
    title: a(e, "strategy.tracker"),
    entities: o
  }), i.push({
    type: "button",
    name: a(e, "strategy.add_water"),
    icon: "mdi:water-plus",
    tap_action: {
      action: "call-service",
      service: "kilocalm.log_water",
      data: {
        config_entry_id: s.entry_id,
        amount_ml: 250
      }
    }
  })), i;
}
function $t(s, e) {
  return {
    title: s.name,
    path: Ce(s),
    icon: "mdi:account-circle",
    cards: [mt(s), ...vt(s, e)]
  };
}
function bt(s, e, t) {
  const i = {};
  for (const n of s)
    i[f(n)] = Ce(n);
  const r = {
    type: "custom:kilocalm-identities-card",
    identities: s.map(f),
    layout: e.layout ?? "compact",
    columns: e.columns ?? "auto",
    mode: "list",
    view_paths: i,
    show_demo_badge: !0
  };
  return {
    title: e.title || a(t, "strategy.overview"),
    path: "overview",
    icon: "mdi:account-group",
    cards: [r]
  };
}
class wt extends HTMLElement {
  static {
    this.registryDependencies = ["entities"];
  }
  static {
    this.noEditor = !0;
  }
  static getCreateSuggestions(e) {
    return { title: a(e, "strategy.title"), icon: "mdi:account-group" };
  }
  static async generate(e, t) {
    const i = e.title || a(t, "strategy.title");
    try {
      const r = await t.callWS({
        type: "kilocalm/identities/list"
      }), n = ke(
        r.identities ?? [],
        {
          type: "custom:kilocalm-identities-card",
          mode: "list",
          identities: e.identities
        },
        t
      );
      return {
        title: i,
        views: [
          bt(n, e, t),
          ...n.map((o) => $t(o, t))
        ]
      };
    } catch {
      return {
        title: i,
        views: [
          {
            title: a(t, "strategy.overview"),
            path: "overview",
            icon: "mdi:account-group",
            cards: [
              {
                type: "markdown",
                content: `${a(t, "strategy.error")}

[${a(t, "card.open_settings")}](/config/integrations/integration/kilocalm)`
              }
            ]
          }
        ]
      };
    }
  }
}
customElements.get("ll-strategy-dashboard-kilocalm-identities") || customElements.define(
  "ll-strategy-dashboard-kilocalm-identities",
  wt
);
const me = window.customStrategies ??= [];
me.some((s) => s.type === "kilocalm-identities") || me.push({
  type: "kilocalm-identities",
  strategyType: "dashboard",
  name: "KiloCalm identities",
  description: "Overview and one view per KiloCalm identity.",
  documentationURL: "https://kilocalm.de"
});
