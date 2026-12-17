import * as T from './three/three.module.min.js'
import { group, box } from './geometry.js?v=12'
import { person } from './models.js?v=13'
import { crew } from './crew.js?v=13'

// Share geometry across the group. Keep the joint transforms for each individual.
export function companyCast(parent, helmet = false, player = false) {
  const cast = player ? [...crew, { name: 'Sen', color: 0xec204a }] : crew
  const root = group(parent),
    batches = new Map()
  const actors = cast.map(({ color, name }, i) => {
    const actor = person(new T.Group(), color, helmet ? 'walk' : 'pedestrian')
    actor.root.name = name
    actor.root.scale.setScalar(0.94 + ((i * 7) % 11) * 0.011)
    if (!helmet) {
      box(actor.torso, 0x253342, 0, 0.39, 0.13, 0.39, 0.18, 0.076)
      box(actor.torso, 0xefefda, 0, 0.39, 0.174, 0.36, 0.034, 0.01)
      box(actor.torso, 0xebe5ce, 0, 0.34, -0.159, 0.39, 0.043, 0.03)
      const hair = actor.face.children[1]
      hair.material = new T.MeshStandardMaterial({
        color: [0x251f20, 0x402926, 0x62413a, 0x211d19][i % 4],
      })
      hair.scale.y *= 0.82 + (i % 4) * 0.14
    }
    actor.root.traverseVisible((node) => {
      if (!node.isMesh) return
      if (!batches.has(node.geometry)) batches.set(node.geometry, [])
      batches.get(node.geometry).push({ node, actor })
    })
    return actor
  })
  const parts = []
  for (const [geometry, items] of batches) {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshStandardMaterial({ roughness: 0.73 }),
      items.length,
    )
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (const [i, { node }] of items.entries()) mesh.setColorAt(i, node.material.color)
    root.add(mesh)
    parts.push({ items, mesh })
  }
  const hidden = new T.Matrix4().makeScale(0, 0, 0)
  function sync() {
    for (const a of actors) if (a.root.visible) a.root.updateMatrixWorld(true)
    for (const { mesh, items } of parts) {
      for (let i = 0; i < items.length; i++) {
        const { node, actor } = items[i]
        mesh.setMatrixAt(i, actor.root.visible ? node.matrixWorld : hidden)
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  function colorPlayer(color) {
    const jacket = actors[crew.length].jacket
    jacket.color.set(color)
    for (const { mesh, items } of parts) {
      for (const [i, { node }] of items.entries())
        if (node.material === jacket) mesh.setColorAt(i, jacket.color)
      mesh.instanceColor.needsUpdate = true
    }
  }
  return { root, actors, sync, colorPlayer }
}
