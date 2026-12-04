'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const pin = require('../agent-browse-pin.js');

// Minimal element stand-in: tag, attributes, ancestors (for closest()).
function el(tag, attrs, parent, props) {
  const node = Object.assign({
    nodeType: 1,
    tagName: tag.toUpperCase(),
    parent: parent || null,
    getAttribute(name) { return attrs && name in attrs ? attrs[name] : null; },
    closest(selector) {
      for (let n = this; n; n = n.parent) if (n.matchesAny(selector)) return n;
      return null;
    },
    matchesAny(selector) {
      return selector.split(',').some((s) => this.matchOne(s.trim()));
    },
    matchOne(s) {
      const m = /^([a-z]+)?(?:\[([a-z]+)(?:="([^"]*)")?\])?$/.exec(s);
      if (!m) {
        if (s.startsWith('#')) return attrs && attrs.id === s.slice(1);
        if (s.startsWith('.')) return attrs && attrs.class === s.slice(1);
        return false;
      }
      if (m[1] && m[1].toUpperCase() !== this.tagName) return false;
      if (m[2]) {
        const v = this.getAttribute(m[2]);
        if (v === null) return false;
        if (m[3] !== undefined && v !== m[3]) return false;
      }
      return true;
    },
  }, props);
  return node;
}

const click = (over) => Object.assign({
  button: 0, detail: 1, isTrusted: true, defaultPrevented: false,
  ctrlKey: false, metaKey: false, shiftKey: false, altKey: false,
}, over);

test('isTextEntry: text inputs, textarea, select and contenteditable', () => {
  assert.equal(pin.isTextEntry(el('input')), true);
  assert.equal(pin.isTextEntry(el('input', { type: 'email' })), true);
  assert.equal(pin.isTextEntry(el('textarea')), true);
  assert.equal(pin.isTextEntry(el('select')), true);
  assert.equal(pin.isTextEntry(el('div', null, null, { isContentEditable: true })), true);
  assert.equal(pin.isTextEntry(el('input', { type: 'checkbox' })), false);
  assert.equal(pin.isTextEntry(el('input', { type: 'submit' })), false);
  assert.equal(pin.isTextEntry(el('p')), false);
  assert.equal(pin.isTextEntry(null), false);
});

test('navigationTarget: link (also from a child) and form submit buttons only', () => {
  const link = el('a', { href: '/next' });
  const span = el('span', null, link);
  assert.equal(pin.navigationTarget(link), link);
  assert.equal(pin.navigationTarget(span), link);
  assert.equal(pin.navigationTarget(el('a')), null, 'anchor without href');

  const form = {};
  const submit = el('button', null, null, { type: 'submit', form });
  assert.equal(pin.navigationTarget(submit), submit);
  assert.equal(pin.navigationTarget(el('button', null, null, { type: 'button', form })), null);
  assert.equal(pin.navigationTarget(el('button', null, null, { type: 'submit', form: null })), null, 'no form');
  assert.equal(pin.navigationTarget(el('button', null, null, { type: 'submit', form, disabled: true })), null);
  assert.equal(pin.navigationTarget(el('div')), null);
});

test('holdTarget: plain first click on a link is held', () => {
  const link = el('a', { href: '/next' });
  assert.equal(pin.holdTarget(click(), link), link);
});

test('holdTarget: never holds keyboard, synthetic, modifier, repeat or non-navigating clicks', () => {
  const link = el('a', { href: '/next' });
  assert.equal(pin.holdTarget(click({ detail: 0 }), link), null, 'keyboard activation');
  assert.equal(pin.holdTarget(click({ isTrusted: false }), link), null, 'synthetic');
  assert.equal(pin.holdTarget(click({ metaKey: true }), link), null, 'cmd-click');
  assert.equal(pin.holdTarget(click({ ctrlKey: true }), link), null);
  assert.equal(pin.holdTarget(click({ shiftKey: true }), link), null);
  assert.equal(pin.holdTarget(click({ button: 1 }), link), null, 'middle click');
  assert.equal(pin.holdTarget(click({ detail: 2 }), link), null, 'second click');
  assert.equal(pin.holdTarget(click({ defaultPrevented: true }), link), null);
  assert.equal(pin.holdTarget(click(), el('div')), null, 'ordinary element: no delay');
});

test('isRepeatClick: second click outside text fields', () => {
  assert.equal(pin.isRepeatClick(click({ detail: 2 }), el('div')), true);
  assert.equal(pin.isRepeatClick(click({ detail: 3 }), el('div')), true);
  assert.equal(pin.isRepeatClick(click({ detail: 1 }), el('div')), false);
  assert.equal(pin.isRepeatClick(click({ detail: 2 }), el('input')), false, 'word select in inputs');
  assert.equal(pin.isRepeatClick(click({ detail: 2, altKey: true }), el('div')), false);
});

test('shouldPin: any element except text fields and Crit markers', () => {
  assert.equal(pin.shouldPin(click({ detail: 2 }), el('div')), true);
  assert.equal(pin.shouldPin(click({ detail: 2 }), el('a', { href: '/x' })), true);
  assert.equal(pin.shouldPin(click({ detail: 2 }), el('textarea')), false);
  const markerRoot = el('div', { id: 'crit-marker-root' });
  assert.equal(pin.shouldPin(click({ detail: 2 }), el('span', null, markerRoot)), false);
  assert.equal(pin.shouldPin(click({ detail: 2 }), el('div', { class: 'crit-live-marker' })), false);
  assert.equal(pin.shouldPin(click({ detail: 2, button: 2 }), el('div')), false);
  assert.equal(pin.shouldPin(click({ detail: 2 }), null), false);
});

test('HOLD_MS is short', () => {
  assert.ok(pin.HOLD_MS > 0 && pin.HOLD_MS <= 300);
});
