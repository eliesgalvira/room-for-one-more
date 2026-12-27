import { accessDrills } from './access.ts'
import { airtimeDrills } from './airtime.ts'
import { contentionDrills } from './contention.ts'
import { ethernetDrills } from './ethernet.ts'
import { ipDrills } from './ip.ts'
import { policingDrills } from './policing.ts'
import { ringDrills } from './rings.ts'
import { sdhDrills } from './sdh.ts'
import { transportDrills } from './transport.ts'
import type { Drill } from './types.ts'

export const DRILLS: ReadonlyArray<Drill> = [
  ...policingDrills,
  ...accessDrills,
  ...airtimeDrills,
  ...ringDrills,
  ...sdhDrills,
  ...contentionDrills,
  ...ethernetDrills,
  ...ipDrills,
  ...transportDrills,
]

export function drillById(id: string | undefined): Drill | undefined {
  return DRILLS.find((d) => d.id === id)
}
