// Utilitas untuk membuat dan membaca dump SQL (fitur backup & restore).
//
// Prinsip yang dipegang aplikasi ini:
//   * Backup hanya membaca database (SELECT + SHOW CREATE) — tanpa perubahan apa pun.
//   * Restore HANYA mengeksekusi INSERT (dan penghapusan yang dipilih pengguna)
//     terhadap tabel yang memang sudah ada. DDL, trigger, function, dan stored
//     procedure tidak pernah dijalankan maupun diubah oleh aplikasi.

// MySQL mode bawaan memakai backslash sebagai karakter escape, sehingga keduanya
// (backslash dan kutip) harus di-escape agar isi string tidak bocor keluar string.
function escapeSqlString(value) {
  return String(value).replace(/[\0\n\r\x1a'\\]/g, (char) => {
    switch (char) {
      case '\0':
        return '\\0';
      case '\n':
        return '\\n';
      case '\r':
        return '\\r';
      case '\x1a':
        return '\\Z';
      case "'":
        return "\\'";
      default:
        return '\\\\';
    }
  });
}

function unescapeSqlString(value) {
  return String(value).replace(/\\(.)/g, (match, char) => {
    switch (char) {
      case '0':
        return '\0';
      case 'n':
        return '\n';
      case 'r':
        return '\r';
      case 't':
        return '\t';
      case 'b':
        return '\b';
      case 'Z':
        return '\x1a';
      default:
        return char;
    }
  });
}

// Mengubah satu nilai JavaScript menjadi literal SQL yang aman.
function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (Buffer.isBuffer(value)) return `X'${value.toString('hex')}'`;
  return `'${escapeSqlString(String(value))}'`;
}

// Memecah teks SQL menjadi pernyataan-pernyataan terpisah, menghormati string
// literal, identifier backtick, dan komentar (agar nilai yang memuat karakter
// khusus tidak salah dianggap akhir pernyataan).
function splitStatements(sql) {
  const statements = [];
  let current = '';
  let index = 0;
  let inString = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;

  while (index < sql.length) {
    const char = sql[index];
    const next = sql[index + 1];

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false;
        current += char;
      }
      index += 1;
      continue;
    }

    if (inBlockComment) {
      if (char === '*' && next === '/') {
        inBlockComment = false;
        index += 2;
        continue;
      }
      index += 1;
      continue;
    }

    if (inString) {
      current += char;
      if (char === '\\' && index + 1 < sql.length) {
        current += sql[index + 1];
        index += 2;
        continue;
      }
      if (char === "'") {
        if (next === "'") {
          current += "'";
          index += 2;
          continue;
        }
        inString = false;
      }
      index += 1;
      continue;
    }

    if (inBacktick) {
      current += char;
      if (char === '`') {
        if (next === '`') {
          current += '`';
          index += 2;
          continue;
        }
        inBacktick = false;
      }
      index += 1;
      continue;
    }

    if (char === '-' && next === '-') {
      inLineComment = true;
      index += 2;
      continue;
    }
    if (char === '#') {
      inLineComment = true;
      index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      inBlockComment = true;
      index += 2;
      continue;
    }
    if (char === "'") {
      inString = true;
      current += char;
      index += 1;
      continue;
    }
    if (char === '`') {
      inBacktick = true;
      current += char;
      index += 1;
      continue;
    }
    if (char === ';') {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = '';
      index += 1;
      continue;
    }

    current += char;
    index += 1;
  }

  const tail = current.trim();
  if (tail) statements.push(tail);
  return statements;
}

function findMatchingParen(text, start) {
  let depth = 0;
  let inString = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (char === '\\') {
        index += 1;
        continue;
      }
      if (char === "'") inString = false;
      continue;
    }
    if (char === "'") {
      inString = true;
      continue;
    }
    if (char === '(') depth += 1;
    else if (char === ')') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

// Memecah `a, 'b, c', d` menjadi bagian-bagian level atas saja.
function splitTopLevel(text) {
  const parts = [];
  let current = '';
  let depth = 0;
  let inString = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      current += char;
      if (char === '\\' && index + 1 < text.length) {
        current += text[index + 1];
        index += 1;
        continue;
      }
      if (char === "'") {
        if (text[index + 1] === "'") {
          current += "'";
          index += 1;
          continue;
        }
        inString = false;
      }
      continue;
    }
    if (char === "'") {
      inString = true;
      current += char;
      continue;
    }
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

