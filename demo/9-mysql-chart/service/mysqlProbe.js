/* global db */

const EXCLUDED_DBS = new Set(['performance_schema', 'mysql', 'information_schema', 'sys', 'happyminer_test'])
const CACHE_TTL_MS = 60 * 1000
const DEFAULT_PAGE = 1
const DEFAULT_SIZE = 200
const MAX_SIZE = 2000
const DEFAULT_HTML_GRID_SIZE = 500
const MAX_TABLE_LIMIT = 5000
const cacheStore = {
  tableColumnSize: new Map(),
  dbTable: new Map(),
  dbTableColumn: new Map()
}

function getCache (bucket, key) {
  const hit = cacheStore[bucket].get(key)
  if (!hit) return null
  if (Date.now() - hit.ts > CACHE_TTL_MS) return null
  return hit.data
}

function setCache (bucket, key, data) {
  cacheStore[bucket].set(key, {
    ts: Date.now(),
    data
  })
}

function normalizeDbList (raw) {
  if (!raw) return []
  const list = Array.isArray(raw) ? raw : String(raw).split(',')
  return list
    .map(it => String(it).trim())
    .filter(Boolean)
}

function toPositiveInt (val, def) {
  const n = Number(val)
  if (!Number.isFinite(n) || n <= 0) return def
  return Math.floor(n)
}

function normalizeOptions (opts = {}) {
  const page = toPositiveInt(opts.page, DEFAULT_PAGE)
  const size = Math.min(toPositiveInt(opts.size, DEFAULT_SIZE), MAX_SIZE)
  const maxTables = Math.min(toPositiveInt(opts.maxTables, MAX_TABLE_LIMIT), MAX_TABLE_LIMIT)
  const dbInclude = normalizeDbList(opts.dbInclude)
  const dbExclude = normalizeDbList(opts.dbExclude)
  const htmlMode = opts.htmlMode === true || String(opts.outputType || '').toLowerCase() === 'html'

  return {
    page,
    size,
    maxTables,
    dbInclude,
    dbExclude,
    htmlMode
  }
}

function shouldKeepDb (dbName, opts) {
  if (!dbName || EXCLUDED_DBS.has(dbName)) return false
  if (opts.dbInclude.length > 0 && !opts.dbInclude.includes(dbName)) return false
  if (opts.dbExclude.includes(dbName)) return false
  return true
}

function normalizeTableComment (comment) {
  return (comment || '').trim().replaceAll('\r\n', ' ')
}

function formatMoneySafe (val) {
  const s = String(Number(val) || 0)
  if (typeof s.toMoney === 'function') {
    return s.toMoney(2)
  }
  return (Number(val) || 0).toFixed(2)
}

function buildTableLabel (tableName, tableComment, suffix, separator) {
  const safeName = tableName || 'unknown_table'
  const safeComment = normalizeTableComment(tableComment)
  const head = safeComment ? safeComment + separator : ''
  return head + safeName + suffix
}

function buildTreemapData (rows, opts) {
  let tableRow = []
  let tableSize = []
  let groupIndex = {}

  rows.forEach(item => {
    if (!shouldKeepDb(item.dbName, opts)) {
      return
    }

    if (!Object.prototype.hasOwnProperty.call(groupIndex, item.dbName)) {
      groupIndex[item.dbName] = tableRow.length
      tableRow.push({ name: item.dbName, children: [] })
      tableSize.push({ name: item.dbName, children: [] })
    }

    const idx = groupIndex[item.dbName]
    const rowCount = Number(item.rowCount) || 0
    const dataSize = Number(item.dataSize) || 0
    tableRow[idx].children.push({
      name: buildTableLabel(item.tableName, item.tableComment, '\n\n' + formatMoneySafe(rowCount), '\n'),
      value: rowCount
    })
    tableSize[idx].children.push({
      name: buildTableLabel(item.tableName, item.tableComment, '\n\n' + formatMoneySafe(dataSize), '\n'),
      value: dataSize
    })
  })

  return { tableRow, tableSize }
}

function buildDbTreeData (rows, opts) {
  let tableColumn = []
  let groupIndex = {}

  rows.forEach(item => {
    if (!shouldKeepDb(item.dbName, opts)) {
      return
    }

    if (!Object.prototype.hasOwnProperty.call(groupIndex, item.dbName)) {
      groupIndex[item.dbName] = tableColumn.length
      tableColumn.push({ name: item.dbName, children: [] })
    }

    const idx = groupIndex[item.dbName]
    const tableName = buildTableLabel(item.tableName, item.tableComment, '', ' ')
    tableColumn[idx].children.push({ name: tableName.trim() })
  })

  return tableColumn
}

function buildDbTableCommentMap (rows, opts) {
  let dbTableCommentMap = {}
  rows.forEach(it => {
    if (!shouldKeepDb(it.db, opts)) return
    dbTableCommentMap[[it.db, it.table_name].join('$$')] = normalizeTableComment(it.table_comment)
  })
  return dbTableCommentMap
}

function buildGridData (rows, dbTableCommentMap, opts) {
  return rows
    .filter(it => shouldKeepDb(it.db_name, opts))
    .map(it => {
      const tableComment = dbTableCommentMap[it.db_name + '$$' + it.table_name]
      return {
        dbName: it.db_name,
        tableName: tableComment ? it.table_name + ' ' + tableComment : it.table_name,
        columnName: it.column_name,
        columnKey: it.column_key, // PRI->UNI->MUL
        columnComment: it.column_comment || ''
      }
    })
}

