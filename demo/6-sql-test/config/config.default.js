const path = require('path')
const packageJson = require('../package')
module.exports = {
  name: packageJson.name,
  rootDir: path.join(__dirname, '../'),
  mysql: {
    host: '127.0.0.1',
    port: 3306,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    pool: 1000,
    timeout: 60000,
    charset: 'utf8mb4',
    multipleStatements: true,
    connectionLimit: 1000,
    showSql: process.env.MYSQL_SHOW_SQL === 'true' // 使用BaseModel的才有效，打印sql
  },

  mysqlMain: {
    host: 'localhost',
    port: 3306,
    user: process.env.MYSQL_MAIN_USER,
    password: process.env.MYSQL_MAIN_PASSWORD,
    database: process.env.MYSQL_MAIN_DATABASE,
    pool: 1000,
    timeout: 60000,
    charset: 'utf8mb4',
    multipleStatements: true,
    connectionLimit: 1000,
    showSql: process.env.MYSQL_SHOW_SQL === 'true' // 使用BaseModel的才有效，打印sql
  },

  redis: {
    host: 'localhost',
    port: 6379,
    auth: '',
    db: 1
  },

  redisMain: {
    host: 'localhost',
    port: 6379,
    auth: '',
    db: 2
  },

  rabbitMQ: {
    protocol: 'amqp',
    host: 'localhost',
    port: '5672'
    // login: process.env.RABBITMQ_USER,
    // password: process.env.RABBITMQ_PASSWORD,
    // vhost: process.env.RABBITMQ_VHOST
  },

  kafka: {
    host: '127.0.0.1:9092',
    topic: 'appRequest'
  }
}
