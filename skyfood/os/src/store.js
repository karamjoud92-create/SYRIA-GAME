// Sky Control Room: where things are kept. Browser only.
// Everything works on one device with nothing but localStorage. When the page runs inside claude.ai and the
// viewer has the rights, the same calls also use the shared database (so each department hands in from its
// own device), the asset store (attached documents), Claude (reading photos and odd spreadsheets) and file saving.
(function (root) {
  'use strict';
  var KEY = 'sky-control-v1', DBNAME = 'sky-control-files';
  var caps = { db: null, user: null, assets: null, sample: null, downloads: null, uid: null, canEdit: false, cloud: false, images: false, ready: false };

  function use(name) {
    try { if (root.claude && typeof root.claude.use === 'function') return Promise.race([root.claude.use(name), new Promise(function (res) { setTimeout(function () { res(null); }, 12000); })]).catch(function () { return null; }); } catch (e) { }
    return Promise.resolve(null);
  }

  // ------------------------------------------------------------------ local
  function loadLocal() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function saveLocal(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch (e) { return false; } }

  // Files on this device (IndexedDB), used when there is no asset store or the viewer may not upload.
  function idb() {
    return new Promise(function (res) {
      try {
        var rq = indexedDB.open(DBNAME, 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore('files', { keyPath: 'id' }); };
        rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(null); };
      } catch (e) { res(null); }
    });
  }
  function localPut(id, file) {
    return idb().then(function (db) {
      if (!db) return false;
      return new Promise(function (res) { try { var tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put({ id: id, name: file.name, type: file.type, blob: file }); tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(false); }; } catch (e) { res(false); } });
    });
  }
  function localGet(id) {
    return idb().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) { try { var rq = db.transaction('files').objectStore('files').get(id); rq.onsuccess = function () { res(rq.result || null); }; rq.onerror = function () { res(null); }; } catch (e) { res(null); } });
    });
  }

  // ------------------------------------------------------------------ cloud (claude.ai runtime), all optional
  function init() {
    if (caps.ready) return Promise.resolve(caps);
    return Promise.all([use('db'), use('user'), use('assets'), use('sample'), use('downloads')]).then(function (r) {
      caps.db = r[0]; caps.user = r[1]; caps.assets = r[2]; caps.sample = r[3]; caps.downloads = r[4];
      caps.cloud = !!caps.db;
      var p = [];
      if (caps.user) {
        p.push(Promise.resolve().then(function () { return caps.user.id(); }).then(function (id) { caps.uid = id || null; }).catch(function () { }));
        p.push(Promise.resolve().then(function () { return caps.user.canEdit(); }).then(function (v) { caps.canEdit = !!v; }).catch(function () { }));
      }
      if (caps.sample && caps.sample.limits) p.push(Promise.resolve().then(function () { return caps.sample.limits(); }).then(function (l) { caps.images = !!(l && l.images); }).catch(function () { }));
      return Promise.all(p);
    }).catch(function () { }).then(function () { caps.ready = true; return caps; });
  }

  function cloudGet(path) { if (!caps.db) return Promise.resolve(null); return Promise.resolve().then(function () { return caps.db.doc(path).get(); }).then(function (snap) { return snap && snap.exists !== false ? (typeof snap.data === 'function' ? snap.data() : (snap.data || snap)) : null; }).catch(function () { return null; }); }
  function cloudSet(path, data) { if (!caps.db) return Promise.resolve(false); return Promise.resolve().then(function () { return caps.db.doc(path).set(data); }).then(function () { return true; }).catch(function () { return false; }); }
  function cloudWatch(path, cb) {
    if (!caps.db) return function () { };
    try { return caps.db.doc(path).onSnapshot(function (snap) { try { cb(snap && snap.exists !== false ? (typeof snap.data === 'function' ? snap.data() : (snap.data || snap)) : null); } catch (e) { } }, function () { }) || function () { }; } catch (e) { return function () { }; }
  }
  function cloudWatchCollection(path, cb) {
    if (!caps.db) return function () { };
    try { return caps.db.collection(path).onSnapshot(function (snap) { try { var docs = []; if (snap && snap.forEach) snap.forEach(function (d) { docs.push(typeof d.data === 'function' ? d.data() : d.data || d); }); else if (snap && snap.docs) snap.docs.forEach(function (d) { docs.push(typeof d.data === 'function' ? d.data() : d.data || d); }); cb(docs); } catch (e) { } }, function () { }) || function () { }; } catch (e) { return function () { }; }
  }
  function cloudList(path) {
    if (!caps.db) return Promise.resolve([]);
    return Promise.resolve().then(function () { return caps.db.collection(path).get(); }).then(function (snap) { var docs = []; if (snap && snap.forEach) snap.forEach(function (d) { docs.push(typeof d.data === 'function' ? d.data() : d.data || d); }); else if (snap && snap.docs) snap.docs.forEach(function (d) { docs.push(typeof d.data === 'function' ? d.data() : d.data || d); }); return docs; }).catch(function () { return []; });
  }
  function names(ids) { if (!caps.user || !ids.length) return Promise.resolve({}); return Promise.resolve().then(function () { return caps.user.profiles(ids); }).then(function (ps) { var o = {}; ids.forEach(function (id) { o[id] = ps && ps[id] && ps[id].name ? ps[id].name : ''; }); return o; }).catch(function () { return {}; }); }

  // Files: asset store when allowed, else this device.
  function putFile(file) {
    var id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var meta = { id: id, name: file.name, type: file.type || '', size: file.size || 0, at: new Date().toISOString() };
    if (caps.assets) {
      return Promise.resolve().then(function () { return caps.assets.upload(file); }).then(function (a) { meta.asset = a.id; meta.url = a.url; meta.where = 'cloud'; return meta; })
        .catch(function () { return localPut(id, file).then(function (okk) { meta.where = okk ? 'device' : 'none'; return meta; }); });
    }
    return localPut(id, file).then(function (okk) { meta.where = okk ? 'device' : 'none'; return meta; });
  }
  function fileUrl(meta) {
    if (meta.url) return Promise.resolve(meta.url);
    if (meta.asset) return Promise.resolve('/_blob/' + meta.asset);
    return localGet(meta.id).then(function (rec) { return rec && rec.blob ? URL.createObjectURL(rec.blob) : null; });
  }

  // Claude reads a document for us. input: { text } or { images: [Blob] }. Returns parsed JSON or throws.
  function extract(prompt, input) {
    if (!caps.sample) return Promise.reject(new Error('no-ai'));
    var opts = { modelTier: 'default', cache: false };
    if (input.images && input.images.length) opts.images = input.images;
    var msg = prompt + (input.text ? '\n\nDOCUMENT:\n' + input.text.slice(0, 60000) : '\n\nThe document is the attached image.');
    var call = caps.sample.json ? caps.sample.json(msg, opts) : caps.sample(msg, opts).then(function (r) { var t = (r && r.text) || ''; t = t.replace(/^[\s\S]*?(\[[\s\S]*\])[\s\S]*$/, '$1'); return JSON.parse(t); });
    return Promise.resolve(call);
  }
  function saveFile(filename, data) {
    if (!caps.downloads) return Promise.resolve(false);
    return Promise.resolve().then(function () { return caps.downloads.save({ filename: filename, data: data }); }).then(function () { return true; }).catch(function () { return false; });
  }

  root.STORE = { caps: caps, init: init, loadLocal: loadLocal, saveLocal: saveLocal, cloudGet: cloudGet, cloudSet: cloudSet, cloudWatch: cloudWatch, cloudWatchCollection: cloudWatchCollection, cloudList: cloudList, names: names, putFile: putFile, fileUrl: fileUrl, extract: extract, saveFile: saveFile };
})(window);
