const camelToData = key => `data-${String(key).replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
const dataToCamel = key => String(key).replace(/^data-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

export class QAEvent {
  constructor(type, init = {}) {
    this.type = String(type);
    this.bubbles = init.bubbles === true;
    this.cancelable = init.cancelable === true;
    this.detail = init.detail;
    this.key = init.key;
    this.code = init.code;
    this.ctrlKey = init.ctrlKey === true;
    this.metaKey = init.metaKey === true;
    this.shiftKey = init.shiftKey === true;
    this.altKey = init.altKey === true;
    this.button = init.button ?? 0;
    this.buttons = init.buttons ?? 0;
    this.clientX = init.clientX ?? 0;
    this.clientY = init.clientY ?? 0;
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? 'mouse';
    this.target = null;
    this.currentTarget = null;
    this.defaultPrevented = false;
    this._stopped = false;
  }
  preventDefault() { if (this.cancelable) this.defaultPrevented = true; }
  stopPropagation() { this._stopped = true; }
}

class QAClassList {
  constructor(element) { this.element = element; }
  _values() { return String(this.element.getAttribute('class') || '').split(/\s+/).filter(Boolean); }
  add(...values) { const set = new Set(this._values()); for (const value of values) if (value) set.add(String(value)); this.element.setAttribute('class', [...set].join(' ')); }
  remove(...values) { const denied = new Set(values.map(String)); this.element.setAttribute('class', this._values().filter(value => !denied.has(value)).join(' ')); }
  contains(value) { return this._values().includes(String(value)); }
  toggle(value, force) {
    const exists = this.contains(value);
    const next = force === undefined ? !exists : Boolean(force);
    if (next) this.add(value); else this.remove(value);
    return next;
  }
  replace(oldValue, newValue) { if (!this.contains(oldValue)) return false; this.remove(oldValue); this.add(newValue); return true; }
  get value() { return this._values().join(' '); }
  [Symbol.iterator]() { return this._values()[Symbol.iterator](); }
}

class QAStyle {
  constructor() { this._values = new Map(); this.cssText = ''; }
  setProperty(name, value) { this._values.set(String(name), String(value)); }
  getPropertyValue(name) { return this._values.get(String(name)) || ''; }
  removeProperty(name) { const key = String(name); const old = this.getPropertyValue(key); this._values.delete(key); return old; }
}

function parseSimpleSelector(selector) {
  const source = selector.trim();
  const tag = source.match(/^[a-z][a-z0-9-]*/i)?.[0]?.toUpperCase() || null;
  const id = source.match(/#([\w-]+)/)?.[1] || null;
  const classes = [...source.matchAll(/\.([\w-]+)/g)].map(match => match[1]);
  const attributes = [...source.matchAll(/\[([\w:-]+)(?:\s*=\s*["']?([^\]"']+)["']?)?\]/g)].map(match => ({ name: match[1], value: match[2] ?? null }));
  return { tag, id, classes, attributes };
}

function matchesSimple(element, selector) {
  if (!selector || selector === '*') return true;
  const parsed = parseSimpleSelector(selector);
  if (parsed.tag && element.tagName !== parsed.tag) return false;
  if (parsed.id && element.id !== parsed.id) return false;
  if (parsed.classes.some(name => !element.classList.contains(name))) return false;
  for (const attribute of parsed.attributes) {
    if (!element.hasAttribute(attribute.name)) return false;
    if (attribute.value !== null && element.getAttribute(attribute.name) !== attribute.value) return false;
  }
  return true;
}

function splitSelectorParts(selector) {
  const parts = []; let current = ''; let quote = null; let bracketDepth = 0;
  for (const char of String(selector).trim()) {
    if (quote) { current += char; if (char === quote) quote = null; continue; }
    if ((char === '"' || char === "'") && bracketDepth) { quote = char; current += char; continue; }
    if (char === '[') bracketDepth++;
    if (char === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    if (/\s/.test(char) && bracketDepth === 0) { if (current) parts.push(current); current = ''; }
    else current += char;
  }
  if (current) parts.push(current);
  return parts;
}

function matchesSelector(element, selector) {
  for (const group of String(selector).split(',')) {
    const parts = splitSelectorParts(group);
    if (!parts.length || !matchesSimple(element, parts.at(-1))) continue;
    let ancestor = element.parentElement;
    let index = parts.length - 2;
    while (index >= 0 && ancestor) {
      if (matchesSimple(ancestor, parts[index])) index--;
      ancestor = ancestor.parentElement;
    }
    if (index < 0) return true;
  }
  return false;
}

export class QAElement {
  constructor(tagName, ownerDocument, nodeType = 1) {
    this.nodeType = nodeType;
    this.ownerDocument = ownerDocument;
    this.tagName = nodeType === 1 ? String(tagName).toUpperCase() : undefined;
    this.nodeName = this.tagName || (nodeType === 3 ? '#text' : '#document-fragment');
    this.parentNode = null;
    this.childNodes = [];
    this._attributes = new Map();
    this._listeners = new Map();
    this._text = '';
    this.style = new QAStyle();
    this.classList = new QAClassList(this);
    this.dataset = new Proxy({}, {
      get: (_, key) => typeof key === 'string' ? this.getAttribute(camelToData(key)) ?? undefined : undefined,
      set: (_, key, value) => { if (typeof key === 'string') this.setAttribute(camelToData(key), String(value)); return true; },
      deleteProperty: (_, key) => { if (typeof key === 'string') this.removeAttribute(camelToData(key)); return true; },
      ownKeys: () => [...this._attributes.keys()].filter(key => key.startsWith('data-')).map(dataToCamel),
      getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true })
    });
    this.hidden = false;
    this.disabled = false;
    this.inert = false;
    this.value = '';
    this.type = '';
    this.tabIndex = 0;
    this.scrollTop = 0;
    this.scrollLeft = 0;
    this.scrollHeight = 0;
    this.clientHeight = 600;
    this.clientWidth = 800;
    this.selectionStart = 0;
    this.selectionEnd = 0;
    this._html = '';
  }
  get className() { return this.getAttribute('class') || ''; }
  set className(value) { this.setAttribute('class', String(value || '')); }
  get id() { return this.getAttribute('id') || ''; }
  set id(value) { this.setAttribute('id', String(value || '')); }
  get attributes() { return [...this._attributes].map(([name, value]) => ({ name, value })); }
  get children() { return this.childNodes.filter(node => node.nodeType === 1); }
  get childElementCount() { return this.children.length; }
  get offsetLeft() { return Number.parseFloat(this.style.left) || 0; }
  get offsetTop() { return Number.parseFloat(this.style.top) || 0; }
  get offsetWidth() { return Number.parseFloat(this.style.width) || this.clientWidth; }
  get offsetHeight() { return Number.parseFloat(this.style.height) || this.clientHeight; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes.at(-1) || null; }
  get firstElementChild() { return this.children[0] || null; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get isConnected() { let node = this; while (node) { if (node === this.ownerDocument?.documentElement) return true; node = node.parentNode; } return false; }
  get textContent() {
    if (this.nodeType === 3) return this._text;
    return this._text + this.childNodes.map(node => node.textContent).join('');
  }
  set textContent(value) {
    this.childNodes.forEach(node => { node.parentNode = null; });
    this.childNodes = [];
    this._text = String(value ?? '');
  }
  get innerText() { return this.textContent; }
  set innerText(value) { this.textContent = value; }
  get innerHTML() { return this._html || this.childNodes.map(node => node.nodeType === 3 ? escapeHtml(node.textContent) : node.outerHTML).join(''); }
  set innerHTML(value) {
    const html = String(value ?? '');
    this._html = html;
    this.childNodes.forEach(node => { node.parentNode = null; });
    this.childNodes = [];
    if (!html) return;
                                                                                
    const token = /<\/?([a-z0-9]+)([^>]*)>|([^<]+)/gi;
    const stack = [this]; let match;
    while ((match = token.exec(html))) {
      if (match[3] !== undefined) { stack.at(-1).appendChild(this.ownerDocument.createTextNode(decodeEntities(match[3]))); continue; }
      const closing = html[match.index + 1] === '/';
      const tag = match[1].toLowerCase();
      if (closing) { if (stack.length > 1 && stack.at(-1).tagName.toLowerCase() === tag) stack.pop(); continue; }
      const node = this.ownerDocument.createElement(tag);
      const attrs = match[2] || '';
      for (const attr of attrs.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        const name = attr[1];
        const val = attr[2] ?? attr[3] ?? attr[4] ?? '';
        node.setAttribute(name, decodeEntities(val));
      }
      stack.at(-1).appendChild(node);
      if (!['br', 'hr', 'img', 'input', 'meta', 'link'].includes(tag) && !/\/\s*$/.test(attrs)) stack.push(node);
    }
  }
  get outerHTML() { return `<${this.tagName.toLowerCase()}${[...this._attributes].map(([k,v]) => ` ${k}="${escapeHtml(v)}"`).join('')}>${this.innerHTML}</${this.tagName.toLowerCase()}>`; }
  setAttribute(name, value) { this._attributes.set(String(name).toLowerCase(), String(value)); if (String(name).toLowerCase() === 'class') this._html = ''; }
  getAttribute(name) { return this._attributes.get(String(name).toLowerCase()) ?? null; }
  hasAttribute(name) { return this._attributes.has(String(name).toLowerCase()); }
  removeAttribute(name) { this._attributes.delete(String(name).toLowerCase()); }
  appendChild(child) {
    if (!child) throw new TypeError('Cannot append an empty node.');
    if (child.nodeType === 11) { for (const node of [...child.childNodes]) this.appendChild(node); return child; }
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    this._html = '';
    return child;
  }
  append(...items) { for (const item of items) this.appendChild(typeof item === 'string' ? this.ownerDocument.createTextNode(item) : item); }
  prepend(...items) { for (const item of [...items].reverse()) { const node = typeof item === 'string' ? this.ownerDocument.createTextNode(item) : item; if (node.parentNode) node.parentNode.removeChild(node); node.parentNode = this; this.childNodes.unshift(node); } }
  removeChild(child) { const index = this.childNodes.indexOf(child); if (index < 0) throw new Error('Node is not a child.'); this.childNodes.splice(index, 1); child.parentNode = null; return child; }
  insertBefore(node, referenceNode) {
    if (node?.nodeType === 11) { const children = [...node.childNodes]; for (const child of children) this.insertBefore(child, referenceNode); return node; }
    if (node.parentNode) node.parentNode.removeChild(node);
    const index = referenceNode == null ? this.childNodes.length : this.childNodes.indexOf(referenceNode);
    if (index < 0) throw new Error('Reference node is not a child.');
    this.childNodes.splice(index, 0, node); node.parentNode = this; return node;
  }
  replaceChildren(...items) { for (const child of [...this.childNodes]) this.removeChild(child); this._text = ''; for (const item of items) this.append(typeof item === 'string' ? this.ownerDocument.createTextNode(item) : item); }
  remove() { this.parentNode?.removeChild(this); }
  replaceWith(node) { if (!this.parentNode) return; const parent = this.parentNode; const index = parent.childNodes.indexOf(this); parent.removeChild(this); if (node?.nodeType === 11) { const children = [...node.childNodes]; children.forEach((child, offset) => { parent.childNodes.splice(index + offset, 0, child); child.parentNode = parent; }); } else { if (node.parentNode) node.parentNode.removeChild(node); parent.childNodes.splice(index, 0, node); node.parentNode = parent; } }
  contains(other) { let node = other; while (node) { if (node === this) return true; node = node.parentNode; } return false; }
  matches(selector) { return matchesSelector(this, selector); }
  closest(selector) { let node = this; while (node?.nodeType === 1) { if (node.matches(selector)) return node; node = node.parentElement; } return null; }
  querySelectorAll(selector) { const result = []; const visit = node => { for (const child of node.childNodes) if (child.nodeType === 1) { if (child.matches(selector)) result.push(child); visit(child); } }; visit(this); return result; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  addEventListener(type, listener, options = {}) {
    const key = String(type); const bucket = this._listeners.get(key) || new Set();
    const entry = { listener, once: options?.once === true, signal: options?.signal || null };
    if (entry.signal?.aborted) return;
    bucket.add(entry); this._listeners.set(key, bucket);
    entry.signal?.addEventListener?.('abort', () => this.removeEventListener(key, listener), { once: true });
  }
  removeEventListener(type, listener) { const bucket = this._listeners.get(String(type)); if (!bucket) return; for (const entry of [...bucket]) if (entry.listener === listener) bucket.delete(entry); }
  dispatchEvent(event) {
    if (!(event instanceof QAEvent)) event = Object.assign(new QAEvent(event?.type || String(event)), event || {});
    if (!event.target) event.target = this;
    let current = this;
    while (current) {
      event.currentTarget = current;
      for (const entry of [...(current._listeners?.get(event.type) || [])]) {
        try { typeof entry.listener === 'function' ? entry.listener.call(current, event) : entry.listener?.handleEvent?.(event); }
        finally { if (entry.once) current.removeEventListener(event.type, entry.listener); }
      }
      if (!event.bubbles || event._stopped) break;
      current = current.parentNode;
    }
    return !event.defaultPrevented;
  }
  click() { if (!this.disabled) this.dispatchEvent(new QAEvent('click', { bubbles: true, cancelable: true })); }
  focus() { this.ownerDocument.activeElement = this; this.dispatchEvent(new QAEvent('focus')); }
  blur() { if (this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = this.ownerDocument.body; this.dispatchEvent(new QAEvent('blur')); }
  getBoundingClientRect() { return { x: 0, y: 0, top: 0, left: 0, right: this.clientWidth, bottom: this.clientHeight, width: this.clientWidth, height: this.clientHeight, toJSON() { return this; } }; }
  scrollIntoView() {}
  scrollTo(options = {}) { this.scrollTop = Number(options.top) || 0; this.scrollLeft = Number(options.left) || 0; }
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
  select() { this.selectionStart = 0; this.selectionEnd = String(this.value ?? '').length; this.focus(); }
  cloneNode(deep = false) { const clone = this.ownerDocument.createElement(this.tagName.toLowerCase()); for (const [key,value] of this._attributes) clone.setAttribute(key,value); clone.textContent = this._text; if (deep) for (const child of this.childNodes) clone.appendChild(child.cloneNode?.(true) || child); return clone; }
}

export class QADocument extends QAElement {
  constructor(baseURI = 'http://munitos-qa.invalid/') {
    super('#document', null, 9);
    this.ownerDocument = this;
    this.baseURI = baseURI;
    this.readyState = 'complete';
    this.cookie = '';
    this.documentElement = new QAElement('html', this);
    this.head = new QAElement('head', this);
    this.body = new QAElement('body', this);
    this.documentElement.append(this.head, this.body);
    this.documentElement.parentNode = this;
    this.childNodes = [this.documentElement];
    this.activeElement = this.body;
    this.currentScript = null;
  }
  createElement(tagName) {
    const node = new QAElement(tagName, this);
    if (String(tagName).toLowerCase() === 'template') node.content = new QAElement('#document-fragment', this, 11);
    return node;
  }
  createElementNS(_namespace, tagName) { return this.createElement(tagName); }
  createTextNode(text) { const node = new QAElement('#text', this, 3); node._text = String(text ?? ''); return node; }
  createDocumentFragment() { return new QAElement('#document-fragment', this, 11); }
  getElementById(id) { return this.documentElement.querySelector(`#${id}`); }
  querySelector(selector) { return this.documentElement.matches(selector) ? this.documentElement : this.documentElement.querySelector(selector); }
  querySelectorAll(selector) { const results = []; if (this.documentElement.matches(selector)) results.push(this.documentElement); return results.concat(this.documentElement.querySelectorAll(selector)); }
  addEventListener(...args) { return this.documentElement.addEventListener(...args); }
  removeEventListener(...args) { return this.documentElement.removeEventListener(...args); }
  dispatchEvent(...args) { return this.documentElement.dispatchEvent(...args); }
  createRange() { return { selectNodeContents() {}, createContextualFragment: html => { const div=this.createElement('div'); div.innerHTML=html; const fragment=this.createDocumentFragment(); fragment.append(...div.childNodes.slice()); return fragment; } }; }
}

export class QAMutationObserver {
  constructor(callback) { this.callback = callback; this.connected = false; }
  observe() { this.connected = true; }
  disconnect() { this.connected = false; }
  takeRecords() { return []; }
}

function escapeHtml(value) { return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'); }
function decodeEntities(value) { return String(value).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); }
