/* eslint-env jest */
const { getStateId } = require('../lib/states')

describe.each(['1.13.2', '1.16.5', '1.20.4'])('getStateId %s', (version) => {
  const mcData = require('minecraft-data')(version)
  const Block = require('prismarine-block')(version)
  const read = (name, properties) => Block.fromStateId(getStateId(mcData, name, properties), 0).getProperties()

  it('keeps default values for properties that are not listed', () => {
    expect(read('oak_stairs', [['facing', 'east']])).toMatchObject({ facing: 'east', half: 'bottom', shape: 'straight', waterlogged: false })
    expect(read('stone_slab', [['type', 'double']])).toMatchObject({ type: 'double', waterlogged: false })
  })

  it('uses the default state when no property is listed', () => {
    expect(getStateId(mcData, 'oak_stairs', [])).toBe(mcData.blocksByName.oak_stairs.defaultState)
  })

  it('still applies listed values that differ from the default', () => {
    expect(read('oak_stairs', [['half', 'top'], ['waterlogged', 'true']])).toMatchObject({ half: 'top', waterlogged: true })
  })
})
