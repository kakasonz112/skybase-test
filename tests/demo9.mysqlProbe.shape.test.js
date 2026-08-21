'use strict'
/* global describe */
/* global it */
const assert = require('assert')
const probe = require('../demo/9-mysql-chart/service/mysqlProbe')

const {
  normalizeOptions,
  shouldKeepDb,
  buildTreemapData,
  buildDbTreeData,
  buildDbTableCommentMap,
  buildGridData,
  paginateRows,
  buildTableLabel
} = probe.__test__

describe('demo9 mysqlProbe shaping', () => {
  it('normalizeOptions should parse and cap values', () => {
    const opts = normalizeOptions({
      page: '2',
      size: '999999',
      maxTables: '12',
      dbInclude: 'chart_demo_a, chart_demo_b',
      dbExclude: 'test',
      outputType: 'json'
    })

    assert.strictEqual(opts.page, 2)
    assert.strictEqual(opts.size, 2000)
    assert.strictEqual(opts.maxTables, 12)
    assert.deepStrictEqual(opts.dbInclude, ['chart_demo_a', 'chart_demo_b'])
    assert.deepStrictEqual(opts.dbExclude, ['test'])
    assert.strictEqual(opts.htmlMode, false)
  })

  it('shouldKeepDb should honor include/exclude/system db rules', () => {
    const opts = normalizeOptions({ dbInclude: 'chart_demo_a,chart_demo_b', dbExclude: 'chart_demo_b' })
    assert.strictEqual(shouldKeepDb('chart_demo_a', opts), true)
    assert.strictEqual(shouldKeepDb('chart_demo_b', opts), false)
    assert.strictEqual(shouldKeepDb('mysql', opts), false)
  })

  it('buildTreemapData should group rows by db with safe labels', () => {
    const opts = normalizeOptions({})
    const rows = [
      { dbName: 'chart_demo_a', tableName: 'poems', rowCount: 10, dataSize: 2.5, tableComment: 'Classic Poem Catalog' },
      { dbName: 'chart_demo_a', tableName: 'authors', rowCount: 4, dataSize: 1.2, tableComment: null },
      { dbName: 'mysql', tableName: 'user', rowCount: 3, dataSize: 1.0, tableComment: 'system' }
    ]

    const data = buildTreemapData(rows, opts)
    assert.strictEqual(data.tableRow.length, 1)
    assert.strictEqual(data.tableSize.length, 1)
    assert.strictEqual(data.tableRow[0].name, 'chart_demo_a')
    assert.strictEqual(data.tableRow[0].children.length, 2)
    assert.ok(data.tableRow[0].children[0].name.includes('Classic Poem Catalog'))
  })

  it('buildDbTreeData should shape database -> table tree', () => {
    const opts = normalizeOptions({ dbInclude: 'chart_demo_a' })
    const rows = [
      { dbName: 'chart_demo_a', tableName: 'poems', tableComment: 'Classic Poem Catalog' },
      { dbName: 'chart_demo_b', tableName: 'events', tableComment: 'System Event Stream Log' }
    ]

    const tree = buildDbTreeData(rows, opts)
    assert.strictEqual(tree.length, 1)
    assert.strictEqual(tree[0].name, 'chart_demo_a')
    assert.strictEqual(tree[0].children[0].name, 'Classic Poem Catalog poems')
  })

  it('buildDbTableCommentMap and buildGridData should merge column rows with table comments', () => {
    const opts = normalizeOptions({ dbInclude: 'chart_demo_c' })
    const tables = [{ db: 'chart_demo_c', table_name: 'orders', table_comment: 'Order Transaction Facts' }]
    const columns = [
      { db_name: 'chart_demo_c', table_name: 'orders', column_name: 'order_no', column_key: 'UNI', column_comment: 'order id' },
      { db_name: 'mysql', table_name: 'user', column_name: 'host', column_key: 'PRI', column_comment: '' }
    ]

    const map = buildDbTableCommentMap(tables, opts)
    const grid = buildGridData(columns, map, opts)

    assert.strictEqual(grid.length, 1)
    assert.strictEqual(grid[0].tableName, 'orders Order Transaction Facts')
    assert.strictEqual(grid[0].columnName, 'order_no')
  })

  it('paginateRows should return stable pagination metadata', () => {
    const rows = Array.from({ length: 35 }).map((_, i) => ({ idx: i + 1 }))
    const p = paginateRows(rows, 2, 10)
    assert.strictEqual(p.list.length, 10)
    assert.strictEqual(p.list[0].idx, 11)
    assert.strictEqual(p.pagination.page, 2)
    assert.strictEqual(p.pagination.total, 35)
    assert.strictEqual(p.pagination.totalPages, 4)
  })

  it('buildTableLabel should not output undefined for missing comments', () => {
    const label = buildTableLabel('orders', null, '', ' ')
    assert.strictEqual(label, 'orders')
  })
})