function paginateRows (rows, page, size) {
  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / size))
  const safePage = Math.min(Math.max(page, 1), totalPages)
  const offset = (safePage - 1) * size
  return {
    list: rows.slice(offset, offset + size),
    pagination: {
      page: safePage,
      size,
      total,
      totalPages
    }
  }
}

let sql = `select
  table_schema as 'dbName',
  table_name as 'tableName',
  table_rows as 'rowCount',
  truncate(data_length/1024/1024, 2) as 'dataSize',
  truncate(index_length/1024/1024, 2) as 'idxSize',
  table_comment as 'tableComment'
  from information_schema.tables
  order by data_length desc, index_length desc;`
let tableSql = `SELECT
  table_schema as db,
  table_name as table_name,
  table_comment as table_comment
  FROM
  information_schema.\`TABLES\`
  WHERE
  table_schema NOT IN ( 'information_schema', 'performance_schema', 'mysql', 'sys' );`
let columnSql = `SELECT
  table_schema AS db_name,
  table_name AS table_name,
  column_name AS column_name,
  column_type AS column_type,
  column_key AS column_key,
  column_comment AS column_comment
  FROM
  information_schema.\`COLUMNS\`
  WHERE
  table_schema NOT IN ( 'information_schema', 'performance_schema', 'mysql', 'sys' )
  ORDER BY table_schema;`

function buildCacheKey (opts, extras = {}) {
  return JSON.stringify({
    dbInclude: opts.dbInclude,
    dbExclude: opts.dbExclude,
    maxTables: opts.maxTables,
    htmlMode: opts.htmlMode,
    ...extras
  })
}

async function getTableColumnSize (rawOpts = {}) {
  const opts = normalizeOptions(rawOpts)
  const cacheKey = buildCacheKey(opts)
  const cached = getCache('tableColumnSize', cacheKey)
  if (cached) {
    return {
      code: 0,
      data: cached
    }
  }

  try {
    let r = await db.cmd(sql).run()
    r = r.filter(item => shouldKeepDb(item.dbName, opts))
    if (opts.maxTables > 0) {
      r = r.slice(0, opts.maxTables)
    }
    const data = buildTreemapData(r, opts)
    setCache('tableColumnSize', cacheKey, data)

    return {
      code: 0,
      data
    }
  } catch (err) {
    return {
      code: 500,
      msg: `mysqlProbe:getTableColumnSize failed`,
      error: err && err.message ? err.message : String(err),
      queryType: 'tableStats'
    }
  }
}
async function getDbTable (rawOpts = {}) {
  const opts = normalizeOptions(rawOpts)
  const cacheKey = buildCacheKey(opts)
  const cached = getCache('dbTable', cacheKey)
  if (cached) {
    return {
      code: 0,
      data: cached
    }
  }

  try {
    let r = await db.cmd(sql).run()
    r = r.filter(item => shouldKeepDb(item.dbName, opts))
    if (opts.maxTables > 0) {
      r = r.slice(0, opts.maxTables)
    }
    const tableColumn = buildDbTreeData(r, opts)
    const data = { tableColumn, len: tableColumn.length }
    setCache('dbTable', cacheKey, data)

    return {
      code: 0,
      data
    }
  } catch (err) {
    return {
      code: 500,
      msg: `mysqlProbe:getDbTable failed`,
      error: err && err.message ? err.message : String(err),
      queryType: 'tableTree'
    }
  }
}
async function getDbTableColumn (rawOpts = {}) {
  const opts = normalizeOptions(rawOpts)
  const requestedSize = opts.htmlMode ? DEFAULT_HTML_GRID_SIZE : opts.size
  const cacheKey = buildCacheKey(opts)
  const cached = getCache('dbTableColumn', cacheKey)
  if (cached) {
    const paged = paginateRows(cached, opts.page, requestedSize)
    return {
      code: 0,
      data: paged.list,
      pagination: paged.pagination
    }
  }

  try {
    const [tables, columns] = await Promise.all([
      db.cmd(tableSql).run(),
      db.cmd(columnSql).run()
    ])

    let filteredTables = tables.filter(it => shouldKeepDb(it.db, opts))
    if (opts.maxTables > 0) {
      filteredTables = filteredTables.slice(0, opts.maxTables)
    }

    const allowedTableSet = new Set(filteredTables.map(it => `${it.db}$$${it.table_name}`))
    const dbTableCommentMap = buildDbTableCommentMap(filteredTables, opts)
    const filteredColumns = columns.filter(it => allowedTableSet.has(`${it.db_name}$$${it.table_name}`))
    const gridRows = buildGridData(filteredColumns, dbTableCommentMap, opts)

    setCache('dbTableColumn', cacheKey, gridRows)

    const paged = paginateRows(gridRows, opts.page, requestedSize)
    return {
      code: 0,
      data: paged.list,
      pagination: paged.pagination
    }
  } catch (err) {
    return {
      code: 500,
      msg: `mysqlProbe:getDbTableColumn failed`,
      error: err && err.message ? err.message : String(err),
      queryType: 'tableColumnGrid'
    }
  }
}
module.exports = {
  getTableColumnSize,
  getDbTable,
  getDbTableColumn,
  __test__: {
    normalizeOptions,
    shouldKeepDb,
    buildTreemapData,
    buildDbTreeData,
    buildDbTableCommentMap,
    buildGridData,
    paginateRows,
    buildTableLabel
  }
}
