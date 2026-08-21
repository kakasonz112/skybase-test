
/* global $ */
const mysqlProbe = require('../service/mysqlProbe.js')
const fs = require('fs')
const path = require('path')

const templateCache = new Map()

function loadTemplate (name) {
  if (templateCache.has(name)) {
    return templateCache.get(name)
  }
  const content = fs.readFileSync(path.join(__dirname, '../template', name)).toString()
  templateCache.set(name, content)
  return content
}

function normalizeOutputType (outputType) {
  return String(outputType || 'html').toLowerCase() === 'json' ? 'json' : 'html'
}

function toServiceOptions (ctx, outputType) {
  const data = ctx.checkedData.data || {}
  return {
    outputType,
    htmlMode: outputType === 'html',
    dbInclude: data.dbInclude,
    dbExclude: data.dbExclude,
    maxTables: data.maxTables,
    page: data.page,
    size: data.size
  }
}

module.exports = {
  async getTableColumnSize (ctx) {
    const outputType = normalizeOutputType(ctx.checkedData.data.outputType)
    const r = await mysqlProbe.getTableColumnSize(toServiceOptions(ctx, outputType))
    if (r && r.code === 0) {
      if (outputType === 'html') {
        let f = loadTemplate('treemap-mysql.html')
        let obj = {
          tableObjArr: [
            { title: '可读Mysql数据库各表行数',
              data: r.data.tableRow
            },
            { title: '可读Mysql数据库各表大小',
              data: r.data.tableSize
            }
          ]
        }
        ctx.type = 'html'
        ctx.body = $.tpl(f).render(obj)
      } else {
        ctx.ok(r)
      }
    } else {
      ctx.throwCode(r.code || 500, r.msg || 'mysql probe failed', { queryType: r.queryType, error: r.error })
    }
  },
  async getDbTable (ctx) {
    const outputType = normalizeOutputType(ctx.checkedData.data.outputType)
    const r = await mysqlProbe.getDbTable(toServiceOptions(ctx, outputType))
    if (r && r.code === 0) {
      if (outputType === 'html') {
        let f = loadTemplate('tree-mysql.html')
        let obj = {
          tableColumn: [{ name: 'root', children: r.data.tableColumn }],
          title: 'Mysql树形展示',
          len: r.data.len
        }
        ctx.type = 'html'
        ctx.body = $.tpl(f).render(obj)
      } else {
        ctx.ok(r)
      }
    } else {
      ctx.throwCode(r.code || 500, r.msg || 'mysql tree probe failed', { queryType: r.queryType, error: r.error })
    }
  },
  async getDbTableColumn (ctx) {
    const outputType = normalizeOutputType(ctx.checkedData.data.outputType)
    const r = await mysqlProbe.getDbTableColumn(toServiceOptions(ctx, outputType))
    if (r && r.code === 0) {
      if (outputType === 'html') {
        let f = loadTemplate('grid-mysql.html')
        let packObj = r.data.map(it => [it.dbName, it.tableName, it.columnName, it.columnKey, it.columnComment])
        let obj = {
          table_id: 'grid_mysql',
          table_title: 'Mysql数据库-表-字段',
          table_head: ['数据库', '表', '列', '列类型', '列注解'],
          table_col: [0, 1, 2, 3, 4],
          table_list: packObj
        }
        ctx.type = 'html'
        ctx.body = $.tpl(f).render(obj)
      } else {
        ctx.ok(r)
      }
    } else {
      ctx.throwCode(r.code || 500, r.msg || 'mysql grid probe failed', { queryType: r.queryType, error: r.error })
    }
  }
}
