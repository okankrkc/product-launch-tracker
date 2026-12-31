/**
 * Demo storage. Replaces the hosted database with localStorage (falls back to memory),
 * and turns the "days ago" numbers in sample-products.json into real dates.
 */
(function () {
  'use strict';
  var KEY = 'launch-tracker-demo', mem = {}, listeners = [];
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} listeners.forEach(function (f) { f(); }); }
  function docRef(path) {
    return {
      set: function (v) { mem[path] = JSON.parse(JSON.stringify(v)); save(); return Promise.resolve(); },
      delete: function () { delete mem[path]; save(); return Promise.resolve(); },
      onSnapshot: function (f) { var g = function () { f({ exists: path in mem, data: function () { return mem[path]; } }); }; listeners.push(g); setTimeout(g); }
    };
  }
  var db = {
    doc: docRef,
    collection: function (c) {
      return {
        doc: function (id) { return docRef(c + '/' + id); },
        onSnapshot: function (f) {
          var g = function () {
            f({ metadata: { fromCache: false }, docs: Object.keys(mem).filter(function (k) { return k.indexOf(c + '/') === 0; }).map(function (k) { return { id: k.slice(c.length + 1), data: function () { return mem[k]; } }; }) });
          };
          listeners.push(g); setTimeout(g);
        }
      };
    }
  };
  var user = { id: function () { return Promise.resolve('demo'); }, can: function () { return Promise.resolve(true); }, profiles: function () { return Promise.resolve({ demo: { name: 'Demo kullanıcı' } }); } };
  window.claude = { use: function (n) { return Promise.resolve(n === 'db' ? db : n === 'user' ? user : null); } };

  var nativeFetch = window.fetch, now = Date.now(), ago = function (n) { return n == null ? null : now - n * 864e5 - 36e5; };
  window.fetch = function (url) {
    return nativeFetch.apply(window, arguments).then(function (r) {
      if (String(url) !== 'sample-products.json') return r;
      return r.json().then(function (l) {
        l.forEach(function (p) {
          p.ekl = ago(p.ekl); p.vis.forEach(function (v) { v[1] = ago(v[1]); v[2] = ago(v[2]); }); p.log.forEach(function (x) { x[0] = ago(x[0]); });
        });
        return { json: function () { return Promise.resolve(l); } };
      });
    });
  };
})();
