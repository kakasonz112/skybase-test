
const queueName = 'test'

module.exports = {
  async api1 (ctx) {
    const { msg } = ctx.checkedData.data
    let ch
    try {
      ch = await global.MQ.createConfirmChannel()
      await ch.assertQueue(queueName, {})
      const res = ch.sendToQueue(queueName, Buffer.from(JSON.stringify({
        msg
      })))
      await ch.waitForConfirms()

      if (res) {
        ctx.ok()
      } else {
        ctx.throwCode(500, '消息发送失败')
      }
    } catch (e) {
      ctx.throwCode(500, '出错了')
    } finally {
      if (ch) {
        await ch.close().catch(() => {})
      }
    }
  }
}
