module.exports = {
  __swagger__: {
    name: '测试用例接口',
    description: '测试用例接口'
  },
  'mysql': {
    name: 'mysql探针数据',
    desc: 'mysql探针数据',
    method: 'get',
    controller: 'mysqlProbe.getTableColumnSize',
    param: {
      outputType: {
        name: '输出类型',
        desc: '接口输出html或者json',
        def: 'html',
        type: 'string'
      },
      dbInclude: {
        name: '只包含的数据库',
        desc: '逗号分隔，例如 chart_demo_a,chart_demo_b',
        type: 'string'
      },
      dbExclude: {
        name: '排除的数据库',
        desc: '逗号分隔，例如 test,new_super_ip',
        type: 'string'
      },
      maxTables: {
        name: '最大表数量',
        desc: '限制扫描后的展示表数量，默认最多5000',
        type: 'int'
      }
    },
    'token': false,
    'needSign': false,
    'err_code': {},
    'test': {},
    'front': true
  },
  'mysqlTree': {
    name: 'mysql探针数据',
    desc: 'mysql探针数据',
    method: 'get',
    controller: 'mysqlProbe.getDbTable',
    param: {
      outputType: {
        name: '输出类型',
        desc: '接口输出html或者json',
        def: 'html',
        type: 'string'
      },
      dbInclude: {
        name: '只包含的数据库',
        desc: '逗号分隔，例如 chart_demo_a,chart_demo_b',
        type: 'string'
      },
      dbExclude: {
        name: '排除的数据库',
        desc: '逗号分隔，例如 test,new_super_ip',
        type: 'string'
      },
      maxTables: {
        name: '最大表数量',
        desc: '限制扫描后的展示表数量，默认最多5000',
        type: 'int'
      }
    },
    'token': false,
    'needSign': false,
    'err_code': {},
    'test': {},
    'front': true
  },
  'mysqlGrid': {
    name: 'mysql探针数据',
    desc: 'mysql探针数据',
    method: 'get',
    controller: 'mysqlProbe.getDbTableColumn',
    param: {
      outputType: {
        name: '输出类型',
        desc: '接口输出html或者json',
        def: 'html',
        type: 'string'
      },
      dbInclude: {
        name: '只包含的数据库',
        desc: '逗号分隔，例如 chart_demo_a,chart_demo_b',
        type: 'string'
      },
      dbExclude: {
        name: '排除的数据库',
        desc: '逗号分隔，例如 test,new_super_ip',
        type: 'string'
      },
      maxTables: {
        name: '最大表数量',
        desc: '限制扫描后的展示表数量，默认最多5000',
        type: 'int'
      },
      page: {
        name: '页码',
        desc: '仅在outputType=json时对mysqlGrid生效',
        def: 1,
        type: 'int'
      },
      size: {
        name: '每页大小',
        desc: '仅在outputType=json时对mysqlGrid生效，最大2000',
        def: 200,
        type: 'int'
      }
    },
    'token': false,
    'needSign': false,
    'err_code': {},
    'test': {},
    'front': true
  }
}
