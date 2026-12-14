import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const serverDir = path.join(rootDir, 'server')
const apiPort = process.env.PORT || '5001'

/**
 * Check whether the MediCare Connect API is already responding on the target port.
 */
async function isApiAlreadyRunning() {
  try {
    const res = await fetch(`http://127.0.0.1:${apiPort}/api/health`)
    if (!res.ok) return false
    const json = await res.json()
    return json?.success === true && String(json?.message || '').includes('MediCare Connect')
  } catch {
    return false
  }
}

const children = []
let shuttingDown = false

function shutdown(exitCode = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM')
    }
  }
  setTimeout(() => process.exit(exitCode), 200)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

async function main() {
  const apiUp = await isApiAlreadyRunning()

  if (!apiUp) {
    const nodemonBin = path.join(serverDir, 'node_modules', 'nodemon', 'bin', 'nodemon.js')
    const serverProc = spawn(process.execPath, [nodemonBin, 'server.js'], {
      cwd: serverDir,
      stdio: 'inherit',
      env: { ...process.env, PORT: apiPort },
    })
    children.push(serverProc)
    serverProc.on('exit', (code) => {
      if (!shuttingDown && code && code !== 0) {
        console.error(`[dev] Backend server exited with code ${code}`)
        shutdown(code)
      }
    })
  } else {
    console.info(`[dev] MediCare Connect API already running on http://localhost:${apiPort}`)
  }

  const viteBin = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js')
  const clientProc = spawn(process.execPath, [viteBin], {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, VITE_PROXY_TARGET: `http://127.0.0.1:${apiPort}` },
  })
  children.push(clientProc)
  clientProc.on('exit', (code) => {
    if (!shuttingDown) {
      shutdown(code ?? 0)
    }
  })
}

main()