function parseValue(token) {
  const value = token.trim();
  if (/^null$/i.test(value)) return null;
  if (/^X'[0-9a-fA-F]*'$/.test(value)) return Buffer.from(value.slice(2, -1), 'hex');
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return unescapeSqlString(value.slice(1, -1));
  }
  if (/^-?\d+$/.test(value)) return Number(value);
  if (/^-?\d+\.\d+(?:[eE][+-]?\d+)?$/.test(value)) return Number(value);
  return value;
}

// Mengubah teks `(1,'a'),(2,NULL)` menjadi array baris berisi array nilai.
function parseValueRows(text) {
  const rows = [];
  let index = 0;

  while (index < text.length) {
    while (index < text.length && /\s/.test(text[index])) index += 1;
    if (text[index] !== '(') break;
    index += 1;

    const values = [];
    let buffer = '';
    let inString = false;
    let depth = 0;

    while (index < text.length) {
      const char = text[index];

      if (inString) {
        buffer += char;
        if (char === '\\' && index + 1 < text.length) {
          buffer += text[index + 1];
          index += 2;
          continue;
        }
        if (char === "'") {
          if (text[index + 1] === "'") {
            buffer += "'";
            index += 2;
            continue;
          }
          inString = false;
        }
        index += 1;
        continue;
      }

      if (char === "'") {
        inString = true;
        buffer += char;
        index += 1;
        continue;
      }
      if (char === '(') {
        depth += 1;
        buffer += char;
        index += 1;
        continue;
      }
      if (char === ')') {
        if (depth === 0) {
          index += 1;
          break;
        }
        depth -= 1;
        buffer += char;
        index += 1;
        continue;
      }
      if (char === ',' && depth === 0) {
        values.push(buffer.trim());
        buffer = '';
        index += 1;
        continue;
      }

      buffer += char;
      index += 1;
    }

    values.push(buffer.trim());
    rows.push(values.map(parseValue));

    while (index < text.length && (/\s/.test(text[index]) || text[index] === ',')) index += 1;
  }

  return rows;
}

function classifyStatement(statement) {
  const head = statement.trim().slice(0, 40);
  if (/^insert\b/i.test(head)) return 'insert';
  if (/^delete\s+from\b/i.test(head)) return 'delete';
  if (/^set\b/i.test(head)) return 'set';
  if (/^(create|alter|drop|truncate|rename)\b/i.test(head)) return 'ddl';
  if (/^(grant|revoke|use|lock|unlock|start|commit|rollback|flush|call|load)\b/i.test(head)) return 'other';
  return 'other';
}

function parseInsert(statement) {
  const match = /^INSERT\s+INTO\s+(?:`([^`]+)`|([A-Za-z0-9_$]+))\s*([\s\S]*)$/i.exec(statement.trim());
  if (!match) return null;

  const table = match[1] || match[2];
  let rest = match[3];
  let columns = null;

  if (rest.startsWith('(')) {
    const end = findMatchingParen(rest, 0);
    if (end < 0) return null;
    columns = splitTopLevel(rest.slice(1, end))
      .map((part) => part.trim().replace(/^`|`$/g, ''))
      .filter(Boolean);
    rest = rest.slice(end + 1);
  }

  const valuesIndex = rest.search(/\bVALUES\b/i);
  if (valuesIndex < 0) return null;

  const rows = parseValueRows(rest.slice(valuesIndex + 'VALUES'.length));
  if (rows.length === 0) return null;

  return { table, columns, rows };
}

function parseDeleteTable(statement) {
  const match = /^DELETE\s+FROM\s+(?:`([^`]+)`|([A-Za-z0-9_$]+))\s*;?$/i.exec(statement.trim());
  if (!match) return null;
  return match[1] || match[2];
}

module.exports = {
  escapeSqlString,
  unescapeSqlString,
  sqlLiteral,
  splitStatements,
  splitTopLevel,
  parseValue,
  parseValueRows,
  classifyStatement,
  parseInsert,
  parseDeleteTable,
};
