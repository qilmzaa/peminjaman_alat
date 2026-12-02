function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function createError(status, message) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  return error;
}

function parsePagination(query, defaultLimit = 10, maxLimit = 100) {
  let page = Number.parseInt(query.page, 10);
  let limit = Number.parseInt(query.limit, 10);

  if (!Number.isInteger(page) || page < 1) page = 1;
  if (!Number.isInteger(limit) || limit < 1) limit = defaultLimit;
  if (limit > maxLimit) limit = maxLimit;

  return { page, limit, offset: (page - 1) * limit };
}

function parseId(value, fieldName = 'ID') {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id < 1) {
    throw createError(400, `${fieldName} tidak valid`);
  }
  return id;
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function requireDate(value, fieldName) {
  if (!isValidDate(value)) {
    throw createError(400, `${fieldName} wajib diisi dengan format tanggal yang valid (YYYY-MM-DD)`);
  }
  return value;
}

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Memisahkan barcode unit (contoh: ALT-001-2 -> base ALT-001, unit 2).
// Barcode per unit dibuat di web, jadi pencarian di database cukup memakai basisnya.
function splitUnitBarcode(value) {
  const raw = cleanString(value);
  const match = raw.match(/^(.*)-(\d{1,4})$/);
  if (!match || !match[1]) return { base: raw, unit: null };
  return { base: match[1], unit: Number(match[2]) };
}

function buildPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

module.exports = {
  asyncHandler,
  createError,
  parsePagination,
  parseId,
  isValidDate,
  requireDate,
  cleanString,
  splitUnitBarcode,
  buildPaginationMeta,
};
