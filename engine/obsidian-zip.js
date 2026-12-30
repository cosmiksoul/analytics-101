/* ZIP из личных Markdown-файлов. Сжатые уроки из tools/obsidian.py переносим без распаковки. */
(() => {
  'use strict';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  const crcTable = Uint32Array.from({length:256}, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
    return value;
  });

  function check(ok) {
    if (!ok) throw new Error('Некорректный формат архива Obsidian');
  }

  function register(path, names, folder = false) {
    // Вики-ссылки используют короткие имена. Проверяем их также между разными папками.
    const parts = path.normalize('NFC').toLowerCase().split('/');
    if (folder) parts.pop();
    check(parts.every(s => s && !/[. ]$|[\\:*?"<>|\x00-\x1f]/.test(s)));
    const name = parts.at(-1);
    check(folder || (name.endsWith('.md') && name.length > 3));
    check(!names.has(name));
    names.add(name);
  }

  function splitBook(base, names) {
    // Обычный ZIP32 от сборщика сайта, без комментариев, дополнительных полей и дескрипторов.
    const data = new DataView(base), end = base.byteLength - 22;
    const u16 = p => data.getUint16(p, true), u32 = p => data.getUint32(p, true);
    check(end >= 0 && u32(end) === 0x06054b50 && !u32(end+4) && !u16(end+20));
    const count = u16(end+10), start = u32(end+16);
    check(count && u16(end+8) === count && start + u32(end+12) === end);
    let file = 0, p = start;
    for (let i = 0; i < count; i++) {
      check(p+46 <= end && u32(p) === 0x02014b50 && u32(p+42) === file);
      const n = u16(p+28), size = u32(p+20);
      check(!u32(p+30) && !u16(p+34) && p+46+n <= end && file+30+n+size <= start);
      check(!(u16(p+8) & ~0x800) && [0, 8].includes(u16(p+10)) && u32(file) === 0x04034b50);
      // Общие поля локального и центрального заголовка, затем имя в обоих местах.
      const common = new Uint8Array(base, file+4, 26);
      check(common.every((b, j) => b === data.getUint8(p+6+j)));
      const name = new Uint8Array(base, p+46, n);
      check(name.every((b, j) => b === data.getUint8(file+30+j)));
      const path = decoder.decode(name);
      register(path, names, path.endsWith('/'));
      p += 46+n;
      file += 30+n+size;
    }
    check(p === end && file === start);
    // После обновления сайта в кеше может остаться архив с прежними именами уроков.
    for (const lesson of Object.values(window.A101.lessons || {})) {
      check(names.has(lesson.vaultName.normalize('NFC').toLowerCase() + '.md'));
    }
    return [new Uint8Array(base, 0, start), new Uint8Array(base, start, end-start)];
  }

  window.A101.obsidianZip = (files, base = null) => {
    const names = new Set(), entries = [], index = [];
    let offset = 0, length = 0;
    if (base !== null) {
      const [body, directory] = splitBook(base, names);
      entries.push(body);
      index.push(directory);
      offset = body.length;
      length = directory.length;
    }
    check(names.size + files.size < 0xffff);
    const now = new Date();
    for (const [path, text] of files) {
      register(path, names);
      const name = encoder.encode(path), bytes = encoder.encode(text);
      check(name.length <= 0xffff && offset + 30 + name.length + bytes.length < 0xffffffff);
      let crc = 0xffffffff;
      for (const b of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255];

      // Личные записи сохраняются без сжатия (STORE), с именами UTF-8.
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x800, true);
      local.setUint16(10, now.getHours()*2048 + now.getMinutes()*32 + (now.getSeconds() >> 1), true);
      local.setUint16(12, (now.getFullYear()-1980)*512 + (now.getMonth()+1)*32 + now.getDate(), true);
      local.setUint32(14, ~crc, true);
      local.setUint32(18, bytes.length, true);
      local.setUint32(22, bytes.length, true);
      local.setUint16(26, name.length, true);
      entries.push(local, name, bytes);
      const central = new DataView(new ArrayBuffer(46));
      central.setUint32(0, 0x02014b50, true);
      central.setUint16(4, 20, true);
      new Uint8Array(central.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
      central.setUint32(42, offset, true);
      index.push(central, name);
      offset += 30 + name.length + bytes.length;
      length += 46 + name.length;
    }
    check(offset + length + 22 < 0xffffffff);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, names.size, true);
    end.setUint16(10, names.size, true);
    end.setUint32(12, length, true);
    end.setUint32(16, offset, true);
    return new Blob([...entries, ...index, end], {type:'application/zip'});
  };
})();
