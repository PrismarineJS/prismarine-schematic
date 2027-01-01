const legacy = require('minecraft-data').legacy.pc
const { parseBlockName } = require('./states')

const PREFERRED_RESTING_IDS = new Set([9, 11, 32])

let reverseCache = null

function formatCanonicalKey (name, properties) {
  if (!properties || properties.length === 0) return name
  const sorted = [...properties].sort((a, b) => a[0].localeCompare(b[0]))
  return `${name}[${sorted.map(([k, v]) => `${k}=${v}`).join(',')}]`
}

function shouldReplaceCandidate (existing, candidate) {
  if (existing.id !== candidate.id) {
    if (PREFERRED_RESTING_IDS.has(candidate.id) && !PREFERRED_RESTING_IDS.has(existing.id)) return true
    if (PREFERRED_RESTING_IDS.has(existing.id) && !PREFERRED_RESTING_IDS.has(candidate.id)) return false
  }
  return candidate.meta < existing.meta
}

function getReverseMaps () {
  if (reverseCache) return reverseCache

  const exactByKey = new Map()
  const entriesByName = new Map()
  const defaultByName = new Map()

  for (const [idMeta, str] of Object.entries(legacy.blocks)) {
    const [idStr, metaStr] = idMeta.split(':')
    const id = parseInt(idStr, 10)
    const meta = parseInt(metaStr, 10)
    const stateId = (id << 4) + meta
    const { name, properties } = parseBlockName(str)
    const key = formatCanonicalKey(name, properties)
    const candidate = { id, meta, stateId, properties }

    const prev = exactByKey.get(key)
    if (!prev || shouldReplaceCandidate(prev, candidate)) {
      exactByKey.set(key, candidate)
    }

    if (!entriesByName.has(name)) entriesByName.set(name, [])
    entriesByName.get(name).push(candidate)

    const prevDefault = defaultByName.get(name)
    if (!prevDefault || shouldReplaceCandidate(prevDefault, candidate)) {
      defaultByName.set(name, candidate)
    }
  }

  for (const list of entriesByName.values()) {
    list.sort((a, b) => {
      if (a.id !== b.id) {
        if (PREFERRED_RESTING_IDS.has(a.id) !== PREFERRED_RESTING_IDS.has(b.id)) {
          return PREFERRED_RESTING_IDS.has(a.id) ? -1 : 1
        }
        return a.id - b.id
      }
      return a.meta - b.meta
    })
  }

  reverseCache = { exactByKey, entriesByName, defaultByName }
  return reverseCache
}

function isPreFlattening (mcData) {
  return Boolean(mcData && typeof mcData.isOlderThan === 'function' && mcData.isOlderThan('1.13'))
}

function legacyStateIdToBlockName (mcData, stateId) {
  const id = stateId >> 4
  const meta = stateId & 0xF
  const mapped = legacy.blocks[`${id}:${meta}`] || legacy.blocks[`${id}:0`]
  if (mapped) return mapped
  const block = mcData && mcData.blocks && mcData.blocks[id]
  return block ? `minecraft:${block.name}` : 'minecraft:air'
}

function legacyBlockNameToStateId (mcData, str) {
  const { name, properties } = parseBlockName(str)
  const { exactByKey, entriesByName, defaultByName } = getReverseMaps()

  const exact = exactByKey.get(formatCanonicalKey(name, properties))
  if (exact) return exact.stateId

  if (properties.length > 0) {
    const candidates = entriesByName.get(name)
    if (candidates) {
      const matched = candidates.find(entry =>
        properties.every(([k, v]) => entry.properties.some(([ek, ev]) => ek === k && ev === v))
      )
      if (matched) return matched.stateId
    }
  }

  const fallback = defaultByName.get(name)
  if (fallback) return fallback.stateId

  const direct = mcData && mcData.blocksByName && mcData.blocksByName[name]
  if (direct) return direct.id << 4

  console.log(`Unknown block ${name} replacing with air`)
  return 0
}

module.exports = {
  isPreFlattening,
  legacyStateIdToBlockName,
  legacyBlockNameToStateId
}
