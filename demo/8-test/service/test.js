/**
 * @author: cuiguanghao
 * @date: 2019年06月10日08:37:23
 * @name: api.js
 * @description: 生成api文档
 */

/* global db redis */

const Package = require('../package.json')

module.exports = {
  one,
  two
}

async function queryAdminUserWithFallback (tableRef) {
  // Query one sample row without hard-coding optional columns.
  return await tableRef.R({}, {}, {}, 1).run()
}

async function two (arg) {
  let r = await redis.set(`${Package.name}:${arg.name}`, 'redis ' + new Date().date2Str())
  return {
    code: 0,
    data: {
      redis: r
    }
  }
}

async function one (arg) {
  let r = await queryAdminUserWithFallback(db.admin_user)
  return {
    code: 0,
    data: {
      db: r
    }
  }
}
