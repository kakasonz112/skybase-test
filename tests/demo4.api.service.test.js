'use strict'
/* global describe */
/* global it */
const assert = require('assert')
const apiService = require('../demo/4-api-to-file/service/api')

const { parseApiFileContent, isUnsafePath } = apiService.__test__

describe('demo4 api-to-file helpers', () => {
  it('isUnsafePath should reject empty and parent traversal path', () => {
    assert.strictEqual(isUnsafePath(''), true)
    assert.strictEqual(isUnsafePath('../x'), true)
    assert.strictEqual(isUnsafePath('safe/path.js'), false)
  })

  it('parseApiFileContent should parse plain JSON', () => {
    const str = '{"/demo": {"method": "get"}}'
    const obj = parseApiFileContent(str)
    assert.strictEqual(obj['/demo'].method, 'get')
  })

  it('parseApiFileContent should parse module.exports content', () => {
    const str = 'module.exports = {"/x": {"token": false}}'
    const obj = parseApiFileContent(str)
    assert.strictEqual(obj['/x'].token, false)
  })

  it('parseApiFileContent should return null for invalid content', () => {
    const obj = parseApiFileContent('not valid content')
    assert.strictEqual(obj, null)
  })
})
