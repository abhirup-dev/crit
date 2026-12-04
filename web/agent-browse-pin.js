'use strict';
// agent-browse-pin.js — decisions for double-click-to-pin in Browse mode
// (fork: abhirup-dev/crit). crit-agent.js owns the listeners; this file holds
// the pure rules so they can be unit tested.
//
// A double-click arrives as click, click, dblclick. The first click cannot be
// told apart from a single click, so:
//   - the second click (detail >= 2) is swallowed: the dblclick pins instead;
//   - a plain left click that would navigate (a link, a form submit button) is
//     held for HOLD_MS and replayed if no second click follows, so a
//     double-click on a link pins it instead of leaving the page. Every other
//     click goes through at once.
// Text fields keep their native double-click (select a word).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.crit = root.crit || {};
    root.crit.agent = root.crit.agent || {};
    root.crit.agent.browsePin = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const HOLD_MS = 250;

  // <input> types that do not take typed text.
  const NON_TEXT_INPUTS = ['button', 'submit', 'reset', 'image', 'checkbox', 'radio', 'file', 'color', 'range', 'hidden'];

  function isTextEntry(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (tag !== 'INPUT') return false;
    const type = String(el.getAttribute && el.getAttribute('type') || 'text').toLowerCase();
    return NON_TEXT_INPUTS.indexOf(type) === -1;
  }

  // The element whose activation leaves or changes the page: a link with an
  // href, or a button that submits a form. Null for anything else.
  function navigationTarget(el) {
    if (!el || el.nodeType !== 1 || typeof el.closest !== 'function') return null;
    const link = el.closest('a[href], area[href]');
    if (link) return link;
    const btn = el.closest('button, input[type="submit"], input[type="image"]');
    if (btn && !btn.disabled && btn.type !== 'button' && btn.type !== 'reset' && btn.form) return btn;
    return null;
  }

  function plainPrimary(ev) {
    return !!ev && ev.button === 0 && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey;
  }

  // Second (or later) click of a multi-click, which the dblclick replaces.
  function isRepeatClick(ev, target) {
    return plainPrimary(ev) && ev.detail >= 2 && !isTextEntry(target);
  }

  // Element to hold and replay for this click, or null to let it through.
  // Only real first clicks: keyboard activation and synthetic clicks have
  // detail 0, modifier clicks open new tabs and are never held.
  function holdTarget(ev, target) {
    if (!plainPrimary(ev) || ev.detail !== 1 || ev.defaultPrevented) return null;
    if (ev.isTrusted === false) return null;
    return navigationTarget(target);
  }

  // Whether a dblclick on target should pin it. Text fields and Crit's own
  // markers keep their behaviour.
  function shouldPin(ev, target) {
    if (!plainPrimary(ev) || !target || target.nodeType !== 1) return false;
    if (isTextEntry(target)) return false;
    if (typeof target.closest === 'function' && target.closest('#crit-marker-root, .crit-live-marker')) return false;
    return true;
  }

  return { HOLD_MS, isTextEntry, navigationTarget, isRepeatClick, holdTarget, shouldPin };
});
