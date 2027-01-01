/* eslint-env jest */

const fs = require('fs')
const path = require('path')
const { Vec3 } = require('vec3')
const { Schematic } = require('..')

describe('pre-1.13 (1.12.2) schematic write/read round-trip (#39)', () => {
  test('round-trips the full 113-state 1.12.2 world palette without holes or metadata loss', async () => {
    const palette = [
      0, 112, 21, 16, 17, 19, 256, 208, 240, 224, 1168, 48, 896, 176, 336, 192,
      784, 151, 150, 146, 145, 156, 147, 148, 149, 155, 497, 153, 158, 144, 186,
      64, 178, 182, 180, 188, 592, 154, 157, 768, 832, 868, 866, 190, 640, 2802,
      2810, 867, 1545, 32, 1312, 608, 272, 152, 611, 288, 616, 1550, 3745, 2467,
      273, 81, 3090, 419, 427, 277, 2469, 869, 416, 2341, 424, 928, 3553, 2085,
      2338, 3521, 2466, 2322, 3697, 3713, 3729, 2464, 1074, 1079, 3097, 1544,
      3096, 2149, 2150, 290, 2326, 281, 2339, 2321, 2474, 1504, 884, 885, 886,
      887, 888, 889, 890, 891, 892, 893, 894, 895, 1118, 1505, 2477, 1117, 1092
    ]
    const blocks = palette.map((_, idx) => idx)
    const size = new Vec3(palette.length, 1, 1)
    const offset = new Vec3(-5, 64, 12)

    const schem1 = new Schematic('1.12.2', size, offset, palette, blocks)
    const encoded = await schem1.write()

    const schemAuto = await Schematic.read(encoded)
    expect(schemAuto.version).toBe('1.12.2')
    expect(schemAuto.size).toStrictEqual(size)
    expect(schemAuto.offset).toStrictEqual(offset)
    expect(schemAuto.palette).toStrictEqual(palette)
    expect(schemAuto.blocks).toStrictEqual(blocks)

    const schemExplicit = await Schematic.read(encoded, '1.12.2')
    expect(schemExplicit.palette).toStrictEqual(palette)
    expect(schemExplicit.blocks).toStrictEqual(blocks)
  })

  test('deduplicates pre-1.13 transient decay/flowing states that collapse to one Sponge state string', async () => {
    // 18:0 (oak_leaves) and 18:8 (oak_leaves check_decay) both map to persistent=false,distance=1
    const oakLeaves = (18 << 4) + 0
    const oakLeavesCheckDecay = (18 << 4) + 8
    const granite = (1 << 4) + 1
    const schem1 = new Schematic(
      '1.12.2',
      new Vec3(3, 1, 1),
      new Vec3(0, 0, 0),
      [oakLeaves, oakLeavesCheckDecay, granite],
      [0, 1, 2]
    )

    const roundTripped = await Schematic.read(await schem1.write(), '1.12.2')
    expect(roundTripped.getBlockStateId(new Vec3(0, 0, 0))).toBe(oakLeaves)
    expect(roundTripped.getBlockStateId(new Vec3(1, 0, 0))).toBe(oakLeaves)
    expect(roundTripped.getBlockStateId(new Vec3(2, 0, 0))).toBe(granite)
  })

  test('reads MCEdit .schematic into 1.12.2 preserving block IDs and metadata', async () => {
    const buffer = fs.readFileSync(path.join(__dirname, 'schematics', 'viking-house1.schematic'))
    const schem = await Schematic.read(buffer, '1.12.2')
    expect(schem.version).toBe('1.12.2')
    expect(schem.getBlock(schem.start()).name).toBe('grass')

    const roundTripped = await Schematic.read(await schem.write(), '1.12.2')
    expect(roundTripped.getBlock(roundTripped.start()).name).toBe('grass')
    expect(roundTripped.blocks).toStrictEqual(schem.blocks)
    expect(roundTripped.palette).toStrictEqual(schem.palette)
  })
})
