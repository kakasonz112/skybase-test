#!/usr/bin/env node
'use strict'

const { spawn, spawnSync } = require('child_process')

function usage () {
  console.error('Usage: node tool/run-demo.js <port> <entry>')
  process.exit(1)
}

function getPidsByPort (port) {
  const result = spawnSync('lsof', ['-ti', `tcp:${port}`], {
    encoding: 'utf8'
  })

  if (result.status !== 0 || !result.stdout) {
    return []
  }

  return result.stdout
    .split('\n')
    .map(v => v.trim())
    .filter(Boolean)
}

function killPids (pids) {
  if (!pids.length) {
    return
  }

  const result = spawnSync('kill', ['-9', ...pids], {
    encoding: 'utf8'
  })

  if (result.status !== 0) {
    const err = (result.stderr || '').trim()
    if (err) {
      console.warn(`[run-demo] kill warning: ${err}`)
    }
  }
}

function main () {
  const [, , port, entry] = process.argv
  if (!port || !entry) {
    usage()
  }

  const pids = getPidsByPort(port)
  if (pids.length) {
    console.log(`[run-demo] freeing port ${port} (killing: ${pids.join(', ')})`)
    killPids(pids)
  }

  const child = spawn('nodemon', [entry], {
    stdio: 'inherit',
    shell: true
  })

  const forwardAndExit = signal => {
    if (!child.killed) {
      child.kill(signal)
    }
  }

  process.on('SIGINT', () => forwardAndExit('SIGINT'))
  process.on('SIGTERM', () => forwardAndExit('SIGTERM'))

  child.on('exit', code => {
    process.exit(code === null ? 0 : code)
  })
}

if (require.main === module) {
  main()
}
